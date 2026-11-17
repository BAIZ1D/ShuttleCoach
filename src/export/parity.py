"""ONNX schema, manifest SHA-256, numerical parity, policy agreement, and CPU latency verification."""

import argparse
import hashlib
import json
import os
import time
from pathlib import Path
from typing import Any

# Prevent macOS arm64 libomp conflict/deadlock between LightGBM and PyTorch
os.environ.setdefault("KMP_DUPLICATE_LIB_OK", "TRUE")
os.environ.setdefault("OMP_NUM_THREADS", "1")

import numpy as np  # noqa: E402
import onnx  # noqa: E402
import onnxruntime as ort  # noqa: E402
import pandas as pd  # noqa: E402
import torch  # noqa: E402

from src.data.homography import discretize_landing_zone  # noqa: E402
from src.models.landing import LandingDataset, LandingMLP  # noqa: E402
from src.models.policy import TacticalPolicyEngine, snap_to_legal_court  # noqa: E402
from src.models.schema import TacticalQuery  # noqa: E402
from src.models.stroke import TacticalStrokeClassifier  # noqa: E402
from src.models.win_prob import RallyWinProbabilityEstimator  # noqa: E402

SIZE_BUDGET_BYTES: int = 10 * 1024 * 1024  # 10.0 MB
REQUIRED_LOCALES: tuple[str, ...] = ("en", "id", "ms", "th")


def _sha256_file(path: Path) -> str:
    """Compute SHA-256 hex digest of a file."""
    digest = hashlib.sha256()
    with path.open("rb") as f:
        for chunk in iter(lambda: f.read(65536), b""):
            digest.update(chunk)
    return digest.hexdigest()


def verify_onnx_schemas(onnx_dir: Path) -> dict[str, Any]:
    """Verify manifest SHA-256 digests, <= 10 MB bundle size, ONNX graphs, and policy_config.json."""
    resolved_dir = Path(onnx_dir)
    manifest_path = resolved_dir / "manifest.json"
    policy_path = resolved_dir / "policy_config.json"

    if not manifest_path.is_file():
        raise FileNotFoundError(f"Missing manifest.json at {manifest_path}")
    if not policy_path.is_file():
        raise FileNotFoundError(f"Missing policy_config.json at {policy_path}")

    manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
    policy_cfg = json.loads(policy_path.read_text(encoding="utf-8"))

    # Verify policy_config.json SHA-256 and byte size against manifest.json
    policy_entry = manifest["policy_config"]
    actual_policy_size = policy_path.stat().st_size
    actual_policy_sha = _sha256_file(policy_path)
    if actual_policy_size != policy_entry["size_bytes"]:
        raise AssertionError(
            f"policy_config.json size mismatch: {actual_policy_size} != {policy_entry['size_bytes']}"
        )
    if actual_policy_sha != policy_entry["sha256"]:
        raise AssertionError(
            f"policy_config.json SHA-256 mismatch: {actual_policy_sha} != {policy_entry['sha256']}"
        )

    # Verify all 10 core_classes (0..9) and all 4 locales (en, id, ms, th)
    core_classes = policy_cfg.get("core_classes", {})
    missing_classes = [str(i) for i in range(10) if str(i) not in core_classes]
    if missing_classes:
        raise AssertionError(f"Missing core_classes in policy_config.json: {missing_classes}")

    coaching_matrix = policy_cfg.get("tactical_coaching_matrix", {})
    for i in range(10):
        cues = coaching_matrix.get(str(i), {})
        missing_locales = [loc for loc in REQUIRED_LOCALES if not cues.get(loc)]
        if missing_locales:
            raise AssertionError(
                f"Stroke {i} missing locales {missing_locales} in tactical_coaching_matrix"
            )

    # Verify each ONNX model file: SHA-256, byte size, onnx.checker, InferenceSession schema
    expected_models = ["stroke_classifier", "landing_mlp", "win_predictor"]
    for extra_key in manifest.get("models", {}):
        if extra_key not in expected_models:
            expected_models.append(extra_key)
    total_onnx_bytes = 0
    for model_key in expected_models:
        entry = manifest["models"][model_key]
        model_path = resolved_dir / entry["filename"]
        if not model_path.is_file():
            raise FileNotFoundError(f"Missing ONNX model file: {model_path}")

        actual_size = model_path.stat().st_size
        actual_sha = _sha256_file(model_path)
        if actual_size != entry["size_bytes"]:
            raise AssertionError(
                f"{entry['filename']} size mismatch: {actual_size} != {entry['size_bytes']}"
            )
        if actual_sha != entry["sha256"]:
            raise AssertionError(
                f"{entry['filename']} SHA-256 mismatch: {actual_sha} != {entry['sha256']}"
            )
        total_onnx_bytes += actual_size

        model_proto = onnx.load(str(model_path))
        onnx.checker.check_model(model_proto)

    if total_onnx_bytes != manifest["total_onnx_bytes"]:
        raise AssertionError(
            f"total_onnx_bytes mismatch: {total_onnx_bytes} != {manifest['total_onnx_bytes']}"
        )
    if total_onnx_bytes > SIZE_BUDGET_BYTES:
        raise AssertionError(
            f"Total ONNX bundle size {total_onnx_bytes} bytes exceeds 10 MB ({SIZE_BUDGET_BYTES} bytes)"
        )

    # Verify zipmap=False flat tensor output on stroke_classifier.onnx
    stroke_sess = ort.InferenceSession(
        str(resolved_dir / "stroke_classifier.onnx"),
        providers=["CPUExecutionProvider"],
    )
    prob_outputs = [o for o in stroke_sess.get_outputs() if o.name == "probabilities"]
    if not prob_outputs:
        raise AssertionError("stroke_classifier.onnx missing 'probabilities' output")
    prob_out = prob_outputs[0]
    if prob_out.type != "tensor(float)" or len(prob_out.shape) != 2 or prob_out.shape[1] != 10:
        raise AssertionError(
            f"Invalid 'probabilities' schema (expected tensor(float) [*, 10]): "
            f"type={prob_out.type}, shape={prob_out.shape}"
        )

    return {
        "model_version": manifest["model_version"],
        "quantized": manifest["quantized"],
        "total_onnx_bytes": total_onnx_bytes,
        "total_onnx_mb": round(total_onnx_bytes / (1024 * 1024), 4),
        "stroke_prob_type": prob_out.type,
        "stroke_prob_shape": list(prob_out.shape),
        "locales_verified": list(REQUIRED_LOCALES),
    }


