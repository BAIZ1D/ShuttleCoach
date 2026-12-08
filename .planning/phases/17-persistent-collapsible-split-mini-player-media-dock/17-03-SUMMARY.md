---
phase: 17-persistent-collapsible-split-mini-player-media-dock
plan: 03
subsystem: ui
tags: [react, typescript, tailwind, vitest, vite, media-dock, lazy-loading, bundle-budget]

# Dependency graph
requires:
  - phase: 17-persistent-collapsible-split-mini-player-media-dock
    provides: 12 localized dock.* keys, useMediaDockController, useVideoAnalysis (17-01), LiveCameraDock, VideoAnalysisDock (17-02)
provides:
  - Lazy-loaded PersistentMediaDockHost dispatching LiveCameraDock and VideoAnalysisDock inside App.tsx Row 2
  - Active-session localized Running badges on Live Camera Coach and Match Video Analysis cards in SettingsDrawer
  - Reactive homography state in App.tsx hot-applying CourtCalibrationModal updates without stopping active camera tracks
  - Full retirement of blocking LiveCameraModal.* and VideoAnalysisModal.* files
  - Verified 108.10 KB gzipped main shell (<= 200 KB budget) with separate lazy PersistentMediaDockHost and vision_bundle chunks
affects:
  - 18-automated-mobile-validation-e2e-real-device-qa

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "Single React.lazy boundary (PersistentMediaDockHost) inside Row 2 media-dock-slot (z-20) with 48px themed Suspense loading strip"
    - "Reactive homography matrix state in App.tsx updated on CourtCalibrationModal save so LiveCameraDock hot-applies calibration without dropping MediaStreamTracks"
    - "Mode-switched conditional child rendering in PersistentMediaDockHost guaranteeing automatic track/timer cleanup on camera <-> video transitions"

key-files:
  created:
    - frontend/src/components/PersistentMediaDockHost.tsx
    - frontend/src/components/PersistentMediaDockHost.test.tsx
  modified:
    - frontend/src/components/SettingsDrawer.tsx
    - frontend/src/components/SettingsDrawer.test.tsx
    - frontend/src/App.tsx
    - frontend/src/App.test.tsx

key-decisions:
  - "Minimized an active camera dock in App.tsx both when calibration opens from LiveCameraDock and when opened from SettingsDrawer so calibration never stops active camera tracks (D-10)."
  - "Used a single lazy PersistentMediaDockHost chunk (13.93 KB gzipped) keeping vision_bundle (46.16 KB gzipped) isolated and main shell index-*.js at 108.10 KB gzipped (well below 200 KB)."

patterns-established:
  - "Row 2 media-dock-slot (z-20, empty:hidden) hosts all live media tools above the uninterrupted Row 3 tactical court and Row 4 action strip."

requirements-completed: [DOCK-01, DOCK-02, DOCK-03]

# Metrics
duration: 5 min
completed: 2026-12-08
---

# Phase 17 Plan 03: PersistentMediaDockHost, App Row 2 Integration & Legacy Modal Retirement Summary

**Lazy-mounted `PersistentMediaDockHost` in `App.tsx` Row 2 (`z-20`) with 48px themed `Suspense` strip, reactive homography hot-apply, localized `SettingsDrawer` `Running` badges, retired blocking modals, 197/197 passing Vitest tests, and `108.10 KB` gzipped main shell**

## Performance

- **Duration:** 5 min
- **Started:** 2026-12-08T01:02:55Z
- **Completed:** 2026-12-08T01:07:38Z
- **Tasks:** 3
- **Files modified:** 10 (2 created, 4 modified, 4 retired/deleted)

## Accomplishments
- Created `PersistentMediaDockHost.tsx` dispatching `LiveCameraDock` and `VideoAnalysisDock` inside `data-testid="media-dock-host"`, mapping `VideoTimelineEvent` into atomic `LiveRadarUpdate` payloads via a stable callback, and ensuring mode switches (`camera` ↔ `video`) cleanly unmount the prior dock and stop active `MediaStreamTrack`s / polling timers.
- Added `activeDockMode` (`'none' | 'camera' | 'video'`) support to `SettingsDrawer.tsx`, rendering localized `Running` (`camera-dock-active-badge` / `video-dock-active-badge`) pills across `EN`/`ID`/`MS`/`TH` with zero `#FACC15` classes and zero forbidden jargon.
- Wired `useMediaDockController`, reactive `homography` state, and lazy `PersistentMediaDockHost` behind a 48px themed `media-dock-loading` `Suspense` strip into `App.tsx` Row 2 (`media-dock-slot`, `z-20`), wired `DrillPlanModal` to open expanded Drill Mode with preselected stroke, minimized active camera dock during calibration without dropping tracks, and retired `LiveCameraModal.*` and `VideoAnalysisModal.*`.
- Verified the full Phase 17 quality gate: `tsc --noEmit` (0 errors), `vitest run` (33/33 files, 197/197 tests passing), and `vite build` (`dist/assets/index-WOfpyVx7.js` = `367.47 kB` / `108.10 kB` gzipped `<= 200 KB`; separate lazy chunks `PersistentMediaDockHost-CC7TVBcT.js` `13.93 kB` gzipped and `vision_bundle-BcjcqejJ.js` `46.16 kB` gzipped).

