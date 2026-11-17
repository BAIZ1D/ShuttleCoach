---
phase: 05-interactive-tactical-court-board-pwa-ui
plan: 03
subsystem: ui
tags: [react, typescript, svg, tailwind, vitest, tactical-ai, i18n]

requires:
  - phase: 05-interactive-tactical-court-board-pwa-ui
    provides: CourtCanvas, RadialStrokeWheel, useTacticalBoard, courtGeometry, policyConfig
provides:
  - MockTacticalPredictor implementing ITacticalPredictor
  - Quadratic Bezier trajectory and confidence color utilities
  - CourtOverlay SVG layer with Top-3 arrows, 3x3 target zone shading, pulsing reticle, margin warning ring, and T-point recovery cue
  - TopCornerControls, CoachingPeekBar (EN/ID/MS/TH), and SettingsDrawer
affects: [06-client-side-onnx-inference-offline-pwa]

tech-stack:
  added: []
  patterns:
    - ITacticalPredictor async contract decoupling UI state from inference engine
    - vectorEffect="non-scaling-stroke" SVG trajectory arrows with wide touch hit targets
    - Inline two-tap destructive confirmation in SettingsDrawer

key-files:
  created:
    - frontend/src/engine/mockPredictor.ts
    - frontend/src/engine/mockPredictor.test.ts
    - frontend/src/utils/bezierPath.ts
    - frontend/src/components/CourtOverlay.tsx
    - frontend/src/components/CourtOverlay.test.tsx
    - frontend/src/components/TopCornerControls.tsx
    - frontend/src/components/CoachingPeekBar.tsx
    - frontend/src/components/CoachingPeekBar.test.tsx
    - frontend/src/components/SettingsDrawer.tsx
    - frontend/src/components/SettingsDrawer.test.tsx
  modified:
    - frontend/src/hooks/useTacticalBoard.ts
    - frontend/src/App.tsx

key-decisions:
  - "Used non-scaling-stroke SVG paths with wide transparent hit-target paths for Rank 2 and Rank 3 arrows so touch selection works reliably without interfering with court pointer drags"
  - "Kept all multilingual coaching cues sourced directly from policy_config.json via TACTICAL_COACHING_MATRIX with zero duplication"

patterns-established:
  - "Predictor boundary: useTacticalBoard calls ITacticalPredictor.predict(query) in an effect with cancellation guard"

requirements-completed: [BOARD-04, BOARD-05]

duration: 4min
completed: 2026-11-17
---

# Phase 05 Plan 03: Tactical Overlay, MockPredictor & Coaching Controls Summary

**Implemented `MockTacticalPredictor`, Top-3 Bezier `CourtOverlay`, `TopCornerControls`, multilingual `CoachingPeekBar` (`EN`/`ID`/`MS`/`TH`), and `SettingsDrawer` within an 88,171-byte gzipped production shell.**

## Performance

- **Duration:** 4 min
- **Completed:** 2026-11-17
- **Tasks:** 2
- **Files modified:** 12 (10 created, 2 modified)

## Accomplishments
- Built geometry-aware `MockTacticalPredictor` (`ITacticalPredictor`) reacting to player/opponent coordinates, incoming stroke, `ball_round === 1`, and `INA`/`MAS`/`THA` regional boosts while snapping all targets to `[0.10, 5.08] x [6.80, 13.30]`.
- Implemented `buildTrajectoryPath`, `getConfidenceColor` (`>=60%` `#22C55E`, `45-59%` `#F59E0B`, `<45%` `#F97316`), and `CourtOverlay` rendering all 3 Bezier arrows, 22%-opacity 3x3 target zone shading, pulsing reticle, margin warning ring, and T-point recovery marker.
- Built `TopCornerControls`, `CoachingPeekBar` (64px collapsed peek + swipe/tap-up Top-3 drawer with instant `EN`/`ID`/`MS`/`TH` cue switching), and `SettingsDrawer` (0-30 score steppers, round/serve toggle, accessible stroke selector, theme toggle, independent shuttle toggle, inline two-tap Reset Settings, and `Demo Engine` status pill).
- Verified `npx tsc --noEmit` (0 errors), `npx vitest run` (8 test files, 35 tests passing), `npm run build`, and gzipped shell size (`88,171` bytes <= `204,800` bytes).

## Task Commits

1. **Task 1: MockTacticalPredictor, bezierPath.ts, and CourtOverlay.tsx** - `b4da4c8` (feat)
2. **Task 2: TopCornerControls, CoachingPeekBar, SettingsDrawer, and App wiring** - `466a3c9` (feat)

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered

None.

## Next Phase Readiness

- `ITacticalPredictor` boundary in `useTacticalBoard.ts` is ready for Phase 6's `onnxruntime-web` Web Worker swap and `Offline Ready` status pill transition.

---
*Phase: 05-interactive-tactical-court-board-pwa-ui*
*Completed: 2026-11-17*