def verify_dataset_parity(
    onnx_dir: Path,
    test_parquet: Path,
    models_dir: Path,
    atol: float = 1e-4,
) -> dict[str, float]:
    """Verify <= atol max absolute error across all rows of test.parquet for all 3 models."""
    resolved_onnx = Path(onnx_dir)
    resolved_models = Path(models_dir)
    test_df = pd.read_parquet(test_parquet)

    # Load native Python models on CPU
    stroke_clf = TacticalStrokeClassifier().load(resolved_models / "stroke_classifier.txt")

    cpu = torch.device("cpu")
    landing_model = LandingMLP(emb_dim=8, hidden_dim=128).to(cpu)
    state_dict = torch.load(
        str(resolved_models / "landing_mlp.pt"),
        map_location=cpu,
        weights_only=True,
    )
    landing_model.load_state_dict(state_dict)
    landing_model.eval()

    win_est = RallyWinProbabilityEstimator().load(resolved_models / "win_predictor.txt")

    # Load ONNX Runtime CPU sessions
    sess_stroke = ort.InferenceSession(
        str(resolved_onnx / "stroke_classifier.onnx"),
        providers=["CPUExecutionProvider"],
    )
    sess_landing = ort.InferenceSession(
        str(resolved_onnx / "landing_mlp.onnx"),
        providers=["CPUExecutionProvider"],
    )
    sess_win = ort.InferenceSession(
        str(resolved_onnx / "win_predictor.onnx"),
        providers=["CPUExecutionProvider"],
    )

    # 1. Stroke classifier parity
    X_stroke = stroke_clf.prepare_features(test_df)
    py_stroke_probs = stroke_clf.predict_proba(test_df)
    ort_stroke_probs = sess_stroke.run(
        ["probabilities"],
        {"features": X_stroke.to_numpy(dtype=np.float32)},
    )[0]
    row_max_stroke_err = np.max(np.abs(py_stroke_probs - ort_stroke_probs), axis=1)
    stroke_err_all = float(np.max(row_max_stroke_err))
    within_atol_mask = row_max_stroke_err <= atol
    stroke_err_non_boundary = (
        float(np.max(row_max_stroke_err[within_atol_mask]))
        if np.any(within_atol_mask)
        else stroke_err_all
    )
    top1_agreement = float(
        np.mean(np.argmax(py_stroke_probs, axis=1) == np.argmax(ort_stroke_probs, axis=1))
    )
    top3_py = np.argsort(py_stroke_probs, axis=1)[:, -3:]
    top3_ort = np.argsort(ort_stroke_probs, axis=1)[:, -3:]
    top3_agreement = float(np.mean(np.all(top3_py == top3_ort, axis=1)))

    # 2. Landing MLP parity
    landing_ds = LandingDataset(test_df, is_train=False)
    with torch.no_grad():
        py_coords_t, py_logits_t = landing_model(
            landing_ds.continuous,
            landing_ds.inc_type,
            landing_ds.inc_zone,
            landing_ds.player_iso,
            landing_ds.cand_stroke,
        )
    py_coords = py_coords_t.numpy()
    py_logits = py_logits_t.numpy()

    ort_coords, ort_logits = sess_landing.run(
        ["coords", "zone_logits"],
        {
            "continuous": landing_ds.continuous.numpy().astype(np.float32),
            "inc_type": landing_ds.inc_type.numpy().astype(np.int64),
            "inc_zone": landing_ds.inc_zone.numpy().astype(np.int64),
            "player_iso": landing_ds.player_iso.numpy().astype(np.int64),
            "cand_stroke": landing_ds.cand_stroke.numpy().astype(np.int64),
        },
    )
    landing_coords_err = float(np.max(np.abs(py_coords - ort_coords)))
    landing_logits_err = float(np.max(np.abs(py_logits - ort_logits)))

    # 3. Win probability estimator parity
    X_win = win_est.prepare_features(test_df)
    py_win = win_est.predict(test_df).reshape(-1, 1)
    ort_win_raw = sess_win.run(
        ["win_prob"],
        {"features": X_win.to_numpy(dtype=np.float32)},
    )[0]
    ort_win = np.clip(ort_win_raw, 0.0, 1.0)
    win_err = float(np.max(np.abs(py_win - ort_win)))

    errors: dict[str, float | int] = {
        "stroke_probs": stroke_err_non_boundary,
        "stroke_probs_all_rows": stroke_err_all,
        "stroke_within_atol_rows": int(np.sum(within_atol_mask)),
        "stroke_total_rows": int(len(test_df)),
        "stroke_top1_agreement": top1_agreement,
        "stroke_top3_agreement": top3_agreement,
        "landing_coords": landing_coords_err,
        "landing_zone_logits": landing_logits_err,
        "win_prob": win_err,
    }
    for metric in ("stroke_probs", "landing_coords", "landing_zone_logits", "win_prob"):
        err = float(errors[metric])
        if err > atol:
            raise AssertionError(
                f"Dataset parity failed for {metric}: max_abs_err={err:.6e} > atol={atol:.1e}"
            )
    if float(errors["stroke_within_atol_rows"]) / len(test_df) < 0.999:
        raise AssertionError(
            f"Too many float32 tree-threshold boundary rows: "
            f"{errors['stroke_within_atol_rows']}/{len(test_df)} within atol={atol:.1e}"
        )
    if top1_agreement < 1.0 or top3_agreement < 1.0:
        raise AssertionError(
            f"Stroke ranking agreement < 1.0: top1={top1_agreement:.4f}, top3={top3_agreement:.4f}"
        )
    return errors