## Task Commits

Each task was committed atomically:

1. **Task 1: Create lazy PersistentMediaDockHost and persistence/cleanup tests** - `c5b4bd7` (feat)
2. **Task 2: Add activeDockMode badges to SettingsDrawer and update tests** - `3dd1fec` (feat)
3. **Task 3: Wire lazy PersistentMediaDockHost into App.tsx Row 2, retire legacy modals, and verify bundle budget** - `9bc55a5` (feat)

## Files Created/Modified
- `frontend/src/components/PersistentMediaDockHost.tsx` - Lazy Row 2 host dispatching `LiveCameraDock` vs `VideoAnalysisDock` and adapting timeline events to atomic `LiveRadarUpdate`.
- `frontend/src/components/PersistentMediaDockHost.test.tsx` - 4 persistence and cleanup tests (`Object.is` `<video>` identity, `camera -> video` `track.stop()` cleanup, reactive homography hot-apply, offline sample atomic update + auto-minimize).
- `frontend/src/components/SettingsDrawer.tsx` - Added type-only `MediaDockMode` import, `activeDockMode` prop, and localized `Running` active-session badges.
- `frontend/src/components/SettingsDrawer.test.tsx` - Added localized `EN`/`ID`/`TH` active-session badge tests across Green/Dark themes with zero `#FACC15` and zero jargon.
- `frontend/src/App.tsx` - Wired `useMediaDockController`, reactive `homography`, Row 2 lazy `PersistentMediaDockHost` with 48px `Suspense` loading strip, `SettingsDrawer` `activeDockMode`, `DrillPlanModal` Drill Mode handoff, and removed legacy modal blocks.
- `frontend/src/App.test.tsx` - Added Row 2 dock integration test verifying `SettingsDrawer` launch, offline sample rally auto-collapse, `stepper-next`, uninterrupted `Reset Rally`, active badge, and zero `#FACC15`.
- `frontend/src/components/LiveCameraModal.tsx` (deleted) - Retired blocking modal replaced by `LiveCameraDock.tsx`.
- `frontend/src/components/LiveCameraModal.test.tsx` (deleted) - Migrated to `LiveCameraDock.test.tsx` in Plan 17-02.
- `frontend/src/components/VideoAnalysisModal.tsx` (deleted) - Retired blocking modal replaced by `VideoAnalysisDock.tsx`.
- `frontend/src/components/VideoAnalysisModal.test.tsx` (deleted) - Migrated to `VideoAnalysisDock.test.tsx` in Plan 17-02.

## Decisions Made
- Minimized an active camera dock when opening `CourtCalibrationModal` from either `LiveCameraDock` or `SettingsDrawer` so calibration never interrupts active camera tracks and hot-applies the saved 3x3 matrix immediately via reactive `homography` state.
- Consolidated media dock code splitting into a single `PersistentMediaDockHost` lazy chunk (`13.93 KB` gzipped), keeping `vision_bundle` (`46.16 KB` gzipped) isolated and `index-*.js` at `108.10 KB` gzipped (`<= 200 KB` budget).

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered
- Initial run of `PersistentMediaDockHost.test.tsx` waited on unmocked `PoseTracker.init()` inside `useLivePerception` and used a 3x3 nested array literal instead of the flat 9-tuple `HomographyMatrix` type. Mocking `../perception/poseTracker` and passing `[1, 0, 0, 0, 1, 0, 0, 0, 1]` resolved both immediately (4/4 tests passing, `tsc --noEmit` 0 errors).

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness
- Phase 17 (`DOCK-01`, `DOCK-02`, `DOCK-03`) is complete across all 3 plans with 33/33 Vitest suites (197 tests) passing and `108.10 KB` gzipped main shell.
- Ready for Phase 18 (Automated Mobile Validation, E2E & Real-Device QA).

## Self-Check: PASSED

- Created files (`PersistentMediaDockHost.tsx`, `PersistentMediaDockHost.test.tsx`) verified present on disk; retired legacy modal files (`LiveCameraModal.*`, `VideoAnalysisModal.*`) verified removed.
- All 3 task commits (`c5b4bd7`, `3dd1fec`, `9bc55a5`) verified present in git history.
- Full verification gate (`npm run typecheck`, `npm run test -- --run`, `npm run build`) exited 0 (`33/33` files, `197/197` tests, `108.10 KB` gzipped `index-*.js`).

---
*Phase: 17-persistent-collapsible-split-mini-player-media-dock*
*Completed: 2026-12-08*
