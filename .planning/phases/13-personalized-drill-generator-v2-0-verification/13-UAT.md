# Phase 13: v2.0 System Verification & Consolidated UAT Report

**Date:** 2026-11-17
**Phase:** `13-personalized-drill-generator-v2-0-verification`
**Plan:** `13-02`
**Requirements:** `EVAL2-01`

---

## 1. Automated End-to-End Verification Results

### 1.1 Python Backend & ML Suite (`.venv/bin/pytest -q`)

Executed from repository root across the full Python test suite (`tests/`):

```text
92 passed, 1 warning in 12.78s
```

- **Status:** PASSED (0 failures, 0 skipped)
- **Observed Warning:** `StarletteDeprecationWarning` from `fastapi/testclient.py` (`httpx` / `httpx2` deprecation notice).

### 1.2 Frontend TypeScript, Vitest & Production PWA Build

Executed in `frontend/`:

1. **TypeScript Check (`npx tsc --noEmit`):** Exited `0` (0 type errors).
2. **Vitest Unit & Component Suite (`npx vitest run`):**

```text
Test Files  24 passed (24)
     Tests  105 passed (105)
  Duration  39.49s (transform 4.65s, setup 36.77s, collect 45.12s, tests 7.40s, environment 125.55s, prepare 11.23s)
```

| Test File | Tests | Duration |
|-----------|-------|----------|
| `src/components/CourtCanvas.test.tsx` | 4 | 436ms |
| `src/components/RadialStrokeWheel.test.tsx` | 5 | 614ms |
| `src/components/CourtCalibrationModal.test.tsx` | 3 | 892ms |
| `src/components/VideoAnalysisModal.test.tsx` | 3 | 1160ms |
| `src/components/DrillPlanModal.test.tsx` | 3 | 1152ms |
| `src/components/SettingsDrawer.test.tsx` | 5 | 1332ms |
| `src/components/LiveCameraModal.test.tsx` | 4 | 642ms |
| `src/api/tier2Client.test.ts` | 7 | 158ms |
| `src/components/CourtOverlay.test.tsx` | 3 | 158ms |
| `src/components/TopCornerControls.test.tsx` | 1 | 149ms |
| `src/hooks/useLivePerception.test.ts` | 4 | 95ms |
| `src/components/CoachingPeekBar.test.tsx` | 4 | 275ms |
| `src/hooks/useCourtPointers.test.ts` | 5 | 71ms |
| `src/components/AudioCueBanner.test.tsx` | 2 | 84ms |
| `src/audio/voiceCoach.test.ts` | 5 | 39ms |
| `src/perception/poseTracker.test.ts` | 6 | 19ms |
| `src/engine/onnxPredictor.test.ts` | 4 | 17ms |
| `src/perception/homography.test.ts` | 4 | 21ms |
| `src/perception/shuttleTracker.test.ts` | 7 | 14ms |
| `src/engine/mockPredictor.test.ts` | 5 | 17ms |
| `src/engine/onnxFeatures.test.ts` | 9 | 17ms |
| `src/utils/courtGeometry.test.ts` | 7 | 9ms |
| `src/drills/weaknessProfiler.test.ts` | 3 | 15ms |
| `src/drills/drillGenerator.test.ts` | 2 | 12ms |

3. **Production PWA Build (`npm run build`):**
   - `prebuild` (`scripts/sync-assets.mjs`) synced:
     - `public/models/stroke_classifier.onnx` (`2709.3 KB`)
     - `public/models/landing_mlp.onnx` (`298.0 KB`)
     - `public/models/win_predictor.onnx` (`905.4 KB`)
     - `public/models/kinematic_classifier.onnx` (`427.0 KB`)
     - `public/models/manifest.json` (`3.5 KB`)
     - `public/ort/ort-wasm-simd-threaded.wasm` (`14500.8 KB`)
     - `public/ort/ort-wasm-simd-threaded.mjs` (`24.2 KB`)
   - `vite build` (`vite v6.4.6`) built `1,661` modules in `8.46s`.
   - `PWA v2.0.0` (`mode: generateSW`) generated `dist/sw.js` and `dist/workbox-9c191d2f.js` precaching `30 entries (19820.44 KiB)`.

---

## 2. Main-Shell Gzipped Bundle Budget Verification (`<= 204,800` bytes)

Measured directly via `wc -c` and `gzip -c <file> | wc -c` on `frontend/dist/`:

| Asset | Raw Bytes | Gzipped Bytes | Scope |
|-------|-----------|---------------|-------|
| `frontend/dist/assets/index-DpmuP3fC.js` | 311,582 | 94,597 | Main-shell JS |
| `frontend/dist/assets/workbox-window.prod.es5-BBnX5xw4.js` | 5,748 | 2,396 | Main-shell SW registration |
| `frontend/dist/assets/index-C3WroANM.css` | 25,107 | 5,390 | Main-shell CSS |
| `frontend/dist/index.html` | 769 | 445 | Document shell |
| **Main-Shell Total (JS + CSS)** | **342,437** | **102,383** | **49.99% of 204,800 B budget** |
| **Main-Shell Total (incl. `index.html`)** | **343,206** | **102,828** | **50.21% of 204,800 B budget** |