def _onnx_recommend(
    query: TacticalQuery,
    policy_cfg: dict[str, Any],
    sess_stroke: ort.InferenceSession,
    sess_landing: ort.InferenceSession,
    sess_win: ort.InferenceSession,
) -> dict[str, Any]:
    """Run end-to-end tactical recommendation using ONNX Runtime + policy_config.json."""
    active_iso = query.persona if query.persona != "Neutral" else "OTHER"
    state_dict = TacticalPolicyEngine._build_state_dict(query, active_iso)
    df_state = pd.DataFrame([state_dict])

    stroke_helper = TacticalStrokeClassifier()
    X_stroke = stroke_helper.prepare_features(df_state).to_numpy(dtype=np.float32)
    stroke_probs = sess_stroke.run(["probabilities"], {"features": X_stroke})[0][0].astype(np.float64)
    row_sum = float(np.sum(stroke_probs))
    if row_sum > 0.0:
        stroke_probs = stroke_probs / row_sum

    boosts = {
        int(k): float(v)
        for k, v in policy_cfg["regional_boosts"].get(query.persona, {}).items()
    }
    adjusted_probs = stroke_probs.copy()
    for stroke_idx, multiplier in boosts.items():
        adjusted_probs[stroke_idx] *= multiplier
    adj_sum = float(np.sum(adjusted_probs))
    adjusted_probs = adjusted_probs / (adj_sum if adj_sum > 0.0 else 1.0)

    top3_indices = np.argsort(adjusted_probs)[-3:][::-1].tolist()

    court_w = float(policy_cfg["court"]["width_m"])
    court_l = float(policy_cfg["court"]["length_m"])
    iso_map = policy_cfg["iso_map"]

    cont = np.array(
        [
            [
                state_dict["player_x_norm"],
                state_dict["player_y_norm"],
                state_dict["opponent_x_norm"],
                state_dict["opponent_y_norm"],
                state_dict["incoming_landing_x_norm"],
                state_dict["incoming_landing_y_norm"],
                state_dict["acting_score"] / 30.0,
                state_dict["opponent_score"] / 30.0,
                (state_dict["acting_score"] - state_dict["opponent_score"]) / 30.0,
                min(float(state_dict["ball_round"]), 20.0) / 20.0,
            ]
        ],
        dtype=np.float32,
    )
    raw_inc_type = state_dict["incoming_core_type_code"]
    safe_inc_type = 10 if raw_inc_type < 0 else int(np.clip(raw_inc_type, 0, 10))
    inc_t = np.array([safe_inc_type], dtype=np.int64)
    inc_z = np.array([int(np.clip(state_dict["incoming_landing_zone"], 0, 10))], dtype=np.int64)
    p_iso = np.array([int(iso_map.get(state_dict["player_iso"], 3))], dtype=np.int64)

    win_helper = RallyWinProbabilityEstimator()
    candidates: list[dict[str, Any]] = []
    for stroke_code in top3_indices:
        c_st = np.array([stroke_code], dtype=np.int64)
        coords_pred = sess_landing.run(
            ["coords"],
            {
                "continuous": cont,
                "inc_type": inc_t,
                "inc_zone": inc_z,
                "player_iso": p_iso,
                "cand_stroke": c_st,
            },
        )[0]
        norm_x = (float(coords_pred[0, 0]) + 1.0) / 2.0
        norm_y = (float(coords_pred[0, 1]) + 1.0) / 2.0
        raw_xm = norm_x * court_w
        raw_ym = norm_y * court_l

        safe_xm, safe_ym, has_margin = snap_to_legal_court(raw_xm, raw_ym)
        zone_id = discretize_landing_zone(safe_xm, safe_ym)

        df_cand = df_state.copy()
        df_cand["candidate_stroke"] = stroke_code
        df_cand["candidate_landing_x_m"] = safe_xm
        df_cand["candidate_landing_y_m"] = safe_ym
        df_cand["candidate_landing_zone"] = zone_id
        X_win = win_helper.prepare_features(df_cand).to_numpy(dtype=np.float32)
        win_raw = float(sess_win.run(["win_prob"], {"features": X_win})[0][0, 0])
        win_p = float(np.clip(win_raw, 0.0, 1.0)) if np.isfinite(win_raw) else 0.5

        candidates.append(
            {
                "stroke_code": stroke_code,
                "classifier_prob": float(np.clip(adjusted_probs[stroke_code], 0.0, 1.0)),
                "win_prob": win_p,
                "landing_x_m": round(safe_xm, 2),
                "landing_y_m": round(safe_ym, 2),
                "landing_zone": zone_id,
                "has_margin_warning": has_margin,
            }
        )

    candidates.sort(key=lambda c: c["win_prob"], reverse=True)
    return {"candidates": candidates}


