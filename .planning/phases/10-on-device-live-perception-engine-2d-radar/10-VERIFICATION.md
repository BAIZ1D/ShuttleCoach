---
phase: 10-on-device-live-perception-engine-2d-radar
verified: 2026-11-17T15:09:30Z
status: passed
score: 9/9 must-haves verified
overrides_applied: 0
human_verification:
  - test: "Point smartphone camera at a live singles badminton court after 4-point calibration"
    expected: "PoseLandmarker Lite tracks both players (numPoses: 2 Live / 1 Drill) at mobile-usable FPS and HitInflectionDetector updates the 2D court radar on opponent hits without thermal/memory lockups"
    why_human: "Physical camera stream, real-world shuttle visibility, WebGL GPU delegate performance on mobile hardware, and self-hosted MediaPipe WASM/model assets (/mediapipe/wasm, /models/pose_landmarker_lite.task) cannot be exercised in headless jsdom."
---

# Phase 10: On-Device Live Perception Engine & 2D Radar Verification Report

**Phase Goal:** Players can point a smartphone camera at a singles court to track both players' ankles/wrists and shuttle hit inflections in real time on a live 2D court radar while keeping the initial PWA shell under `200 KB` gzipped.
**Verified:** 2026-11-17T15:09:30Z
**Status:** passed
**Re-verification:** No — initial verification

## Goal Achievement