- **Budget Result:** **PASSED** (`102,383` bytes JS+CSS / `102,828` bytes incl. HTML `<= 204,800` bytes / 200 KiB).
- **Lazy-Loaded / Off-Thread Assets (Excluded from Main-Shell):**
  - `frontend/dist/assets/vision_bundle-BcjcqejJ.js`: `155.53 kB` raw | `46.16 kB` gzip (`@mediapipe/tasks-vision` lazy chunk)
  - `frontend/dist/assets/LiveCameraModal-Con84fms.js`: `24.61 kB` raw | `8.41 kB` gzip (lazy modal chunk)
  - `frontend/dist/assets/VideoAnalysisModal-BQhLbqj-.js`: `10.15 kB` raw | `3.68 kB` gzip (lazy modal chunk)
  - `frontend/dist/assets/CourtCalibrationModal-BWWQhenm.js`: `7.62 kB` raw | `2.81 kB` gzip (lazy modal chunk)
  - `frontend/dist/assets/onnxWorker-BzjPdGoM.js`: `432.19 kB` raw (off-main-thread Web Worker)
  - `frontend/dist/assets/ort-wasm-simd-threaded.jsep-Dt5UNR3U.wasm`: `29,520.97 kB` raw | `6,967.76 kB` gzip (Workbox precached Wasm runtime)

---

## 3. v2.0 Requirement Traceability (`EVAL2-01`)

| Requirement | Description | Status | Verification Evidence |
|-------------|-------------|--------|----------------------|
| `CAM-01` | 4-point DLT court calibration & homography | Verified | `frontend/src/perception/homography.ts`, `homography.test.ts` (4 passed), `CourtCalibrationModal.test.tsx` (3 passed) |
| `CAM-02` | Lazy-loaded MediaPipe `PoseLandmarker` Lite (`numPoses: 2` Live / `1` Drill) | Verified | `frontend/src/perception/poseTracker.ts`, `poseTracker.test.ts` (6 passed), separate `vision_bundle` lazy chunk |
| `CAM-03` | Temporal-differencing + Kalman shuttle tracker | Verified | `frontend/src/perception/shuttleTracker.ts`, `shuttleTracker.test.ts` (7 passed) |
| `CAM-04` | Lightweight `< 0.5 MB` kinematic incoming-shot classifier ONNX model & live radar | Verified | `kinematic_classifier.onnx` (`427.0 KB`), `useLivePerception.test.ts` (4 passed), `LiveCameraModal.test.tsx` (4 passed) |
| `AUDIO-01` | Multilingual Web Speech API (`EN`, `ID`, `MS`, `TH`) voice coaching | Verified | `frontend/src/audio/voiceCoach.ts`, `voiceCoach.test.ts` (5 passed) |
| `AUDIO-02` | iOS gesture unlock, queue-flushing `cancel()`, 1.8s rate-limiting | Verified | `frontend/src/audio/voiceCoach.ts`, `voiceCoach.test.ts` (5 passed) |
| `AUDIO-03` | Automatic visual/haptic fallback when speech synthesis is unavailable | Verified | `frontend/src/components/AudioCueBanner.tsx`, `AudioCueBanner.test.tsx` (2 passed) |
| `CV-01` | Disk-chunked FastAPI video upload (`<= 50 MB` MP4/MOV) | Verified | `src/api/video_pipeline.py`, `tests/test_api.py`, `VideoAnalysisModal.test.tsx` (3 passed) |
| `CV-02` | Bounded-memory `cv2.VideoCapture` streaming worker | Verified | `src/api/video_pipeline.py`, Python `pytest` suite (`92 passed`) |
| `CV-03` | Interactive timeline playback & 1-tap court hydration on 2D board | Verified | `frontend/src/components/VideoAnalysisModal.tsx`, `VideoAnalysisModal.test.tsx` (3 passed) |
| `DRILL-01` | Offline `localStorage` 10-stroke × 9-zone weakness profiler | Verified | `frontend/src/drills/weaknessProfiler.ts`, `weaknessProfiler.test.ts` (3 passed) |
| `DRILL-02` | Progressive 2–4 week drill plans with 1-tap `"Start in Drill Mode"` + `AUDIO-01` cues | Verified | `frontend/src/drills/drillGenerator.ts`, `drillGenerator.test.ts` (2 passed), `DrillPlanModal.test.tsx` (3 passed) |
| `EVAL2-01` | Full Python/Frontend test suites, `<= 204,800` B main-shell check, `README.md` & `13-UAT.md` | Verified | `92` pytest passed, `105` vitest passed, `tsc` 0 errors, `102,383` B (`102,828` B incl. HTML) `<= 204,800` B |
