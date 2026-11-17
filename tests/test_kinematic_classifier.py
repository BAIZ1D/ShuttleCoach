"""Automated verification tests for Phase 9 KinematicShotClassifier & ONNX parity."""

import hashlib
import json
import os
from pathlib import Path

os.environ.setdefault("KMP_DUPLICATE_LIB_OK", "TRUE")
os.environ.setdefault("OMP_NUM_THREADS", "1")

import lightgbm as lgb
import numpy as np
import onnxruntime as ort
import pandas as pd
from sklearn.metrics import top_k_accuracy_score

from src.models.kinematic import KinematicShotClassifier

ONNX_PATH = Path("models/onnx/kinematic_classifier.onnx")
MODEL_TXT_PATH = Path("models/kinematic_classifier.txt")
MANIFEST_PATH = Path("models/onnx/manifest.json")
TEST_PARQUET_PATH = Path("data/processed/test.parquet")
MAX_ONNX_BYTES = 512 * 1024  # 524,288 bytes


def test_kinematic_onnx_size_budget() -> None:
    """Verify kinematic_classifier.onnx exists and is <= 512 KB."""
    assert ONNX_PATH.exists(), f"Missing ONNX model at {ONNX_PATH}"
    size_bytes = ONNX_PATH.stat().st_size
    assert size_bytes <= MAX_ONNX_BYTES, (
        f"kinematic_classifier.onnx size {size_bytes} bytes exceeds {MAX_ONNX_BYTES} bytes"
    )


def test_kinematic_top3_accuracy_on_test_parquet() -> None:
    """Verify KinematicShotClassifier achieves >= 65% Top-3 accuracy on test.parquet."""
    assert MODEL_TXT_PATH.exists(), f"Missing LightGBM model at {MODEL_TXT_PATH}"
    test_df = pd.read_parquet(TEST_PARQUET_PATH)
    X_test = KinematicShotClassifier.prepare_features(test_df)
    y_test = test_df["target_core_type"].astype(int).to_numpy()

    booster = lgb.Booster(model_file=str(MODEL_TXT_PATH))
    probs = np.asarray(booster.predict(X_test), dtype=np.float64)

    top3 = float(top_k_accuracy_score(y_test, probs, k=3, labels=list(range(10))))
    assert top3 >= 0.65, f"Top-3 accuracy {top3:.4f} < 0.65"


def test_kinematic_python_vs_onnx_parity() -> None:
    """Verify Python LightGBM and ONNX Runtime probabilities match within +-1e-4."""
    test_df = pd.read_parquet(TEST_PARQUET_PATH).iloc[:256]
    X_sample = KinematicShotClassifier.prepare_features(test_df).to_numpy(dtype=np.float32)

    booster = lgb.Booster(model_file=str(MODEL_TXT_PATH))
    py_probs = np.asarray(booster.predict(X_sample), dtype=np.float32)

    sess = ort.InferenceSession(str(ONNX_PATH), providers=["CPUExecutionProvider"])
    output_names = [out.name for out in sess.get_outputs()]
    prob_idx = output_names.index("probabilities")
    onnx_outputs = sess.run(None, {"features": X_sample})
    onnx_probs = np.asarray(onnx_outputs[prob_idx], dtype=np.float32)

    assert onnx_probs.shape == (256, 10)
    assert np.allclose(py_probs, onnx_probs, atol=1e-4), (
        f"Max abs diff {np.max(np.abs(py_probs - onnx_probs))} exceeds 1e-4"
    )


def test_kinematic_manifest_and_nan_sanitization() -> None:
    """Verify manifest registration and NaN/Inf sanitization in prepare_features."""
    manifest = json.loads(MANIFEST_PATH.read_text(encoding="utf-8"))
    assert "kinematic_classifier" in manifest["models"]
    entry = manifest["models"]["kinematic_classifier"]

    expected_bytes = ONNX_PATH.stat().st_size
    expected_sha = hashlib.sha256(ONNX_PATH.read_bytes()).hexdigest()

    assert entry["filename"] == "kinematic_classifier.onnx"
    assert entry["size_bytes"] == expected_bytes
    assert entry["sha256"] == expected_sha
    assert entry["inputs"][0]["shape"] == [None, 8]

    prob_outputs = [o for o in entry["outputs"] if o["name"] == "probabilities"]
    assert len(prob_outputs) == 1
    assert prob_outputs[0]["dtype"] == "tensor(float)"
    assert prob_outputs[0]["shape"] == [None, 10]

    bad_df = pd.DataFrame(
        {
            "player_x_m": [np.nan, np.inf, -np.inf],
            "player_y_m": [3.0, np.nan, 1.5],
            "landing_x_m": [np.inf, 2.5, np.nan],
            "landing_y_m": [10.0, -np.inf, 12.0],
            "hit_height": [1, np.nan, 2],
            "opponent_y_m": [np.nan, 11.0, np.inf],
        }
    )
    feats = KinematicShotClassifier().prepare_features(bad_df)
    assert list(feats.columns) == KinematicShotClassifier.KINEMATIC_FEATURE_COLS
    assert feats.dtypes.eq(np.float32).all()
    assert np.isfinite(feats.to_numpy()).all()
