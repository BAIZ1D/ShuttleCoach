"""Automated ONNX export, conditional INT8 quantization, and manifest generation."""

import argparse
from datetime import datetime, timezone
import hashlib
import json
import os
from pathlib import Path
from typing import Any

# Prevent macOS arm64 libomp conflict/deadlock between LightGBM and PyTorch
os.environ.setdefault("KMP_DUPLICATE_LIB_OK", "TRUE")
os.environ.setdefault("OMP_NUM_THREADS", "1")

import lightgbm as lgb  # noqa: E402
import onnx  # noqa: E402
from onnxmltools import convert_lightgbm  # noqa: E402
from onnxmltools.convert.common.data_types import FloatTensorType  # noqa: E402
import onnxruntime as ort  # noqa: E402
from onnxruntime.quantization import QuantType, quantize_dynamic  # noqa: E402
import torch  # noqa: E402

from src.data.homography import COURT_LENGTH_M, COURT_WIDTH_M, NET_Y_M  # noqa: E402
from src.models.landing import LandingMLP  # noqa: E402
from src.models.policy import (  # noqa: E402
    MARGIN_THRESHOLD,
    TACTICAL_COACHING_MATRIX,
    _REGIONAL_BOOSTS,
)
from src.models.schema import (  # noqa: E402
    MAX_ENVELOPE_X,
    MAX_ENVELOPE_Y,
    MAX_LEGAL_X,
    MAX_LEGAL_Y,
    MIN_ENVELOPE_X,
    MIN_ENVELOPE_Y,
    MIN_LEGAL_X,
    MIN_LEGAL_Y,
)
from src.models.stroke import TacticalStrokeClassifier  # noqa: E402
from src.models.win_prob import (  # noqa: E402
    OPPONENT_T_X_M,
    OPPONENT_T_Y_M,
    PLAYER_T_X_M,
    PLAYER_T_Y_M,
)

SIZE_BUDGET_BYTES: int = 10 * 1024 * 1024  # 10.0 MB
KINEMATIC_SIZE_BUDGET_BYTES: int = 512 * 1024  # 512 KB
TARGET_OPSET: int = 15


def _sha256_file(path: Path) -> str:
    """Compute SHA-256 hex digest of a file."""
    digest = hashlib.sha256()
    with path.open("rb") as f:
        for chunk in iter(lambda: f.read(65536), b""):
            digest.update(chunk)
    return digest.hexdigest()


def _extract_io_schemas(onnx_path: Path) -> dict[str, list[dict[str, Any]]]:
    """Extract input and output tensor names, dtypes, and shapes via InferenceSession."""
    sess = ort.InferenceSession(str(onnx_path), providers=["CPUExecutionProvider"])
    return {
        "inputs": [
            {"name": inp.name, "dtype": inp.type, "shape": list(inp.shape)}
            for inp in sess.get_inputs()
        ],
        "outputs": [
            {"name": out.name, "dtype": out.type, "shape": list(out.shape)}
            for out in sess.get_outputs()
        ],
    }


def _export_stroke_classifier(models_dir: Path, output_dir: Path) -> Path:
    """Export LightGBM TacticalStrokeClassifier to ONNX with zipmap=False."""
    src_path = models_dir / "stroke_classifier.txt"
    dst_path = output_dir / "stroke_classifier.onnx"

    booster = lgb.Booster(model_file=str(src_path))
    onnx_model = convert_lightgbm(
        booster,
        name="stroke_classifier",
        initial_types=[("features", FloatTensorType([None, 17]))],
        target_opset=TARGET_OPSET,
        zipmap=False,
    )
    onnx.save_model(onnx_model, str(dst_path))

    schemas = _extract_io_schemas(dst_path)
    prob_outputs = [o for o in schemas["outputs"] if o["name"] == "probabilities"]
    if not prob_outputs:
        raise RuntimeError(
            f"Expected 'probabilities' output in stroke_classifier.onnx, got {schemas['outputs']}"
        )
    prob_out = prob_outputs[0]
    if prob_out["dtype"] != "tensor(float)" or len(prob_out["shape"]) != 2 or prob_out["shape"][1] != 10:
        raise RuntimeError(
            f"Invalid 'probabilities' tensor schema (zipmap=False required): {prob_out}"
        )
    return dst_path


