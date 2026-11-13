---
phase: 04-model-optimization-onnx-export
plan: 01
subsystem: ml-export
tags: [onnx, onnxruntime, onnxmltools, skl2onnx, onnxscript, lightgbm, pytorch]

# Dependency graph
requires:
  - phase: 03-tactical-ml-model-development-evaluation
    provides: Trained stroke_classifier.txt, landing_mlp.pt, win_predictor.txt, and TacticalPolicyEngine constants
provides:
  - ONNX toolchain dependencies in pyproject.toml and .venv
  - src/export/onnx_export.py CLI and export_all_models/export_policy_config API
  - Self-contained FP32 ONNX models in models/onnx/ (3.821 MB total)
  - Synchronized models/onnx/policy_config.json and SHA-256 models/onnx/manifest.json
affects: [04-02-parity-verification, 06-onnx-web-inference, 07-fastapi-distribution]

# Tech tracking
tech-stack:
  added: [onnx==1.23.2, onnxruntime==1.31.1, onnxmltools==1.16.0, skl2onnx==1.20.0, onnxscript==0.7.2]
  patterns: [macOS arm64 OpenMP guard in src/export/__init__.py, zipmap=False flat tensor LightGBM export, external_data=False single-file PyTorch ONNX export]

key-files:
  created:
    - src/export/__init__.py
    - src/export/onnx_export.py
    - models/onnx/stroke_classifier.onnx
    - models/onnx/landing_mlp.onnx
    - models/onnx/win_predictor.onnx
    - models/onnx/policy_config.json
    - models/onnx/manifest.json
  modified:
    - pyproject.toml

key-decisions:
  - "Kept all three models in FP32 ONNX (quantized=false) because total ONNX bundle size is 3.821 MB (4,006,586 bytes), well below the 10.0 MB budget (D-01)."
  - "Used integer target_opset=15 for onnxmltools.convert_lightgbm (onnxmltools 1.16.0 LightGBM converter max supported opset) while exporting LandingMLP at opset_version=17 with external_data=False."
  - "Used lazy __getattr__ in src/export/__init__.py to avoid runpy sys.modules warning when invoking python -m src.export.onnx_export."

patterns-established:
  - "Single-file ONNX bundle layout in models/onnx/ with SHA-256 manifest and policy_config.json."

requirements-completed:
  - EXPORT-01
  - EXPORT-02

# Metrics
duration: 3 min
completed: 2026-11-13
---

# Phase 4 Plan 1: ONNX Toolchain & Model Export Summary

**Exported all three Phase 3 models (`stroke_classifier.onnx`, `landing_mlp.onnx`, `win_predictor.onnx`) to single-file FP32 ONNX graphs totaling 3.821 MB with synchronized `policy_config.json` and SHA-256 `manifest.json`**

## Performance

- **Duration:** 3 min
- **Started:** 2026-11-13T01:11:27Z
- **Completed:** 2026-11-13T01:15:02Z
- **Tasks:** 2
- **Files modified:** 8

## Accomplishments
- Added `onnx>=1.20.0`, `onnxruntime>=1.20.0`, `onnxmltools>=1.14.0`, `skl2onnx>=1.18.0`, and `onnxscript>=0.5.0` to `pyproject.toml` and installed into `.venv`.
- Implemented `src/export/onnx_export.py` with `zipmap=False` LightGBM conversion, `external_data=False` PyTorch `LandingMLP` export, `onnx.checker.check_model` validation, and conditional INT8 quantization fallback (`<= 10 MB` gate).
- Generated `models/onnx/` bundle totaling `4,006,586` bytes (`3.821 MB`, `quantized=false`), with `policy_config.json` (`en`, `id`, `ms`, `th` cues + court bounds) and `manifest.json` (SHA-256 checksums + tensor schemas).

## Task Commits

Each task was committed atomically:

1. **Task 1: Add ONNX toolchain dependencies to pyproject.toml and install into .venv** - `4f2b20d` (chore)
2. **Task 2: Implement src/export package and generate models/onnx/ bundle** - `71feb12` (feat)

