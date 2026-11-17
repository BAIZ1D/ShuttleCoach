# Phase 9: 4-Point DLT Homography & Kinematic Shot Classifier - Context

**Gathered:** 2026-11-17
**Status:** Ready for planning

<domain>
## Phase Boundary

Deliver the foundational geometry and kinematic classification layer for v2.0 perception:
1. Pure TypeScript 8×8 DLT 4-point homography solver (`frontend/src/perception/homography.ts`) + `CourtCalibrationModal.tsx` mapping 4 clockwise tapped singles corners to `[0, 5.18m] × [0, 13.40m]` with `localStorage` persistence.
2. Compact `< 0.5 MB` LightGBM kinematic incoming-shot classifier (`models/onnx/kinematic_classifier.onnx`) trained on 8 domain-invariant trajectory/wrist features derived from `data/processed/*.parquet`, with Python-vs-ONNX `±1e-4` parity and `>= 65%` Top-3 accuracy, synced to `frontend/public/models/` and wired into `onnxWorker.ts`.

</domain>

<decisions>
## Implementation Decisions

### 4-Point Court Calibration & Pure TS DLT Homography
- **D-01 (`frontend/src/perception/homography.ts`):** Pure TypeScript 8×8 Gaussian elimination with partial pivoting (`< 1 KB`, 0 ms/frame, zero `opencv.js` bloat).
- **D-02 (Clockwise Singles Corners):** Official singles outer corners in clockwise order: `Far-Left (0, 13.4)`, `Far-Right (5.18, 13.4)`, `Near-Right (5.18, 0)`, `Near-Left (0, 0)`, with a live SVG mini-guide showing which corner to tap next.
- **D-03 (`localStorage` Persistence):** Persist calibrated matrix $H$ in `localStorage` (`shuttlecoach_court_homography_v2`) with a 1-tap `Reset Calibration` button.
- **D-04 (Non-Intrusive Entry Point):** Trigger `CourtCalibrationModal` from `SettingsDrawer` ("Live Camera & Calibration (v2)"), keeping the `90%+` court board untouched.

### Kinematic Incoming-Shot Classifier Training & `< 0.5 MB` ONNX Export
- **D-05 (Compact LightGBM Multiclass):** Train LightGBM (`max_depth=5`, `n_estimators=40`) and export to `models/onnx/kinematic_classifier.onnx` (`zipmap=False`) for `< 0.2 ms` inference and `<= 512 KB` size.
- **D-06 (8 Domain-Invariant Kinematic Features):** `launch_angle_rad`, `vertical_apex_norm`, `initial_speed_mps`, `flight_dx_m`, `flight_dy_m`, `opp_depth_y_m`, `is_overhead`, `is_near_net`.
- **D-07 (Asset Sync & Manifest):** Sync `kinematic_classifier.onnx` via `scripts/sync-assets.mjs` into `frontend/public/models/` and register in `models/onnx/manifest.json`.
- **D-08 (Python Parity & Accuracy Gates):** `tests/test_kinematic_classifier.py` enforces `<= 512 KB` size, `>= 65%` Top-3 accuracy on `test.parquet`, and `±1e-4` Python-vs-ONNX parity.

### Browser Kinematic Inference & Calibration UI Integration
- **D-09 (`KINEMATIC_CLASSIFY` in `onnxWorker.ts`):** Add `frontend/src/perception/kinematicClassifier.ts` + `KINEMATIC_CLASSIFY` message inside existing `onnxWorker.ts` to avoid a 2nd Web Worker.
- **D-10 (Quadrilateral / Collinearity Validation):** Reject collinear or self-intersecting 4-point taps with a clear inline hint before saving $H$.
- **D-11 (`<= 204,800` B Main-Shell Budget):** Keep main-shell gzipped size strictly `<= 204,800` bytes (`NFR-05`).

### the agent's Discretion
- Exact synthetic/derived kinematic feature computation from `data/processed/*.parquet` columns (`hit_x_m`, `hit_y_m`, `landing_x_m`, `landing_y_m`, `hit_height`, `opponent_y_m`, etc.) documented cleanly in `src/models/kinematic.py`.

</decisions>

<code_context>
## Existing Code Insights
- `data/processed/{train,val,test}.parquet`: Clean SEA stroke tensors from Phase 2.
- `src/export/` & `models/onnx/manifest.json`: Existing LightGBM -> `onnxmltools` (`zipmap=False`) export & parity pipeline.
- `frontend/src/engine/onnxWorker.ts`: Existing single-threaded Wasm worker ready for `KINEMATIC_CLASSIFY`.
- `frontend/scripts/sync-assets.mjs`: Existing asset sync script.
</code_context>

<specifics>
## Specific Ideas
- Zero `opencv.js` in browser; pure TS 8×8 DLT solver + `< 0.5 MB` LightGBM ONNX.
</specifics>

<deferred>
## Deferred Ideas
None — discussion stayed within Phase 9 scope.
</deferred>

---
*Phase: 09-4-Point DLT Homography & Kinematic Shot Classifier*
*Context gathered: 2026-11-17*