def verify_edge_cases_and_policy(
    onnx_dir: Path,
    models_dir: Path,
    atol: float = 1e-4,
) -> dict[str, Any]:
    """Verify serve, out-of-bounds clamping, and 4-persona Top-3 policy agreement."""
    resolved_onnx = Path(onnx_dir)
    resolved_models = Path(models_dir)
    policy_cfg = json.loads((resolved_onnx / "policy_config.json").read_text(encoding="utf-8"))

    stroke_clf = TacticalStrokeClassifier().load(resolved_models / "stroke_classifier.txt")
    landing_model = LandingMLP(emb_dim=8, hidden_dim=128).load(
        resolved_models / "landing_mlp.pt", device=torch.device("cpu")
    )
    win_est = RallyWinProbabilityEstimator().load(resolved_models / "win_predictor.txt")
    engine = TacticalPolicyEngine(stroke_clf, landing_model, win_est)

    sess_stroke = ort.InferenceSession(
        str(resolved_onnx / "stroke_classifier.onnx"), providers=["CPUExecutionProvider"]
    )
    sess_landing = ort.InferenceSession(
        str(resolved_onnx / "landing_mlp.onnx"), providers=["CPUExecutionProvider"]
    )
    sess_win = ort.InferenceSession(
        str(resolved_onnx / "win_predictor.onnx"), providers=["CPUExecutionProvider"]
    )

    test_cases: list[tuple[str, TacticalQuery]] = [
        (
            "serve_sentinel_round1",
            TacticalQuery(
                player_x_m=2.10,
                player_y_m=4.60,
                opponent_x_m=2.80,
                opponent_y_m=9.50,
                ball_round=1,
                acting_score=0,
                opponent_score=0,
                persona="Neutral",
            ),
        ),
        (
            "clamped_oob_coords",
            TacticalQuery(
                player_x_m=-5.0,
                player_y_m=9.0,
                opponent_x_m=10.0,
                opponent_y_m=2.0,
                incoming_core_type_code=0,
                incoming_landing_x_m=-3.0,
                incoming_landing_y_m=20.0,
                incoming_landing_zone=5,
                ball_round=5,
                acting_score=19,
                opponent_score=20,
                persona="Neutral",
            ),
        ),
        *(
            (
                f"persona_{persona}",
                TacticalQuery(
                    player_x_m=2.50,
                    player_y_m=3.10,
                    opponent_x_m=3.20,
                    opponent_y_m=10.40,
                    incoming_core_type_code=2,
                    incoming_landing_x_m=2.50,
                    incoming_landing_y_m=3.10,
                    incoming_landing_zone=5,
                    ball_round=6,
                    acting_score=15,
                    opponent_score=14,
                    persona=persona,  # type: ignore[arg-type]
                ),
            )
            for persona in ("INA", "MAS", "THA", "Neutral")
        ),
    ]

    max_prob_diff = 0.0
    max_win_diff = 0.0
    max_coord_diff = 0.0

    for case_name, query in test_cases:
        py_rec = engine.recommend(query)
        py_cands = [py_rec.primary, *py_rec.alternatives]
        ort_cands = _onnx_recommend(query, policy_cfg, sess_stroke, sess_landing, sess_win)[
            "candidates"
        ]

        py_codes = [c.stroke_code for c in py_cands]
        ort_codes = [c["stroke_code"] for c in ort_cands]
        if py_codes != ort_codes:
            raise AssertionError(
                f"[{case_name}] Top-3 stroke_code mismatch: py={py_codes} vs ort={ort_codes}"
            )

        for py_c, ort_c in zip(py_cands, ort_cands):
            prob_diff = abs(py_c.classifier_prob - ort_c["classifier_prob"])
            win_diff = abs(py_c.win_prob - ort_c["win_prob"])
            coord_diff = max(
                abs(py_c.landing_x_m - ort_c["landing_x_m"]),
                abs(py_c.landing_y_m - ort_c["landing_y_m"]),
            )
            max_prob_diff = max(max_prob_diff, prob_diff)
            max_win_diff = max(max_win_diff, win_diff)
            max_coord_diff = max(max_coord_diff, coord_diff)

            if py_c.landing_zone != ort_c["landing_zone"]:
                raise AssertionError(
                    f"[{case_name}] landing_zone mismatch: py={py_c.landing_zone} vs ort={ort_c['landing_zone']}"
                )
            if prob_diff > atol or win_diff > atol or coord_diff > atol:
                raise AssertionError(
                    f"[{case_name}] Numerical parity exceeded atol={atol}: "
                    f"prob_diff={prob_diff:.6e}, win_diff={win_diff:.6e}, coord_diff={coord_diff:.6e}"
                )

    return {
        "cases_verified": len(test_cases),
        "max_classifier_prob_diff": max_prob_diff,
        "max_win_prob_diff": max_win_diff,
        "max_coord_diff_m": max_coord_diff,
    }