## Files Created/Modified
- `pyproject.toml` - Added ONNX export and runtime dependencies (`onnx`, `onnxruntime`, `onnxmltools`, `skl2onnx`, `onnxscript`).
- `src/export/__init__.py` - Applied macOS arm64 OpenMP guard and lazy exports for `export_all_models` and `export_policy_config`.
- `src/export/onnx_export.py` - Automated ONNX export pipeline, conditional INT8 quantization gate, `policy_config.json` serializer, and `manifest.json` generator.
- `models/onnx/stroke_classifier.onnx` - LightGBM stroke classifier ONNX graph (`2,774,279` bytes, `probabilities` `tensor(float)` `[None, 10]`).
- `models/onnx/landing_mlp.onnx` - PyTorch `LandingMLP` ONNX graph (`305,170` bytes, single-file without `.onnx.data`).
- `models/onnx/win_predictor.onnx` - LightGBM rally win-probability regressor ONNX graph (`927,137` bytes, output `win_prob` `[None, 1]`).
- `models/onnx/policy_config.json` - Serialized `CORE_CLASSES`, `ISO_MAP`, `_REGIONAL_BOOSTS`, `TACTICAL_COACHING_MATRIX` (`en`/`id`/`ms`/`th`), court dimensions, legal bounds, and T-points.
- `models/onnx/manifest.json` - Versioned (`1.0.0`) SHA-256 checksums, byte sizes, and `InferenceSession` tensor schemas.

## Decisions Made
- Kept all three models in FP32 ONNX (`quantized: false`) since total ONNX bundle size is `3.821 MB`, well under the `10.0 MB` limit (per D-01).
- Passed `target_opset=15` (integer) to `onnxmltools.convert_lightgbm` because `onnxmltools==1.16.0` raises `TypeError` on dict opset specs and caps LightGBM opset at `15`, while exporting `LandingMLP` at `opset_version=17` with `external_data=False`.
- Used `__getattr__` in `src/export/__init__.py` to avoid `runpy` `sys.modules` warnings when running `python -m src.export.onnx_export`.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Fixed onnxmltools target_opset type and version cap**
- **Found during:** Task 2 (Implement src/export package and generate models/onnx/ bundle)
- **Issue:** `onnxmltools.convert_lightgbm` raised `TypeError: '>' not supported between instances of 'dict' and 'int'` when given `{"": 17, "ai.onnx.ml": 3}`, and `RuntimeError` for `target_opset=17` (max supported by `onnxmltools==1.16.0` is `15`).
- **Fix:** Updated `TARGET_OPSET = 15` in `src/export/onnx_export.py` for LightGBM conversion while keeping `opset_version=17` for `LandingMLP`.
- **Files modified:** `src/export/onnx_export.py`
- **Verification:** `.venv/bin/python -m src.export.onnx_export --output-dir models/onnx` exited 0 and `onnx.checker.check_model` passed on all 3 graphs.
- **Committed in:** `71feb12`

**2. [Rule 1 - Bug] Eliminated runpy sys.modules warning via lazy __getattr__**
- **Found during:** Task 2 (Implement src/export package and generate models/onnx/ bundle)
- **Issue:** Eagerly importing `src.export.onnx_export` inside `src/export/__init__.py` triggered a `RuntimeWarning` when executing `python -m src.export.onnx_export`.
- **Fix:** Replaced eager import in `src/export/__init__.py` with `__getattr__` lazy resolution.
- **Files modified:** `src/export/__init__.py`
- **Verification:** Re-ran `python -m src.export.onnx_export` cleanly with zero warnings.
- **Committed in:** `71feb12`

---

**Total deviations:** 2 auto-fixed (2 Rule 1 bugs)
**Impact on plan:** Both fixes necessary for clean execution with `onnxmltools==1.16.0` and `runpy`. No scope creep.

## Issues Encountered
None

## User Setup Required
None - no external service configuration required.

## Next Phase Readiness
- `models/onnx/` bundle and `src/export/` package are ready for Plan 04-02 (`tests/test_onnx_export.py` full `test.parquet` parity verification, edge cases, and CPU latency benchmark).

## Self-Check: PASSED
- `models/onnx/stroke_classifier.onnx`, `models/onnx/landing_mlp.onnx`, `models/onnx/win_predictor.onnx`, `models/onnx/policy_config.json`, `models/onnx/manifest.json` all verified on disk.
- Commits `4f2b20d` and `71feb12` verified in `git log`.

---
*Phase: 04-model-optimization-onnx-export*
*Completed: 2026-11-13*
