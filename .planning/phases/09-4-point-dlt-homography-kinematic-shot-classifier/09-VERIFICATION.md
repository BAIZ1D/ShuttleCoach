---
phase: 09-4-point-dlt-homography-kinematic-shot-classifier
verified: 2026-11-17T05:43:30Z
status: passed
score: 9/9 must-haves verified
overrides_applied: 0
---

# Phase 9: 4-Point DLT Homography & Kinematic Shot Classifier Verification Report

**Phase Goal:** Coaches and players can calibrate any camera angle to official BWF singles court meters via 4 tapped corners and classify incoming shots from shuttle flight kinematics with a `< 0.5 MB` offline ONNX model.
**Verified:** 2026-11-17T05:43:30Z
**Status:** passed
**Re-verification:** No — initial verification

## Goal Achievement

### Observable Truths

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| 1 | User can tap 4 singles court corners on a calibration frame and solve a 3x3 DLT homography matrix in pure TypeScript (0 KB OpenCV.js) mapping pixels to `[0, 5.18m] x [0, 13.40m]` | ✓ VERIFIED | [`homography.ts`](file:///Users/baizid_alhamid/Downloads/GSE%20Project/frontend/src/perception/homography.ts) implements 8x8 Gaussian elimination with partial pivoting (`solveHomographyDLT`, `pixelToCourtMeters`, `BWF_SINGLES_CORNERS_M`); [`homography.test.ts`](file:///Users/baizid_alhamid/Downloads/GSE%20Project/frontend/src/perception/homography.test.ts) passes 4/4 tests. |
| 2 | Degenerate, collinear, self-intersecting, or high-reprojection-error (`> 0.15 m`) 4-point taps are rejected with an inline error hint before saving | ✓ VERIFIED | `validateCalibrationQuad` rejects `< 4` points, non-finite coords, triangle area `< 100` sq px, and bowtie winding; `solveHomographyDLT` guards pivot `< 1e-10` and `maxReprojectionErrorM > 0.15`; [`CourtCalibrationModal.tsx`](file:///Users/baizid_alhamid/Downloads/GSE%20Project/frontend/src/components/CourtCalibrationModal.tsx) renders inline error alert. |
| 3 | Valid calibrated homography `H` persists in `localStorage` (`shuttlecoach_court_homography_v2`) with strict JSON validation and 1-tap `Reset Calibration` | ✓ VERIFIED | `loadStoredHomography` validates 9 finite matrix numbers and 4 finite `{x, y}` corners in `try/catch`; `CourtCalibrationModal.test.tsx` passes 3/3 tests covering save and reset. |
| 4 | User can open `Live Camera & Calibration (v2)` from `SettingsDrawer` and use a live SVG mini-guide for clockwise corner taps | ✓ VERIFIED | [`SettingsDrawer.tsx`](file:///Users/baizid_alhamid/Downloads/GSE%20Project/frontend/src/components/SettingsDrawer.tsx) renders status badge and `Calibrate Court (4-Point)` button wired to lazy-loaded `CourtCalibrationModal` in [`App.tsx`](file:///Users/baizid_alhamid/Downloads/GSE%20Project/frontend/src/App.tsx). |
| 5 | Kinematic LightGBM classifier trains on `data/processed/train.parquet` using 8 domain-invariant features and achieves `>= 65%` Top-3 accuracy on `test.parquet` | ✓ VERIFIED | [`kinematic.py`](file:///Users/baizid_alhamid/Downloads/GSE%20Project/src/models/kinematic.py) defines `KINEMATIC_FEATURE_COLS` (8 features) and `test_kinematic_top3_accuracy_on_test_parquet` passes (`>= 0.65`). |
| 6 | Exported `models/onnx/kinematic_classifier.onnx` is `<= 512 KB` (`<= 524,288` bytes) with `zipmap=False` outputting `probabilities` `tensor(float)` `[null, 10]` | ✓ VERIFIED | `models/onnx/kinematic_classifier.onnx` is **437,221 bytes** (`<= 524,288` bytes); [`onnx_export.py`](file:///Users/baizid_alhamid/Downloads/GSE%20Project/src/export/onnx_export.py) exports with `zipmap=False`, `FloatTensorType([None, 8])`, opset 15. |
| 7 | Python LightGBM vs ONNX Runtime predictions match within `±1e-4` absolute tolerance across test samples | ✓ VERIFIED | `test_kinematic_python_vs_onnx_parity` in [`test_kinematic_classifier.py`](file:///Users/baizid_alhamid/Downloads/GSE%20Project/tests/test_kinematic_classifier.py) passes across 256 `test.parquet` samples (`atol=1e-4`). |
| 8 | `models/onnx/manifest.json` registers `kinematic_classifier` with accurate SHA-256, byte size, schemas, and total bundle `<= 10.0 MB` (`<= 4.4 MB` combined) | ✓ VERIFIED | [`manifest.json`](file:///Users/baizid_alhamid/Downloads/GSE%20Project/models/onnx/manifest.json) records `total_onnx_bytes: 4443807` (`4.2379 MB`) and matching SHA-256/size; `test_kinematic_manifest_and_nan_sanitization` and `tests/test_onnx_export.py` pass. |
| 9 | `kinematic_classifier.onnx` is synced, precached in `dist/sw.js`, wired into existing `onnxWorker.ts` (`KINEMATIC_CLASSIFY`), and main-shell gzipped JS is `<= 204,800` bytes | ✓ VERIFIED | `sync-assets.mjs` syncs `kinematic_classifier.onnx` (427.0 KB); `frontend/dist/sw.js` precaches `models/kinematic_classifier.onnx`; [`onnxWorker.ts`](file:///Users/baizid_alhamid/Downloads/GSE%20Project/frontend/src/engine/onnxWorker.ts) handles `KINEMATIC_CLASSIFY`; `dist/assets/index-CCvcv3TA.js` gzipped is **90,028 bytes** (`vite` reported `90.25 kB`) `<= 204,800` bytes. |

**Score:** 9/9 truths verified

### Required Artifacts

| Artifact | Expected | Status | Details |
|----------|----------|--------|---------|
| `src/models/kinematic.py` | 8-feature `KinematicShotClassifier` | ✓ VERIFIED | 225 lines, `KINEMATIC_FEATURE_COLS` + `prepare_features` with `NaN`/`Inf` sanitization |
| `src/export/onnx_export.py` | `_export_kinematic_classifier` & manifest | ✓ VERIFIED | Exports with `zipmap=False`, opset 15, 512 KB size gate |
| `models/onnx/kinematic_classifier.onnx` | `<= 512 KB` ONNX multiclass model | ✓ VERIFIED | 437,221 bytes (`<= 524,288` bytes) |
| `models/onnx/manifest.json` | Registered `kinematic_classifier` entry | ✓ VERIFIED | `total_onnx_bytes: 4443807` (`4.2379 MB`), valid SHA-256 |
| `tests/test_kinematic_classifier.py` | Size, Top-3, parity, manifest tests | ✓ VERIFIED | 4/4 tests pass |
| `frontend/src/perception/homography.ts` | Pure TS 8x8 DLT + `localStorage` | ✓ VERIFIED | 401 lines, zero `opencv.js` dependency |
| `frontend/src/perception/homography.test.ts` | Unit tests for DLT & validation | ✓ VERIFIED | 4/4 tests pass |
| `frontend/src/components/CourtCalibrationModal.tsx` | 4-point modal + SVG mini-guide | ✓ VERIFIED | 392 lines, React JSX only |
| `frontend/src/components/CourtCalibrationModal.test.tsx` | Modal tap, validation, save/reset tests | ✓ VERIFIED | 3/3 tests pass |
| `frontend/src/perception/kinematicClassifier.ts` | 8-feature builder matching Python | ✓ VERIFIED | 89 lines, `Float32Array(8)` finite sanitization |
| `frontend/src/engine/onnxWorker.ts` | `KINEMATIC_CLASSIFY` in single worker | ✓ VERIFIED | Preloads `kinematic_classifier.onnx`, handles `KINEMATIC_CLASSIFY` |
| `frontend/scripts/sync-assets.mjs` | Syncs `kinematic_classifier.onnx` | ✓ VERIFIED | Syncs all 4 ONNX models to `frontend/public/models/` |

### Key Link Verification

| From | To | Via | Status | Details |
|------|----|-----|--------|---------|
| `src/models/kinematic.py` | `data/processed/train.parquet` | `prepare_features` | ✓ WIRED | Verified in `kinematic.py` and `test_kinematic_classifier.py` |
| `src/export/onnx_export.py` | `models/onnx/kinematic_classifier.onnx` | `convert_lightgbm(..., zipmap=False)` | ✓ WIRED | Verified in `onnx_export.py` lines 106-138 |
| `tests/test_kinematic_classifier.py` | `models/onnx/kinematic_classifier.onnx` | `ort.InferenceSession` | ✓ WIRED | Verified in `test_kinematic_classifier.py` lines 57-66 |
| `frontend/src/components/SettingsDrawer.tsx` | `frontend/src/components/CourtCalibrationModal.tsx` | `onOpenCalibration` + lazy `CourtCalibrationModal` in `App.tsx` | ✓ WIRED | Verified in `SettingsDrawer.tsx` lines 403-430 and `App.tsx` lines 15-19, 135-156 |
| `frontend/src/components/CourtCalibrationModal.tsx` | `frontend/src/perception/homography.ts` | `solveHomographyDLT`, `validateCalibrationQuad`, `saveHomography`, `resetHomography` | ✓ WIRED | Verified in `CourtCalibrationModal.tsx` lines 3-11, 81-86 |
| `frontend/src/engine/onnxWorker.ts` | `/models/kinematic_classifier.onnx` | `ort.InferenceSession.create` + `KINEMATIC_CLASSIFY` | ✓ WIRED | Verified in `onnxWorker.ts` lines 51, 147-208 |

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
|----------|---------|--------|--------|
| Python ML, ONNX & API suite | `.venv/bin/pytest tests/test_kinematic_classifier.py tests/test_onnx_export.py tests/test_api.py -q` | `33 passed, 1 warning in 7.47s` | ✓ PASS |
| Frontend typecheck, tests & build | `cd frontend && npx tsc --noEmit && npx vitest run && npm run build` | `tsc` exit 0; `14` test files / `62` tests passed; `vite build` + `PWA v2.0.0` succeeded | ✓ PASS |
| ONNX size, SW precache & gzipped shell | `python3` size/precache check | `437221 <= 524288`; `models/kinematic_classifier.onnx` in `dist/sw.js`; `index-CCvcv3TA.js` gzip9 = `90028 <= 204800` | ✓ PASS |

### Requirements Coverage

| Requirement | Source Plan | Description | Status | Evidence |
|-------------|-------------|-------------|--------|----------|
| `CAM-01` | `09-02-PLAN.md` | 4-point manual court calibration UI and pure TS 8x8 DLT homography solver projecting pixels to `[0, 5.18m] x [0, 13.40m]` with zero OpenCV.js overhead | ✓ SATISFIED | `homography.ts`, `CourtCalibrationModal.tsx`, `SettingsDrawer.tsx`, `homography.test.ts` (4/4), `CourtCalibrationModal.test.tsx` (3/3) |
| `CAM-04` | `09-01-PLAN.md`, `09-02-PLAN.md` | Lightweight `< 0.5 MB` kinematic incoming-shot classifier (ONNX) predicting 10 core BWF strokes from trajectory physics + wrist height | ✓ SATISFIED | `kinematic_classifier.onnx` (437,221 bytes), `test_kinematic_classifier.py` (4/4), `kinematicClassifier.ts`, `onnxWorker.ts` |

### Anti-Patterns Found

None. Zero `TBD`, `FIXME`, `XXX`, `TODO`, `HACK`, or `PLACEHOLDER` markers found across all Phase 9 files.

### Human Verification Required

None — all Phase 9 requirements (`CAM-01`, `CAM-04`) and ROADMAP success criteria were verified programmatically.

---

_Verified: 2026-11-17T05:43:30Z_
_Verifier: the agent (gsd-verifier)_