def _export_kinematic_classifier(models_dir: Path, output_dir: Path) -> Path:
    """Export compact LightGBM KinematicShotClassifier to ONNX with zipmap=False."""
    src_path = models_dir / "kinematic_classifier.txt"
    dst_path = output_dir / "kinematic_classifier.onnx"

    booster = lgb.Booster(model_file=str(src_path))
    onnx_model = convert_lightgbm(
        booster,
        name="kinematic_classifier",
        initial_types=[("features", FloatTensorType([None, 8]))],
        target_opset=TARGET_OPSET,
        zipmap=False,
    )
    onnx.save_model(onnx_model, str(dst_path))

    schemas = _extract_io_schemas(dst_path)
    prob_outputs = [o for o in schemas["outputs"] if o["name"] == "probabilities"]
    if not prob_outputs:
        raise RuntimeError(
            f"Expected 'probabilities' output in kinematic_classifier.onnx, got {schemas['outputs']}"
        )
    prob_out = prob_outputs[0]
    if prob_out["dtype"] != "tensor(float)" or len(prob_out["shape"]) != 2 or prob_out["shape"][1] != 10:
        raise RuntimeError(
            f"Invalid 'probabilities' tensor schema (zipmap=False required): {prob_out}"
        )

    size_bytes = dst_path.stat().st_size
    if size_bytes > KINEMATIC_SIZE_BUDGET_BYTES:
        raise RuntimeError(
            f"kinematic_classifier.onnx size {size_bytes} bytes exceeds 512 KB limit ({KINEMATIC_SIZE_BUDGET_BYTES} bytes)"
        )
    return dst_path


def _export_landing_mlp(models_dir: Path, output_dir: Path) -> Path:
    """Export PyTorch LandingMLP to single-file ONNX with external_data=False."""
    src_path = models_dir / "landing_mlp.pt"
    dst_path = output_dir / "landing_mlp.onnx"

    cpu = torch.device("cpu")
    model = LandingMLP(emb_dim=8, hidden_dim=128).to(cpu)
    state_dict = torch.load(str(src_path), map_location=cpu, weights_only=True)
    model.load_state_dict(state_dict)
    model.eval()

    dummy_inputs = (
        torch.zeros((2, 10), dtype=torch.float32, device=cpu),
        torch.zeros((2,), dtype=torch.long, device=cpu),
        torch.zeros((2,), dtype=torch.long, device=cpu),
        torch.zeros((2,), dtype=torch.long, device=cpu),
        torch.zeros((2,), dtype=torch.long, device=cpu),
    )
    input_names = ["continuous", "inc_type", "inc_zone", "player_iso", "cand_stroke"]
    output_names = ["coords", "zone_logits"]

    batch_dim = torch.export.Dim("batch", min=1)
    dynamic_shapes = {
        "continuous": {0: batch_dim},
        "inc_type": {0: batch_dim},
        "inc_zone": {0: batch_dim},
        "player_iso": {0: batch_dim},
        "cand_stroke": {0: batch_dim},
    }

    torch.onnx.export(
        model,
        dummy_inputs,
        str(dst_path),
        opset_version=17,
        input_names=input_names,
        output_names=output_names,
        dynamic_shapes=dynamic_shapes,
        external_data=False,
    )

    sidecar_files = list(output_dir.glob("*.onnx.data"))
    if sidecar_files:
        raise RuntimeError(f"Unexpected external data sidecar files created: {sidecar_files}")

    return dst_path


