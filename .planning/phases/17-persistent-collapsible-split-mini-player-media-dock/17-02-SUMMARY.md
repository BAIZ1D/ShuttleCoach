---
phase: 17-persistent-collapsible-split-mini-player-media-dock
plan: 02
subsystem: ui
tags: [react, typescript, tailwind, vitest, media-dock, live-camera, video-analysis, a11y]

# Dependency graph
requires:
  - phase: 17-persistent-collapsible-split-mini-player-media-dock
    provides: 12 localized dock.* keys, useMediaDockController, and useVideoAnalysis (Plan 17-01)
provides:
  - Collapsible LiveCameraDock Row 2 component with single persistent <video playsInline muted> DOM node across expanded <-> minimized states, one-shot auto-minimize, Drill Mode mini-player summary, and non-destructive calibration handoff
  - Collapsible VideoAnalysisDock Row 2 component with auto-load Shot 1 & auto-collapse, 360px-safe 56px rally stepper, live minimized upload/poll progress strip, and XSS-safe plain-text filename rendering
  - Migrated and expanded Vitest test suites (15 passing tests across LiveCameraDock.test.tsx and VideoAnalysisDock.test.tsx)
affects:
  - 17-03 (PersistentMediaDockHost, App.tsx Row 2 integration, SettingsDrawer active badges, legacy modal removal)

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "Invariant React fiber slot for persistent <video> element (slot 1 inside top flex container) guaranteeing Object.is DOM node identity across expanded <-> minimized transitions"
    - "One-shot status transition auto-minimize via prevStatusRef + onMinimizeRef so user Expand stays expanded"
    - "Explicit launchRequest.id gating via lastLaunchIdRef so Drill Mode presets apply without auto-starting camera or resetting active sessions"

key-files:
  created:
    - frontend/src/components/LiveCameraDock.tsx
    - frontend/src/components/LiveCameraDock.test.tsx
    - frontend/src/components/VideoAnalysisDock.tsx
    - frontend/src/components/VideoAnalysisDock.test.tsx
  modified: []

key-decisions:
  - "Kept <video data-testid='live-camera-video'> at invariant child index 1 inside a single top container div in LiveCameraDock so switching between expanded (max-h-[152px] aspect-video) and minimized (64x44px) mutates only className and never unmounts the MediaStream."
  - "Delegated all VideoAnalysisDock upload, polling, sample loading, and stepper state to useVideoAnalysis so minimizing during active polling renders a 56px progress strip without cancelling timers."

patterns-established:
  - "Non-blocking Row 2 <section role='region'> dock pattern styled strictly via getChromeTokens(theme) with zero #FACC15 classes and 48x48px touch targets."

requirements-completed: [DOCK-02, DOCK-03]

# Metrics
duration: 5 min
completed: 2026-12-08
---

# Phase 17 Plan 02: LiveCameraDock & VideoAnalysisDock Split/Mini-Player Components Summary

**Non-blocking Row 2 `LiveCameraDock` (invariant single `<video>` DOM identity, auto-minimize, Drill Mode mini-player, live calibration handoff) and `VideoAnalysisDock` (auto-load Shot 1, `360px`-safe 56px rally stepper, live minimized upload progress strip) styled with Phase 15/16 Green/Dark tokens and verified by 15 passing Vitest tests**

## Performance

- **Duration:** 5 min
- **Started:** 2026-12-08T00:56:03Z
- **Completed:** 2026-12-08T01:00:57Z
- **Tasks:** 2
- **Files modified:** 4

## Accomplishments
- Built `LiveCameraDock.tsx` as a non-blocking Row 2 `<section role="region">` with a single persistent `<video playsInline muted>` node at an invariant React fiber slot (`Object.is` verified across `expanded -> minimized -> expanded`), one-shot auto-minimize on camera/demo start, Drill Mode mini-player feed stroke summary, `text-base` (`16px`) stroke `<select>`, reactive `homography` prop with non-stopping `"Court Line Setup"` handoff, and zero `#FACC15` classes.
- Built `VideoAnalysisDock.tsx` as a non-blocking Row 2 `<section role="region">` powered by `useVideoAnalysis`, with `max-h-[45dvh]` compact expanded split, automatic Shot 1 court load + collapse on sample/completion, `360px`-safe 56px `< Prev | Shot N/M · LocalizedStroke | Next >` rally stepper, live minimized upload/poll progress strip, XSS-safe plain-text filename rendering, and zero `#FACC15` classes.
- Migrated all legacy modal tests and added comprehensive Phase 17 persistence, stepper, XSS, and theme tests across `LiveCameraDock.test.tsx` (8 tests) and `VideoAnalysisDock.test.tsx` (7 tests) — all 15 passing alongside clean `tsc --noEmit`.

## Task Commits

Each task was committed atomically:

1. **Task 1: Build LiveCameraDock split/mini-player component and unit tests** - `9ef7e39` (feat)
2. **Task 2: Build VideoAnalysisDock split/rally-stepper component and unit tests** - `9b0047b` (feat)

## Files Created/Modified
- `frontend/src/components/LiveCameraDock.tsx` - Collapsible Row 2 Live Camera / Practice Demo / Drill Mode top split and 56px mini-player with single persistent `<video>` element.
- `frontend/src/components/LiveCameraDock.test.tsx` - 8 unit tests verifying migrated modal behaviors, `Object.is` `<video>` DOM identity, one-shot auto-minimize, Drill Mode mini-player summary, non-stopping calibration handoff, and zero `#FACC15` across Green/Dark themes.
- `frontend/src/components/VideoAnalysisDock.tsx` - Collapsible Row 2 Match Video Analysis top split and 56px rally stepper / upload progress strip.
- `frontend/src/components/VideoAnalysisDock.test.tsx` - 7 unit tests verifying file validation, Indonesian offline sample auto-load + auto-collapse, 2-chunk upload + poll completion, stepper boundary clamping, minimized live polling strip, XSS filename safety, and zero `#FACC15` across Green/Dark themes.

## Decisions Made
- Placed `<div data-testid="live-camera-video-wrapper">` at invariant child index 1 inside the top flex container of `LiveCameraDock.tsx` so React preserves the exact `<video>` DOM node across `expanded <-> minimized` transitions without dropping the `MediaStream`.
- Wired `VideoAnalysisDock.tsx` directly to `useVideoAnalysis({ onLoadTimelineEvent, onAutoCollapse: onMinimize, pollIntervalMs, language })` so minimizing during active upload/polling renders a 56px progress strip and seamlessly transitions to the Shot 1 stepper upon completion.

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered
- Initial test run of `LiveCameraDock.test.tsx` expected `'Drill: Smash'` for `drillStroke: 4`, whereas stroke code `4` maps to `'Net Shot'` in `CORE_CLASSES`. Updated the test assertion to `'Drill: Net Shot'`, after which all 8 tests passed.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness
- Both Row 2 dock UI components (`LiveCameraDock` and `VideoAnalysisDock`) are complete, typechecked, and unit-tested.
- Ready for Plan 17-03 (`PersistentMediaDockHost.tsx`, `App.tsx` Row 2 integration, `SettingsDrawer.tsx` active badges, and legacy modal cleanup).

## Self-Check: PASSED

- All 4 created files verified present on disk.
- Both task commits (`9ef7e39`, `9b0047b`) verified present in git history.
- Wave 2 verification (`npm run typecheck` + 15/15 Vitest tests across `LiveCameraDock.test.tsx` and `VideoAnalysisDock.test.tsx`) passed cleanly.

---
*Phase: 17-persistent-collapsible-split-mini-player-media-dock*
*Completed: 2026-12-08*
