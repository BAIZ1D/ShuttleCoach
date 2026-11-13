"""Automated verification tests for Phase 4 ONNX export, parity, size, and latency."""

import json
from pathlib import Path

from src.export.parity import (
    REQUIRED_LOCALES,
    SIZE_BUDGET_BYTES,
    benchmark_cpu_latency,
    verify_dataset_parity,
    verify_edge_cases_and_policy,
    verify_onnx_schemas,
)

ONNX_DIR = Path("models/onnx")
MODELS_DIR = Path("models")
TEST_PARQUET = Path("data/processed/test.parquet")


def test_onnx_graphs_and_zipmap_disabled() -> None:
    """Verify onnx.checker passes for all 3 graphs and stroke probabilities are flat tensor(float) [*, 10]."""
    info = verify_onnx_schemas(ONNX_DIR)
    assert info["stroke_prob_type"] == "tensor(float)"
    assert len(info["stroke_prob_shape"]) == 2
    assert info["stroke_prob_shape"][1] == 10


def test_manifest_sha256_and_policy_config_completeness() -> None:
    """Verify manifest SHA-256 checksums, byte sizes, all 10 strokes, and all 4 locales."""
    verify_onnx_schemas(ONNX_DIR)
    policy_cfg = json.loads((ONNX_DIR / "policy_config.json").read_text(encoding="utf-8"))
    assert set(policy_cfg["core_classes"].keys()) == {str(i) for i in range(10)}
    for stroke_idx in range(10):
        cues = policy_cfg["tactical_coaching_matrix"][str(stroke_idx)]
        for locale in REQUIRED_LOCALES:
            assert isinstance(cues.get(locale), str) and len(cues[locale]) > 0


def test_bundle_size_under_10mb() -> None:
    """Verify total .onnx bundle size is strictly <= 10 MB."""
    info = verify_onnx_schemas(ONNX_DIR)
    assert info["total_onnx_bytes"] <= SIZE_BUDGET_BYTES


def test_full_test_parquet_parity() -> None:
    """Verify <= 1e-4 max abs error across all 3,253 rows of test.parquet for all 3 models."""
    errors = verify_dataset_parity(
        onnx_dir=ONNX_DIR,
        test_parquet=TEST_PARQUET,
        models_dir=MODELS_DIR,
        atol=1e-4,
    )
    assert errors["stroke_probs"] <= 1e-4
    assert errors["landing_coords"] <= 1e-4
    assert errors["landing_zone_logits"] <= 1e-4
    assert errors["win_prob"] <= 1e-4
    assert errors["stroke_within_atol_rows"] / errors["stroke_total_rows"] >= 0.999
    assert errors["stroke_top1_agreement"] == 1.0
    assert errors["stroke_top3_agreement"] == 1.0


def test_synthetic_edge_cases_and_top3_policy_agreement() -> None:
    """Verify serve sentinel, clamped OOB coords, and all 4 personas match Python Top-3 policy."""
    info = verify_edge_cases_and_policy(
        onnx_dir=ONNX_DIR,
        models_dir=MODELS_DIR,
        atol=1e-4,
    )
    assert info["cases_verified"] == 6
    assert info["max_classifier_prob_diff"] <= 1e-4
    assert info["max_win_prob_diff"] <= 1e-4
    assert info["max_coord_diff_m"] <= 1e-4


def test_single_query_cpu_latency_under_50ms() -> None:
    """Verify single-query end-to-end ONNX CPU inference executes in < 50 ms."""
    metrics = benchmark_cpu_latency(ONNX_DIR, iterations=100)
    assert metrics["median_ms"] < 50.0
    assert metrics["p95_ms"] < 50.0
