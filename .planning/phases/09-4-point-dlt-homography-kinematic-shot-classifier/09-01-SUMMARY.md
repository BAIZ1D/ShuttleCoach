---
phase: 09-4-point-dlt-homography-kinematic-shot-classifier
plan: 01
subsystem: ml-perception
tags: [lightgbm, onnx, kinematic-classifier, dlt-homography, cam-04]
requires: []
provides:
  - KinematicShotClassifier with 8 domain-invariant trajectory and wrist-height features
  - Compact 437,221-byte ONNX multiclass classifier (models/onnx/kinematic_classifier.onnx)
  - Manifest registration in models/onnx/manifest.json
affects:
  - frontend/src/perception/kinematicClassifier.ts
  - frontend/src/engine/onnxWorker.ts
tech-stack:
  added: []
  patterns:
    - Compact multiclass LightGBM (max_depth=5, n_estimators=40, num_leaves=15) for <= 512 KB ONNX
    - Domain-invariant kinematic feature engineering with NaN/Inf sanitization to float32
key-files:
  created:
    - src/models/kinematic.py
    - models/kinematic_classifier.txt
    - models/onnx/kinematic_classifier.onnx
    - tests/test_kinematic_classifier.py
  modified:
    - src/export/onnx_export.py
    - src/export/parity.py
    - models/onnx/manifest.json
key-decisions:
  - "Reduced LightGBM num_leaves from 24 to 15 (max_depth=5, n_estimators=40) to bring kinematic_classifier.onnx from 704,404 bytes down to 437,221 bytes (<= 512 KB) while preserving 93.97% Top-3 accuracy."
  - "Updated verify_onnx_schemas in src/export/parity.py to dynamically include all models registered in manifest.json so total_onnx_bytes verification stays consistent."
metrics:
  duration: 4m
  completed: 2026-11-17
---

# Phase 9 Plan 1: Kinematic Incoming-Shot Classifier & ONNX Export Summary

**Trained and exported a 437 KB LightGBM kinematic incoming-shot classifier (`CAM-04`) using 8 domain-invariant trajectory features, achieving 93.97% Top-3 accuracy on `test.parquet` and `±1e-4` Python-vs-ONNX parity.**

## Performance

- **Duration:** ~4 min
- **Completed:** 2026-11-17
- **Tasks:** 2
- **Files created/modified:** 7

## Accomplishments

- Implemented [`KinematicShotClassifier`](file:///Users/baizid_alhamid/Downloads/GSE%20Project/src/models/kinematic.py) with the 8 ordered domain-invariant features (`launch_angle_rad`, `vertical_apex_norm`, `initial_speed_mps`, `flight_dx_m`, `flight_dy_m`, `opp_depth_y_m`, `is_overhead`, `is_near_net`) and `NaN`/`Inf` sanitization to `float32`.
- Trained on `data/processed/train.parquet` with smoothed inverse-sqrt class weights, achieving **70.12% Top-1**, **93.97% Top-3**, and **0.6422 Macro-F1** on `data/processed/test.parquet`.
- Added `_export_kinematic_classifier` to [`onnx_export.py`](file:///Users/baizid_alhamid/Downloads/GSE%20Project/src/export/onnx_export.py) (`zipmap=False`, opset 15, `FloatTensorType([None, 8])`), producing [`kinematic_classifier.onnx`](file:///Users/baizid_alhamid/Downloads/GSE%20Project/models/onnx/kinematic_classifier.onnx) at **437,221 bytes** (`<= 524,288` bytes) and updating [`manifest.json`](file:///Users/baizid_alhamid/Downloads/GSE%20Project/models/onnx/manifest.json) (total bundle **4.2379 MB** `<= 10.0 MB`).
- Created [`test_kinematic_classifier.py`](file:///Users/baizid_alhamid/Downloads/GSE%20Project/tests/test_kinematic_classifier.py) verifying size budget, Top-3 accuracy, Python-vs-ONNX `±1e-4` parity, manifest SHA-256/schemas, and `NaN`/`Inf` input sanitization.

## Task Commits

1. **Task 1: Implement KinematicShotClassifier and export pipeline for <= 512 KB ONNX** — `7c27ff3` (`feat(09-01): train and export <=512KB kinematic shot classifier ONNX`)
2. **Task 2: Create pytest verification suite for accuracy, size, manifest, and Python-vs-ONNX parity** — `5dc0e3f` (`test(09-01): add kinematic classifier accuracy, size, parity, and manifest tests`)

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Reduced `num_leaves` from 24 to 15 to satisfy <= 512 KB ONNX size gate**
- **Found during:** Task 1 ONNX export
- **Issue:** With `num_leaves=24` and `n_estimators=40` (400 multiclass trees), `kinematic_classifier.onnx` was 704,404 bytes, exceeding the 524,288-byte (`512 KB`) limit.
- **Fix:** Set `num_leaves=15` in `KinematicShotClassifier.__init__`, reducing `kinematic_classifier.onnx` to 437,221 bytes while maintaining 93.97% Top-3 accuracy.
- **Files modified:** `src/models/kinematic.py`
- **Commit:** `7c27ff3`

**2. [Rule 3 - Blocking] Updated `verify_onnx_schemas` in `src/export/parity.py` for 4-model manifest**
- **Found during:** Verification (`pytest tests/test_onnx_export.py tests/test_api.py -q`)
- **Issue:** `verify_onnx_schemas` hardcoded `expected_models = ("stroke_classifier", "landing_mlp", "win_predictor")`, causing `total_onnx_bytes` mismatch (`4006586 != 4443807`) after `kinematic_classifier` was registered in `manifest.json`.
- **Fix:** Updated `verify_onnx_schemas` to include all models present in `manifest["models"]` when computing and validating `total_onnx_bytes` and ONNX checksums.
- **Files modified:** `src/export/parity.py`
- **Commit:** `7c27ff3`

## Verification Results

- `.venv/bin/pytest tests/test_kinematic_classifier.py -q`: **4 passed in 6.38s**
- `.venv/bin/pytest tests/test_onnx_export.py tests/test_api.py -q`: **29 passed, 1 warning in 6.63s**

## Self-Check: PASSED

- `models/onnx/kinematic_classifier.onnx`: FOUND (437,221 bytes)
- `models/kinematic_classifier.txt`: FOUND
- `src/models/kinematic.py`: FOUND
- `tests/test_kinematic_classifier.py`: FOUND
- Commits `7c27ff3` and `5dc0e3f`: FOUND in git log
