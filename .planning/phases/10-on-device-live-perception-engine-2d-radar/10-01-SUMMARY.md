---
phase: 10-on-device-live-perception-engine-2d-radar
plan: 01
subsystem: perception
tags: [mediapipe, pose-landmarker, kalman-filter, temporal-differencing, homography, vitest]
requires:
  - phase: 09-homography-court-calibration
    provides: "pixelToCourtMeters, HomographyMatrix"
provides:
  - "3-frame temporal differencing shuttle candidate detector (detectShuttleCandidate)"
  - "2D constant-velocity Kalman shuttle tracker (ShuttleKalmanTracker)"
  - "400ms refractory hit-inflection detector (HitInflectionDetector)"
  - "Lazy-loaded @mediapipe/tasks-vision PoseTracker with GPU->CPU fallback and DLT projection"
affects: [10-02-live-perception-hook-and-radar]
tech-stack:
  added: ["@mediapipe/tasks-vision@^1.2.3"]
  patterns:
    - "Dynamic import('@mediapipe/tasks-vision') inside PoseTracker.init() to preserve main-shell bundle budget"
    - "Finite-guarded 4-state Kalman filter with bounded dtSec [1e-3, 0.25] and maxCoastFrames reset"
    - "400ms refractory cooldown on vy sign-reversal and wrist-proximity hit inflection"
key-files:
  created:
    - frontend/src/perception/shuttleTracker.ts
    - frontend/src/perception/shuttleTracker.test.ts
    - frontend/src/perception/poseTracker.ts
    - frontend/src/perception/poseTracker.test.ts
  modified:
    - frontend/package.json
    - frontend/package-lock.json
key-decisions:
  - "Used decoupled discrete white-noise acceleration process covariance Q in ShuttleKalmanTracker with finite guards for numerical stability"
  - "Wrapped pixelToCourtMeters in try/catch inside extractPlayerKinematics to safely return null on horizon singularities"
patterns-established:
  - "All perception primitives validate dimensions, buffer lengths, and finite coordinates before computation"
requirements-completed: [CAM-02, CAM-03]
completed: 2026-11-17
---

# Phase 10 Plan 01: On-Device Shuttle & Pose Perception Primitives Summary

**Implemented 3-frame temporal differencing + 2D Kalman shuttle tracking with 400ms hit-inflection cooldown (`CAM-03`), and lazy-loaded `@mediapipe/tasks-vision` `PoseTracker` with DLT court projection (`CAM-02`).**

## Performance

- **Tasks:** 2/2 completed
- **Files created:** 4 (`shuttleTracker.ts`, `shuttleTracker.test.ts`, `poseTracker.ts`, `poseTracker.test.ts`)
- **Files modified:** 2 (`frontend/package.json`, `frontend/package-lock.json`)
- **Test verification:** `cd frontend && npx tsc --noEmit && npx vitest run` — 16 test files passed, 75 tests passed (7 in `shuttleTracker.test.ts`, 6 in `poseTracker.test.ts`).

## Accomplishments

1. **Shuttle Tracking & Hit-Inflection Primitives (`frontend/src/perception/shuttleTracker.ts`)**
   - `detectShuttleCandidate`: Computes 3-frame temporal differencing (`|curr - prev1| > threshold && |prev1 - prev2| > threshold`) over grayscale luma buffers inside an optional clamped ROI, returning `{ u, v, area }` within `[minArea, maxArea]` or `null`.
   - `ShuttleKalmanTracker`: 4-state `[u, v, vu, vv]` constant-velocity Kalman filter with `dtSec` clamping `[1e-3, 0.25]`, `NaN`/`Infinity` guards, and coasting up to `maxCoastFrames` before resetting.
   - `HitInflectionDetector`: Fires `'vy_reversal'` or `'wrist_proximity'` at most once per opponent hit with a `400ms` refractory cooldown (`D-04`).

2. **Lazy-Loaded MediaPipe PoseTracker (`frontend/src/perception/poseTracker.ts`)**
   - Installed `@mediapipe/tasks-vision@^1.2.3` in `frontend/`.
   - `PoseTracker.init()` dynamically imports `@mediapipe/tasks-vision` (`D-01`), configures `PoseLandmarker` Lite in `VIDEO` mode (`numPoses: 2` for `'live'`, `1` for `'drill'` per `D-02`, `D-06`), and falls back from `'GPU'` to `'CPU'` delegate if WebGL initialization fails.
   - `extractPlayerKinematics()` projects ankle midpoint `(27, 28)` via `pixelToCourtMeters(H, ankleU, ankleV)` and classifies `hitHeight` (`1` overhead when any visible wrist `15`/`16` is above mean shoulder `11`/`12`, else `2` underhand).

## Task Commits

1. **Task 1:** `7d077d6` — `feat(10-01): implement 3-frame shuttle tracker, Kalman filter, and hit-inflection detector`
2. **Task 2:** `ec8fb86` — `feat(10-01): install @mediapipe/tasks-vision and implement lazy PoseTracker`

## Deviations from Plan

None — plan executed as specified.

## Next Phase Readiness

Ready for `10-02-PLAN.md` (`useLivePerception`, `SyntheticRallySimulator`, and `LiveCameraModal` integration into `useTacticalBoard`).
