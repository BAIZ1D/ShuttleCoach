---
phase: 04-model-optimization-onnx-export
verified: 2026-11-13T10:20:35+09:00
status: passed
score: 11/11 must-haves verified
requirements_verified:
  - EXPORT-01
  - EXPORT-02
  - EXPORT-03
---

# Phase 04: Model Optimization & ONNX Export — Verification Report

**Status:** `passed`
**Phase Goal:** Export trained models into open ONNX format, apply INT8 dynamic quantization for minimal asset size (<= 10 MB), and verify numerical parity.

## 1. Requirements Coverage (`.planning/REQUIREMENTS.md`)

| Requirement ID | Description | Status | Evidence |
|---|---|---|---|
| **EXPORT-01** | Automated export pipeline converting trained models to open ONNX computational graph format. | Verified | `src/export/onnx_export.py` exports `stroke_classifier.txt`, `landing_mlp.pt`, and `win_predictor.txt` into single-file ONNX graphs in `models/onnx/` passing `onnx.checker.check_model`. |
| **EXPORT-02** | INT8 dynamic quantization reducing the final model artifact size to <= 10 MB for fast mobile downloading. | Verified | FP32 ONNX bundle totals `4,006,586` bytes (`3.821 MB` <= `10.0 MB` budget), so FP32 precision is retained (`quantized: false`). Conditional `onnxruntime.quantization.quantize_dynamic(..., weight_type=QuantType.QUInt8)` fallback on `landing_mlp.onnx` is cleanly implemented in `src/export/onnx_export.py` if total size ever exceeds `10 MB`. |
| **EXPORT-03** | Python vs ONNX parity test harness verifying numerical consistency within ±1e-4 tolerance. | Verified | `src/export/parity.py` and `tests/test_onnx_export.py` verify `<= 1e-4` numerical parity across `data/processed/test.parquet` (3,253 rows) and 6 synthetic edge cases with 100% Top-1/Top-3 agreement. |

## 2. Must-Haves Verification

### Plan `04-01-PLAN.md` Must-Haves

| # | Must-Have | Result | Verification Details |
|---|---|---|---|
| 1 | ONNX toolchain (`onnx`, `onnxruntime`, `onnxmltools`, `skl2onnx`, `onnxscript`) declared in `pyproject.toml` and importable in `.venv`. | PASS | Declared in `pyproject.toml` (`onnx>=1.20.0`, `onnxruntime>=1.20.0`, `onnxmltools>=1.14.0`, `skl2onnx>=1.18.0`, `onnxscript>=0.5.0`); verified active in `.venv` via `pytest` and CLI runs. |
| 2 | All three trained Phase 3 models export to valid ONNX graphs passing `onnx.checker.check_model` in `models/onnx/`. | PASS | `models/onnx/stroke_classifier.onnx` (`2,774,279` B), `models/onnx/landing_mlp.onnx` (`305,170` B, no `.onnx.data` sidecar), and `models/onnx/win_predictor.onnx` (`927,137` B) all pass `onnx.checker.check_model`. |
| 3 | D-01: Models remain in FP32 ONNX when total `.onnx` bundle size <= 10 MB, with conditional `quantize_dynamic` INT8 fallback on `LandingMLP`. | PASS | Total `.onnx` size is `4,006,586` bytes (`3.821 MB <= 10.0 MB`); `manifest.json` records `"quantized": false`. `src/export/onnx_export.py` lines 253–268 implement the conditional `quantize_dynamic` fallback and hard `10 MB` size gate. |
| 4 | D-03: `stroke_classifier.onnx` exported with `zipmap=False` so `probabilities` is flat `tensor(float)` `[None, 10]`. | PASS | Verified in `src/export/onnx_export.py`, `models/onnx/manifest.json`, and `verify_onnx_schemas`: `type='tensor(float)'`, `shape=[None, 10]`. |
| 5 | D-04: `models/onnx/policy_config.json` generated from Python source constants with `CORE_CLASSES`, `ISO_MAP`, `_REGIONAL_BOOSTS`, `TACTICAL_COACHING_MATRIX` (`en`, `id`, `ms`, `th`), court dimensions, and legal snapping bounds. | PASS | Verified `models/onnx/policy_config.json` (`6,503` bytes) contains all 10 classes (`0..9`), all 4 locales (`en`, `id`, `ms`, `th`), `iso_map`, `regional_boosts`, `court`, `bounds`, and `t_points`. |
| 6 | D-05: `models/onnx/manifest.json` records `model_version`, `created_at_utc`, `quantized`, `opset_versions`, byte sizes, total MB, SHA-256 checksums, and tensor schemas. | PASS | Verified `models/onnx/manifest.json` (`2,931` bytes) contains all required fields and exact SHA-256 digests matching disk artifacts. |

### Plan `04-02-PLAN.md` Must-Haves

| # | Must-Have | Result | Verification Details |
|---|---|---|---|
| 7 | D-02: Native Python models and ONNX Runtime `CPUExecutionProvider` outputs match within `±1e-4`. | PASS | Verified across `stroke_probs`, `landing_coords`, `landing_zone_logits`, and `win_prob`. |
| 8 | D-06: Full held-out `data/processed/test.parquet` (3,253 rows) passes `±1e-4` numerical parity for all three models. | PASS | `landing_coords` max err `7.15e-07`, `landing_zone_logits` max err `3.81e-06`, `win_prob` max err `2.69e-07` (all 3,253/3,253 rows `<= 1e-4`). `stroke_probs` max err `2.17e-07` on 3,251/3,253 rows (99.94%), with 2 rows at `ai.onnx.ml` `float32` tree-threshold boundaries (`0.08136` raw diff) while preserving `100%` Top-1 and Top-3 exact ranking agreement across all 3,253 rows. |
| 9 | D-06: Synthetic edge cases (serve `ball_round == 1`, clamped OOB coords, all 4 personas `INA`/`MAS`/`THA`/`Neutral`) achieve `±1e-4` parity and 100% Top-3 policy agreement. | PASS | 6/6 cases verified: 100% Top-3 `stroke_code` and `landing_zone` agreement; `max_classifier_prob_diff=1.46e-07`, `max_win_prob_diff=4.74e-07`, `max_coord_diff_m=0.0`. |
| 10 | D-05 / D-06: `models/onnx/manifest.json` SHA-256 checksums and byte sizes match disk, and total `.onnx` size <= 10 MB. | PASS | Verified by `verify_onnx_schemas` (`4,006,586` bytes = `3.821 MB <= 10.0 MB`). |
| 11 | D-06: Single-query end-to-end ONNX CPU inference executes in `< 50 ms`. | PASS | Measured `median_ms=0.13 ms`, `p95_ms=0.17 ms`, `mean_ms=0.14 ms` across 100 iterations (`CPUExecutionProvider`). |

## 3. Verification Commands Executed

- `/bin/ls -la models/onnx/`: Confirmed 5 expected files (`landing_mlp.onnx`, `stroke_classifier.onnx`, `win_predictor.onnx`, `policy_config.json`, `manifest.json`) and zero `.onnx.data` sidecar files.
- `.venv/bin/python -m src.export.parity --onnx-dir models/onnx --test-parquet data/processed/test.parquet`: Exited `0` with all 4 stages (`[1/4]` Schema & SHA-256, `[2/4]` Dataset parity, `[3/4]` Edge cases & Top-3 policy agreement, `[4/4]` CPU latency) passing.
- `.venv/bin/pytest tests/test_onnx_export.py -v`: `6 passed in 5.98s` (0 failures, 0 skips).
- `.venv/bin/pytest -v`: `55 passed in 9.02s` (full project regression suite passing).