def _export_win_predictor(models_dir: Path, output_dir: Path) -> Path:
    """Export LightGBM RallyWinProbabilityEstimator to ONNX with 'win_prob' output."""
    src_path = models_dir / "win_predictor.txt"
    dst_path = output_dir / "win_predictor.onnx"

    booster = lgb.Booster(model_file=str(src_path))
    onnx_model = convert_lightgbm(
        booster,
        name="win_predictor",
        initial_types=[("features", FloatTensorType([None, 25]))],
        target_opset=TARGET_OPSET,
    )

    # Normalize output tensor name from default 'variable' to 'win_prob'
    if len(onnx_model.graph.output) != 1:
        raise RuntimeError(
            f"Expected 1 output in win_predictor.onnx, got {len(onnx_model.graph.output)}"
        )
    old_name = onnx_model.graph.output[0].name
    if old_name != "win_prob":
        onnx_model.graph.output[0].name = "win_prob"
        for node in onnx_model.graph.node:
            for idx, out_name in enumerate(node.output):
                if out_name == old_name:
                    node.output[idx] = "win_prob"
        for vi in onnx_model.graph.value_info:
            if vi.name == old_name:
                vi.name = "win_prob"

    onnx.save_model(onnx_model, str(dst_path))
    return dst_path


def export_policy_config(output_path: Path) -> Path:
    """Serialize policy constants, regional boosts, coaching matrix, and court bounds to JSON."""
    payload: dict[str, Any] = {
        "core_classes": {str(k): v for k, v in TacticalStrokeClassifier.CORE_CLASSES.items()},
        "iso_map": dict(TacticalStrokeClassifier.ISO_MAP),
        "regional_boosts": {
            iso: {str(k): v for k, v in boosts.items()}
            for iso, boosts in _REGIONAL_BOOSTS.items()
        },
        "tactical_coaching_matrix": {
            str(k): dict(v) for k, v in TACTICAL_COACHING_MATRIX.items()
        },
        "court": {
            "width_m": COURT_WIDTH_M,
            "length_m": COURT_LENGTH_M,
            "net_y_m": NET_Y_M,
        },
        "bounds": {
            "MIN_ENVELOPE_X": MIN_ENVELOPE_X,
            "MAX_ENVELOPE_X": MAX_ENVELOPE_X,
            "MIN_ENVELOPE_Y": MIN_ENVELOPE_Y,
            "MAX_ENVELOPE_Y": MAX_ENVELOPE_Y,
            "MIN_LEGAL_X": MIN_LEGAL_X,
            "MAX_LEGAL_X": MAX_LEGAL_X,
            "MIN_LEGAL_Y": MIN_LEGAL_Y,
            "MAX_LEGAL_Y": MAX_LEGAL_Y,
            "MARGIN_THRESHOLD": MARGIN_THRESHOLD,
        },
        "t_points": {
            "PLAYER_T_X_M": PLAYER_T_X_M,
            "PLAYER_T_Y_M": PLAYER_T_Y_M,
            "OPPONENT_T_X_M": OPPONENT_T_X_M,
            "OPPONENT_T_Y_M": OPPONENT_T_Y_M,
        },
    }
    output_path.parent.mkdir(parents=True, exist_ok=True)
    output_path.write_text(json.dumps(payload, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    return output_path


def export_all_models(
    models_dir: Path | str = "models",
    output_dir: Path | str = "models/onnx",
    model_version: str = "1.0.0",
) -> dict[str, Any]:
    """Export all three Phase 3 models to ONNX, enforce <= 10 MB budget, and write manifest."""
    resolved_models_dir = Path(models_dir).resolve()
    resolved_output_dir = Path(output_dir).resolve()
    resolved_output_dir.mkdir(parents=True, exist_ok=True)

    stroke_path = _export_stroke_classifier(resolved_models_dir, resolved_output_dir)
    landing_path = _export_landing_mlp(resolved_models_dir, resolved_output_dir)
    win_path = _export_win_predictor(resolved_models_dir, resolved_output_dir)
    kinematic_path = _export_kinematic_classifier(resolved_models_dir, resolved_output_dir)

    onnx_paths = {
        "stroke_classifier": stroke_path,
        "landing_mlp": landing_path,
        "win_predictor": win_path,
        "kinematic_classifier": kinematic_path,
    }

    for name, path in onnx_paths.items():
        model_proto = onnx.load(str(path))
        onnx.checker.check_model(model_proto)

    total_onnx_bytes = sum(p.stat().st_size for p in onnx_paths.values())
    quantized = False

    if total_onnx_bytes > SIZE_BUDGET_BYTES:
        quant_tmp = resolved_output_dir / "landing_mlp.quant.onnx"
        quantize_dynamic(
            model_input=str(landing_path),
            model_output=str(quant_tmp),
            weight_type=QuantType.QUInt8,
        )
        quant_tmp.replace(landing_path)
        onnx.checker.check_model(onnx.load(str(landing_path)))
        quantized = True
        total_onnx_bytes = sum(p.stat().st_size for p in onnx_paths.values())

    if total_onnx_bytes > SIZE_BUDGET_BYTES:
        raise RuntimeError(
            f"Total ONNX bundle size {total_onnx_bytes} bytes exceeds 10 MB limit ({SIZE_BUDGET_BYTES} bytes)"
        )

    policy_path = export_policy_config(resolved_output_dir / "policy_config.json")

    models_manifest: dict[str, Any] = {}
    for name, path in onnx_paths.items():
        schemas = _extract_io_schemas(path)
        models_manifest[name] = {
            "filename": path.name,
            "size_bytes": path.stat().st_size,
            "sha256": _sha256_file(path),
            "inputs": schemas["inputs"],
            "outputs": schemas["outputs"],
        }

    manifest: dict[str, Any] = {
        "model_version": model_version,
        "created_at_utc": datetime.now(timezone.utc).isoformat(),
        "quantized": quantized,
        "opset_versions": {"onnx": 17, "ai.onnx.ml": 3},
        "total_onnx_bytes": total_onnx_bytes,
        "total_onnx_mb": round(total_onnx_bytes / (1024 * 1024), 4),
        "size_budget_mb": 10.0,
        "models": models_manifest,
        "policy_config": {
            "filename": policy_path.name,
            "size_bytes": policy_path.stat().st_size,
            "sha256": _sha256_file(policy_path),
        },
    }

    manifest_path = resolved_output_dir / "manifest.json"
    manifest_path.write_text(json.dumps(manifest, indent=2) + "\n", encoding="utf-8")
    return manifest


def main() -> None:
    """CLI entrypoint for exporting Phase 3 models to ONNX."""
    parser = argparse.ArgumentParser(
        description="Export ShuttleCoach SEA Phase 3 models to ONNX and generate manifest."
    )
    parser.add_argument(
        "--models-dir",
        type=Path,
        default=Path("models"),
        help="Directory containing trained Phase 3 model artifacts.",
    )
    parser.add_argument(
        "--output-dir",
        type=Path,
        default=Path("models/onnx"),
        help="Target directory for exported ONNX graphs, policy_config.json, and manifest.json.",
    )
    parser.add_argument(
        "--model-version",
        type=str,
        default="1.0.0",
        help="Semantic version recorded in manifest.json.",
    )
    args = parser.parse_args()

    manifest = export_all_models(
        models_dir=args.models_dir,
        output_dir=args.output_dir,
        model_version=args.model_version,
    )
    print(
        f"Exported ONNX bundle v{manifest['model_version']} -> {args.output_dir} "
        f"(total: {manifest['total_onnx_mb']} MB, quantized={manifest['quantized']})"
    )


if __name__ == "__main__":
    main()