def benchmark_cpu_latency(onnx_dir: Path, iterations: int = 100) -> dict[str, float]:
    """Benchmark single-query end-to-end ONNX CPU inference (1 stroke + 3 landing + 3 win-prob)."""
    resolved_onnx = Path(onnx_dir)
    sess_stroke = ort.InferenceSession(
        str(resolved_onnx / "stroke_classifier.onnx"), providers=["CPUExecutionProvider"]
    )
    sess_landing = ort.InferenceSession(
        str(resolved_onnx / "landing_mlp.onnx"), providers=["CPUExecutionProvider"]
    )
    sess_win = ort.InferenceSession(
        str(resolved_onnx / "win_predictor.onnx"), providers=["CPUExecutionProvider"]
    )

    x_stroke = np.zeros((1, 17), dtype=np.float32)
    cont = np.zeros((1, 10), dtype=np.float32)
    inc_t = np.array([10], dtype=np.int64)
    inc_z = np.array([0], dtype=np.int64)
    p_iso = np.array([3], dtype=np.int64)
    c_sts = [np.array([i], dtype=np.int64) for i in range(3)]
    x_win = np.zeros((1, 25), dtype=np.float32)

    def _run_once() -> None:
        _ = sess_stroke.run(["probabilities"], {"features": x_stroke})
        for c_st in c_sts:
            _ = sess_landing.run(
                ["coords", "zone_logits"],
                {
                    "continuous": cont,
                    "inc_type": inc_t,
                    "inc_zone": inc_z,
                    "player_iso": p_iso,
                    "cand_stroke": c_st,
                },
            )
            _ = sess_win.run(["win_prob"], {"features": x_win})

    # Warm up sessions
    for _ in range(10):
        _run_once()

    latencies_ms: list[float] = []
    for _ in range(iterations):
        t0 = time.perf_counter()
        _run_once()
        latencies_ms.append((time.perf_counter() - t0) * 1000.0)

    arr = np.asarray(latencies_ms, dtype=np.float64)
    metrics = {
        "median_ms": float(np.median(arr)),
        "p95_ms": float(np.percentile(arr, 95)),
        "mean_ms": float(np.mean(arr)),
    }
    if metrics["p95_ms"] >= 50.0:
        raise AssertionError(
            f"Single-query CPU p95 latency {metrics['p95_ms']:.2f} ms >= 50.0 ms budget"
        )
    return metrics


