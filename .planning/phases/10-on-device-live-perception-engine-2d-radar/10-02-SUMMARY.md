---
phase: 10-on-device-live-perception-engine-2d-radar
plan: 02
subsystem: perception-ui
tags: [react, mediapipe, kalman-filter, onnx, pwa, lazy-loading, vitest]
requires:
  - phase: 10-01
    provides: "detectShuttleCandidate, ShuttleKalmanTracker, HitInflectionDetector, PoseTracker"
provides:
  - "useLivePerception hook with event-driven hit classification (~1-2 Hz) and Synthetic Rally Demo"
  - "Lazy-loaded LiveCameraModal with Live Match / Drill Mode toggle and getUserMedia fallback"
  - "SettingsDrawer Launch Live Camera (v2) trigger and App.tsx live 2D radar wiring"
affects: [phase-10-verification, pwa-main-shell]
tech-stack:
  added: []
  patterns:
    - "React.lazy dynamic import of LiveCameraModal keeping main-shell gzipped bundle at 90,481 B (<= 204,800 B)"
    - "Event-driven classifyKinematic invocation gated by HitInflectionDetector 400ms refractory cooldown"
    - "Deterministic MediaStream track, rAF, interval, and PoseTracker cleanup on stop() and unmount"
key-files:
  created:
    - frontend/src/hooks/useLivePerception.ts
    - frontend/src/hooks/useLivePerception.test.ts
    - frontend/src/components/LiveCameraModal.tsx
    - frontend/src/components/LiveCameraModal.test.tsx
  modified:
    - frontend/src/components/SettingsDrawer.tsx
    - frontend/src/App.tsx
key-decisions:
  - "Used a 3-shot synthetic rally sequence with tuned Kalman processNoise (4000) and measurementNoise (4) in startDemo() so vy sign-reversals reliably trigger HitInflectionDetector at ~120ms ticks without a physical camera"
  - "Kept PoseTracker initialization non-fatal inside startCamera() so shuttle differencing and demo fallback remain usable even if local WASM/model assets are absent"
patterns-established:
  - "Live perception callbacks map directly into useTacticalBoard setters (setPlayerPosition, setShuttlePosition, setOpponentPosition, selectStroke)"
requirements-completed: [CAM-02, CAM-03]
completed: 2026-11-17
---

# Phase 10 Plan 02: Live Perception Hook & Lazy 2D Radar Modal Summary

**Built `useLivePerception` and lazy-loaded `LiveCameraModal` (`CAM-02`, `CAM-03`) wired to `SettingsDrawer` and `App.tsx` for real-time 2D court radar updates and zero-hardware Synthetic Rally Demo while keeping the main-shell gzipped JS bundle at 90,481 bytes.**

## Performance

- **Tasks:** 2/2 completed
- **Files created:** 4 (`useLivePerception.ts`, `useLivePerception.test.ts`, `LiveCameraModal.tsx`, `LiveCameraModal.test.tsx`)
- **Files modified:** 2 (`SettingsDrawer.tsx`, `App.tsx`)
- **Verification:**
  - `cd frontend && npx tsc --noEmit` — passed (0 errors)
  - `cd frontend && npx vitest run` — 18 test files passed, 82 tests passed (4 in `useLivePerception.test.ts`, 3 in `LiveCameraModal.test.tsx`)
  - `cd frontend && npm run build` — succeeded; `dist/assets/index-CaCQPPkA.js` = `90,481` bytes gzipped (`<= 204,800` B limit), `LiveCameraModal-Cawp2o92.js` = `8.22` kB gzipped, `vision_bundle-BcjcqejJ.js` = `46.16` kB gzipped.

## Accomplishments

1. **Live Perception Hook (`frontend/src/hooks/useLivePerception.ts`)**
   - Manages `mode` (`'live' | 'drill'`), `cameraStatus` (`'idle' | 'requesting' | 'active' | 'denied' | 'unavailable' | 'demo'`), `playerPos`, `opponentPos`, `lastDetectedStroke`, `hitCount`, `fps`, and `drillFeedStroke`.
   - Handles missing `navigator.mediaDevices` and rejected `getUserMedia` (`NotAllowedError`, `NotFoundError`) gracefully without uncaught rejections (`T-10-04`).
   - Runs 3-frame luma differencing (`320x180` offscreen canvas) + `ShuttleKalmanTracker` + `HitInflectionDetector` (400ms refractory cooldown per `T-10-05`), triggering `buildKinematicFeatures` + `onnxPredictor.classifyKinematic` at ~1–2 Hz and emitting `LiveRadarUpdate` events.
   - Provides `startDemo()` for deterministic 3-shot Synthetic Rally Demo playback through `ShuttleKalmanTracker` + `HitInflectionDetector` + `classifyKinematic`.
   - Cleans up `requestAnimationFrame`, `setInterval`, `MediaStream` tracks, and `PoseTracker.close()` deterministically on `stop()` and unmount.

2. **Lazy-Loaded Live Camera Modal & App Wiring (`LiveCameraModal.tsx`, `SettingsDrawer.tsx`, `App.tsx`)**
   - `LiveCameraModal` renders an accessible dialog (`role="dialog"`, `aria-modal="true"`) with `live-radar-status-pill`, `Live Match (2 Players)` vs `Drill Mode (1 Player)` toggle, Drill Mode manual feed stroke selector (`STROKE_OPTIONS`), uncalibrated court notice, video preview, graceful fallback banner, and `Run Synthetic Rally Demo` button using React JSX only (`T-10-06`).
   - `SettingsDrawer` adds `onOpenLiveCamera` and the `Launch Live Camera (v2)` button inside the `Live Camera & Calibration (v2)` card.
   - `App.tsx` lazy-loads `LiveCameraModal` via `React.lazy` + `Suspense` (`T-10-07`) and wires `onRadarUpdate` to `board.setPlayerPosition`, `board.setShuttlePosition`, `board.setOpponentPosition`, and `board.selectStroke`.

## Task Commits

1. **Task 1:** `64712cc` — `feat(10-02): implement useLivePerception hook and Synthetic Rally Demo`
2. **Task 2:** `3c4c7e2` — `feat(10-02): build lazy LiveCameraModal and wire 2D radar updates`

## Deviations from Plan

None — plan executed as specified.

## Self-Check: PASSED

- Created files verified on disk (`useLivePerception.ts`, `useLivePerception.test.ts`, `LiveCameraModal.tsx`, `LiveCameraModal.test.tsx`).
- Task commits verified in git log (`64712cc`, `3c4c7e2`).