### Observable Truths

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| 1 | 3-frame temporal differencing isolates moving shuttle candidates inside an optional court ROI while ignoring static background and single-frame flicker | ✓ VERIFIED | [`detectShuttleCandidate`](file:///Users/baizid_alhamid/Downloads/GSE%20Project/frontend/src/perception/shuttleTracker.ts#L44-L141) requires `\|curr - prev1\| > threshold` and `\|prev1 - prev2\| > threshold` with clamped ROI & `[minArea, maxArea]` bounds; 7 tests pass in `shuttleTracker.test.ts`. |
| 2 | 2D constant-velocity Kalman filter tracks shuttle `(u, v, vu, vv)` smoothly and coasts across brief occlusions before resetting | ✓ VERIFIED | [`ShuttleKalmanTracker`](file:///Users/baizid_alhamid/Downloads/GSE%20Project/frontend/src/perception/shuttleTracker.ts#L155-L395) maintains 4-state `[u, v, vu, vv]`, clamps `dtSec` to `[1e-3, 0.25]`, guards finite covariance, and coasts up to `maxCoastFrames` before resetting. |
| 3 | `HitInflectionDetector` fires strictly once per opponent hit (`vy` sign reversal or wrist proximity) with a `400ms` refractory cooldown | ✓ VERIFIED | [`HitInflectionDetector`](file:///Users/baizid_alhamid/Downloads/GSE%20Project/frontend/src/perception/shuttleTracker.ts#L406-L511) enforces `refractoryMs = 400` and triggers `'vy_reversal'` or `'wrist_proximity'`. |
| 4 | `@mediapipe/tasks-vision` is lazy-loaded only via dynamic `import()` inside `PoseTracker.init()` so initial main-shell bundle size is unaffected | ✓ VERIFIED | [`PoseTracker.init`](file:///Users/baizid_alhamid/Downloads/GSE%20Project/frontend/src/perception/poseTracker.ts#L156-L202) uses `await import('@mediapipe/tasks-vision')`; `rg` confirms zero static imports in `frontend/src/`; Vite emitted `vision_bundle-BcjcqejJ.js` (`46.16 kB` gzipped) as a separate lazy chunk. |
| 5 | `PoseTracker` extracts ankle midpoint `(27, 28)` projected via `pixelToCourtMeters` and overhead/underhand height from wrists `(15, 16)` vs shoulders `(11, 12)` for `numPoses` 2 (Live) and 1 (Drill) | ✓ VERIFIED | [`extractPlayerKinematics`](file:///Users/baizid_alhamid/Downloads/GSE%20Project/frontend/src/perception/poseTracker.ts#L69-L144) projects ankles `(27, 28)` via `pixelToCourtMeters` and compares wrists `(15, 16)` against mean shoulder `(11, 12)`; `init()` sets `numPoses = mode === 'live' ? 2 : 1` with `runningMode: 'VIDEO'` and GPU-to-CPU fallback; 6 tests pass in `poseTracker.test.ts`. |
| 6 | `useLivePerception` triggers `buildKinematicFeatures` + `onnxPredictor.classifyKinematic` strictly on discrete opponent hit-inflection events (`400ms` cooldown) and syncs player, opponent, and incoming stroke to `useTacticalBoard` | ✓ VERIFIED | [`useLivePerception`](file:///Users/baizid_alhamid/Downloads/GSE%20Project/frontend/src/hooks/useLivePerception.ts#L100-L566) gates `emitClassifiedHit` behind `HitInflectionDetector` (`refractoryMs: 400`) and invokes `onRadarUpdate` mapped to `board.setPlayerPosition`, `board.setShuttlePosition`, `board.setOpponentPosition`, and `board.selectStroke` in `App.tsx`. |
| 7 | Missing or denied `navigator.mediaDevices.getUserMedia` is handled gracefully without uncaught errors and offers a 1-tap Synthetic Rally Demo simulator | ✓ VERIFIED | [`startCamera`](file:///Users/baizid_alhamid/Downloads/GSE%20Project/frontend/src/hooks/useLivePerception.ts#L320-L370) catches `NotAllowedError`/unavailable hardware cleanly and [`startDemo`](file:///Users/baizid_alhamid/Downloads/GSE%20Project/frontend/src/hooks/useLivePerception.ts#L257-L318) runs a deterministic 3-shot rally through `ShuttleKalmanTracker` + `HitInflectionDetector`; 4 tests pass in `useLivePerception.test.ts`. |
| 8 | `LiveCameraModal` supports toggling between Live Match (`numPoses: 2` + shuttle tracking) and Drill Mode (`numPoses: 1` + manual feed stroke selector) with a camera preview and 2D radar status pill | ✓ VERIFIED | [`LiveCameraModal`](file:///Users/baizid_alhamid/Downloads/GSE%20Project/frontend/src/components/LiveCameraModal.tsx#L48-L319) renders `live-radar-status-pill`, `Live Match (2 Players)` / `Drill Mode (1 Player)` toggle, `Drill Feed Stroke` selector, `<video>` preview, fallback banner, and `Run Synthetic Rally Demo`; 3 tests pass in `LiveCameraModal.test.tsx`. |
| 9 | `LiveCameraModal` is lazy-loaded via `React.lazy` in `App.tsx` and launched from `SettingsDrawer`, keeping initial PWA main-shell gzipped bundle `<= 204,800` bytes | ✓ VERIFIED | [`App.tsx`](file:///Users/baizid_alhamid/Downloads/GSE%20Project/frontend/src/App.tsx#L21-L25) lazy-loads `LiveCameraModal`; [`SettingsDrawer.tsx`](file:///Users/baizid_alhamid/Downloads/GSE%20Project/frontend/src/components/SettingsDrawer.tsx#L434-L440) renders `Launch Live Camera (v2)`; `npm run build` produced `dist/assets/index-CaCQPPkA.js` at `90.48 kB` (`90,499` bytes gzipped, `<= 204,800` B) and `LiveCameraModal-Cawp2o92.js` at `8.22 kB` gzipped. |

**Score:** 9/9 truths verified

### Required Artifacts

| Artifact | Expected | Status | Details |
|----------|----------|--------|---------|
| `frontend/src/perception/shuttleTracker.ts` | 3-frame differencing, 2D Kalman tracker, 400ms hit-inflection detector | ✓ VERIFIED | 511 lines; exports `detectShuttleCandidate`, `ShuttleKalmanTracker`, `HitInflectionDetector`. |
| `frontend/src/perception/shuttleTracker.test.ts` | Unit tests for shuttle tracking & hit inflection | ✓ VERIFIED | 7/7 tests pass. |
| `frontend/src/perception/poseTracker.ts` | Lazy `@mediapipe/tasks-vision` `PoseTracker` & DLT projection | ✓ VERIFIED | 260 lines; exports `PoseTracker`, `extractPlayerKinematics`. |
| `frontend/src/perception/poseTracker.test.ts` | Unit tests with mocked `@mediapipe/tasks-vision` | ✓ VERIFIED | 6/6 tests pass. |
| `frontend/src/hooks/useLivePerception.ts` | Live perception loop, event-driven classification, Synthetic Rally Demo | ✓ VERIFIED | 566 lines; exports `useLivePerception`, `PerceptionMode`, `CameraStatus`, `LiveRadarUpdate`. |
| `frontend/src/hooks/useLivePerception.test.ts` | Unit tests for fallback, demo, and Drill Mode | ✓ VERIFIED | 4/4 tests pass. |
| `frontend/src/components/LiveCameraModal.tsx` | Lazy-loaded modal with Live/Drill toggle, preview, fallback, demo | ✓ VERIFIED | 319 lines; exports `LiveCameraModal`. |
| `frontend/src/components/LiveCameraModal.test.tsx` | Component tests for modal interactions | ✓ VERIFIED | 3/3 tests pass. |
| `frontend/src/components/SettingsDrawer.tsx` | `Launch Live Camera (v2)` trigger | ✓ VERIFIED | Wired via `onOpenLiveCamera`. |
| `frontend/src/App.tsx` | `React.lazy` `LiveCameraModal` wired to `useTacticalBoard` | ✓ VERIFIED | Renders `LiveCameraModal` in `Suspense` and updates `board` state. |

### Key Link Verification

| From | To | Via | Status | Details |
|------|----|-----|--------|---------|
| `poseTracker.ts` | `homography.ts` | `pixelToCourtMeters(H, ankleU, ankleV)` | ✓ WIRED | Called in `extractPlayerKinematics` with try/catch singularity guard. |
| `poseTracker.ts` | `@mediapipe/tasks-vision` | `await import('@mediapipe/tasks-vision')` | ✓ WIRED | Dynamic import only inside `PoseTracker.init()`. |
| `useLivePerception.ts` | `shuttleTracker.ts` | `detectShuttleCandidate`, `ShuttleKalmanTracker`, `HitInflectionDetector` | ✓ WIRED | Executed in both `startCamera` rAF loop and `startDemo` interval. |
| `useLivePerception.ts` | `onnxPredictor.ts` | `buildKinematicFeatures` + `classifyKinematic` | ✓ WIRED | Invoked inside `emitClassifiedHit` only when `HitInflectionDetector` fires. |
| `App.tsx` | `LiveCameraModal.tsx` | `React.lazy` + `onRadarUpdate` | ✓ WIRED | Updates `board.setPlayerPosition`, `setShuttlePosition`, `setOpponentPosition`, `selectStroke`. |

### Requirements Coverage

| Requirement | Source Plan | Description | Status | Evidence |
|-------------|-------------|-------------|--------|----------|
| `CAM-02` | `10-01`, `10-02` | Lazy-loaded on-device player ankle/wrist tracking via `@mediapipe/tasks-vision` `PoseLandmarker` Lite (`numPoses: 2` Live / `1` Drill), keeping initial `<= 200KB` PWA shell intact | ✓ SATISFIED | `PoseTracker` dynamically imports `@mediapipe/tasks-vision` (`vision_bundle` `46.16 kB` gz); `LiveCameraModal` lazy-chunked (`8.22 kB` gz); `index` main shell `90,499` B (`90.48 kB`) gz. |
| `CAM-03` | `10-01`, `10-02` | 3-frame temporal differencing + Kalman shuttle tracker with vertical velocity-inflection hit detection triggering `OnnxTacticalPredictor` strictly on discrete opponent hits (~1–2 Hz) | ✓ SATISFIED | `detectShuttleCandidate` + `ShuttleKalmanTracker` + `HitInflectionDetector` (`400ms` cooldown) drive `classifyKinematic` -> `onRadarUpdate` -> `useTacticalBoard`. |

### Verification Commands Executed

- `cd frontend && npx tsc --noEmit` — **PASSED** (0 errors)
- `cd frontend && npx vitest run` — **PASSED** (`18` test files, `82` tests passed)
- `cd frontend && npm run build` — **PASSED** (`dist/assets/index-CaCQPPkA.js` = `296.41 kB` raw / `90.48 kB` gzipped [`90,499` bytes via `gzip -c`], `<= 204,800` B limit; `LiveCameraModal-Cawp2o92.js` = `8.22 kB` gzipped; `vision_bundle-BcjcqejJ.js` = `46.16 kB` gzipped)

### Gaps Summary

No blocking gaps found. All automated checks (`tsc`, `vitest`, `vite build`, and gzipped bundle budget) passed after Phase 10 completion. On-device physical camera FPS and lighting robustness remain flagged for human device testing when self-hosted MediaPipe WASM/model assets are placed under `public/mediapipe/wasm` and `public/models/pose_landmarker_lite.task`.