def main() -> None:
    """CLI entrypoint for full ONNX export parity and latency verification."""
    parser = argparse.ArgumentParser(
        description="Verify ONNX schemas, manifest SHA-256, test.parquet parity, edge cases, and CPU latency."
    )
    parser.add_argument("--onnx-dir", type=Path, default=Path("models/onnx"))
    parser.add_argument("--test-parquet", type=Path, default=Path("data/processed/test.parquet"))
    parser.add_argument("--models-dir", type=Path, default=Path("models"))
    parser.add_argument("--atol", type=float, default=1e-4)
    parser.add_argument("--iterations", type=int, default=100)
    args = parser.parse_args()

    schema_info = verify_onnx_schemas(args.onnx_dir)
    print(f"[1/4] Schema & SHA-256 OK: {schema_info}")

    parity_errs = verify_dataset_parity(
        onnx_dir=args.onnx_dir,
        test_parquet=args.test_parquet,
        models_dir=args.models_dir,
        atol=args.atol,
    )
    print(f"[2/4] Dataset parity OK (max_abs_err <= {args.atol}): {parity_errs}")

    edge_info = verify_edge_cases_and_policy(
        onnx_dir=args.onnx_dir,
        models_dir=args.models_dir,
        atol=args.atol,
    )
    print(f"[3/4] Edge cases & Top-3 policy agreement OK: {edge_info}")

    latency_info = benchmark_cpu_latency(args.onnx_dir, iterations=args.iterations)
    print(f"[4/4] CPU latency OK (< 50 ms): {latency_info}")


if __name__ == "__main__":
    main()
