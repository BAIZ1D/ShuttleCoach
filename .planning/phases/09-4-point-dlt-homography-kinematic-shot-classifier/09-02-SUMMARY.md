---
phase: 09-4-point-dlt-homography-kinematic-shot-classifier
plan: 02
subsystem: perception-ui
tags: [homography, dlt, calibration, onnx, web-worker, pwa, typescript]
requires:
  - 09-01
provides:
  - Pure TypeScript 8x8 DLT homography solver and localStorage persistence
  - CourtCalibrationModal with 4-point clockwise SVG guide and inline validation
  - Browser KINEMATIC_CLASSIFY inference in existing onnxWorker.ts
affects:
  - frontend/src/App.tsx
  - frontend/src/components/SettingsDrawer.tsx
  - frontend/src/engine/onnxPredictor.ts
  - frontend/src/engine/onnxWorker.ts
tech-stack:
  added: []
  patterns:
    - Pure TS 8x8 Gaussian elimination with partial pivoting (0 KB OpenCV.js)
    - Lazy-loaded CourtCalibrationModal via React.lazy + Suspense
    - Single Wasm Web Worker multiplexed for PREDICT and KINEMATIC_CLASSIFY
key-files:
  created:
    - frontend/src/perception/homography.ts
    - frontend/src/perception/homography.test.ts
    - frontend/src/perception/kinematicClassifier.ts
    - frontend/src/components/CourtCalibrationModal.tsx
    - frontend/src/components/CourtCalibrationModal.test.tsx
  modified:
    - frontend/scripts/sync-assets.mjs
    - frontend/src/engine/onnxPredictor.ts
    - frontend/src/engine/onnxPredictor.test.ts
    - frontend/src/engine/onnxWorker.ts
    - frontend/src/components/SettingsDrawer.tsx
    - frontend/src/App.tsx
decisions:
  - Lazy-load CourtCalibrationModal from App.tsx to keep main-shell gzipped JS at 90,270 bytes (well under 204,800 bytes)
  - Preload kinematic_classifier.onnx alongside the 3 existing ONNX sessions in onnxWorker.ts Promise.all
metrics:
  duration: ~6m
  completed: 2026-11-17
---

# Phase 9 Plan 02: 4-Point DLT Homography & Kinematic Worker Summary

**Pure TypeScript 8x8 DLT 4-point homography solver, CourtCalibrationModal wired into SettingsDrawer, and KINEMATIC_CLASSIFY ONNX inference inside the existing single Wasm Web Worker.**

## Performance

- **Tasks:** 2/2 completed
- **Tests:** 14 files, 62 tests passed (`npx vitest run`)
- **Typecheck:** `npx tsc --noEmit` exited 0
- **Bundle Size:** Main-shell `dist/assets/index-*.js` gzipped = `90,270` bytes (`<= 204,800` bytes)
- **PWA Precache:** `kinematic_classifier.onnx` (427.0 KB) synced to `frontend/public/models/` and precached in `frontend/dist/sw.js`

## Accomplishments

1. **Pure TypeScript 8×8 DLT Homography (`frontend/src/perception/homography.ts`)**:
   - Implemented `validateCalibrationQuad` (rejecting `< 4` points, non-finite coordinates, triangle areas `< 100` sq px, and self-intersecting/bowtie quads).
   - Implemented `solveHomographyDLT` using 8×8 Gaussian elimination with partial pivoting (`|pivot| < 1e-10` guard, `h33 = 1`, reprojection error `<= 0.15 m` guard) and `pixelToCourtMeters` (`|w| < 1e-9` guard).
   - Implemented strict `localStorage` persistence (`shuttlecoach_court_homography_v2`) via `loadStoredHomography`, `saveHomography`, and `resetHomography`.
2. **4-Point Calibration Modal & Settings Wiring (`CourtCalibrationModal.tsx`, `SettingsDrawer.tsx`, `App.tsx`)**:
   - Built `CourtCalibrationModal` with a 640×360 clickable calibration frame, live SVG mini-guide prompting the 4 clockwise corners (`1. Far-Left`, `2. Far-Right`, `3. Near-Right`, `4. Near-Left`), inline error alerts, Undo/Clear/Reset Calibration, and Save Calibration.
   - Added `Live Camera & Calibration (v2)` section to `SettingsDrawer` with status badge (`Calibrated` / `Not Calibrated`) and `Calibrate Court (4-Point)` button.
   - Lazy-loaded `CourtCalibrationModal` in `App.tsx`.
3. **Browser Kinematic Inference (`kinematicClassifier.ts`, `onnxPredictor.ts`, `onnxWorker.ts`, `sync-assets.mjs`)**:
   - Synced `kinematic_classifier.onnx` via `sync-assets.mjs`.
   - Implemented `buildKinematicFeatures` producing the 8 `float32` domain-invariant features matching `src/models/kinematic.py`.
   - Added `KINEMATIC_CLASSIFY` / `KINEMATIC_RESULT` message handling in `onnxWorker.ts` and `classifyKinematic()` on `OnnxTacticalPredictor` with `features.length === 8` and finite-float sanitization.

## Task Commits

- `9f33ec7`: `feat(09-02): implement pure TS 8x8 DLT homography solver`
- `23fb8fe`: `feat(09-02): add CourtCalibrationModal and KINEMATIC_CLASSIFY worker inference`

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] Narrowed `WorkerInboundMessage` union in `onnxPredictor.test.ts`**
- **Found during:** Task 2 verification (`npx tsc --noEmit`)
- **Issue:** Converting `WorkerInboundMessage` into a discriminated union (`PREDICT` | `KINEMATIC_CLASSIFY`) caused TS2339 on `worker.posted[0].query` in `onnxPredictor.test.ts`.
- **Fix:** Narrowed `firstMsg.type === 'PREDICT'` and `secondMsg.type === 'PREDICT'` in `frontend/src/engine/onnxPredictor.test.ts`.
- **Files modified:** `frontend/src/engine/onnxPredictor.test.ts`
- **Commit:** `23fb8fe`

## Self-Check: PASSED

- `frontend/src/perception/homography.ts` — FOUND
- `frontend/src/perception/homography.test.ts` — FOUND
- `frontend/src/perception/kinematicClassifier.ts` — FOUND
- `frontend/src/components/CourtCalibrationModal.tsx` — FOUND
- `frontend/src/components/CourtCalibrationModal.test.tsx` — FOUND
- `frontend/public/models/kinematic_classifier.onnx` — FOUND
- `frontend/dist/sw.js` precaches `models/kinematic_classifier.onnx` — VERIFIED
- Commits `9f33ec7` and `23fb8fe` — FOUND
