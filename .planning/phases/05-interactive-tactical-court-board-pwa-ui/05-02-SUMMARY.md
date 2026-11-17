---
phase: 05-interactive-tactical-court-board-pwa-ui
plan: 02
subsystem: ui
tags: [react, typescript, pointer-events, multi-touch, svg, tailwind, vitest]

requires:
  - phase: 05-interactive-tactical-court-board-pwa-ui
    provides: "05-01 CourtCanvas SVG court, courtGeometry helpers, tactical types, and policyConfig"
provides:
  - "useCourtPointers multi-touch PointerEvents hook with pointerId Map tracking and half-court snapping"
  - "useTacticalBoard central rally state hook with D-08 defaults, clamping, and instant resetRally"
  - "Interactive >=48px SVG pucks (My Position, Opponent Position, optional Shuttle) in CourtCanvas"
  - "RadialStrokeWheel accessible dialog for 10 core BWF strokes (0..9) + Serve Start (10)"
affects: [05-03-tactical-overlay-coaching-drawer, 06-onnx-web-worker]

tech-stack:
  added: []
  patterns:
    - "Multi-touch PointerEvents Map<number, PointerTarget> with setPointerCapture and touch-action: none"
    - "Invisible r=48 SVG hit circles inside <g data-puck='...'> for >=48x48px mobile touch targets"

key-files:
  created:
    - frontend/src/hooks/useCourtPointers.ts
    - frontend/src/hooks/useCourtPointers.test.ts
    - frontend/src/hooks/useTacticalBoard.ts
    - frontend/src/components/RadialStrokeWheel.tsx
    - frontend/src/components/RadialStrokeWheel.test.tsx
  modified:
    - frontend/src/components/CourtCanvas.tsx
    - frontend/src/App.tsx

key-decisions:
  - "Placed Serve Start (code 10) at the center hub of RadialStrokeWheel with 10 core strokes (0..9) arranged radially around a 328x328px ring so all 11 >=48x48px buttons fit cleanly on 360px mobile viewports"
  - "Used r=48 SVG invisible hit circles on player, opponent, and shuttle pucks to guarantee >=48px touch targets even at 360px viewport width"

patterns-established:
  - "Pointer target locking via closest('[data-puck]') fallback to y <= 6.70m near-court vs far-court half"
  - "T-05-01 input validation: Number.isFinite guards on pointer coordinates and score/round clamping in useTacticalBoard"

requirements-completed: [BOARD-02, BOARD-03]

duration: 4min
completed: 2026-11-17
---

# Phase 5 Plan 2: Multi-Touch Court Interaction & Radial Stroke Wheel Summary

**Multi-touch PointerEvents court manipulation (`useCourtPointers`), central rally state (`useTacticalBoard`), `>=48px` interactive court pucks, and accessible `RadialStrokeWheel` for all 10 BWF strokes plus Serve Start**

## Performance

- **Duration:** 4 min
- **Started:** 2026-11-17T02:22:29Z
- **Completed:** 2026-11-17T02:26:00Z
- **Tasks:** 2
- **Files modified:** 7

## Accomplishments

- Implemented `useCourtPointers` tracking simultaneous `pointerId`s in a `Map<number, PointerTarget>` with safe `setPointerCapture`/`releasePointerCapture`, `Number.isFinite` coordinate validation, direct puck locking (`player`, `opponent`, `shuttle`), and empty half-court tap snapping (`y <= 6.60m` near, `y >= 6.80m` far).
- Implemented `useTacticalBoard` with D-08 defaults (`(2.59, 3.35)`, `(2.59, 10.05)`, `0–0`, `ball_round = 3`, `clear`, `Neutral`, `en`, `green`), auto-synced shuttle landing toggle, `Serve Start` (`10` -> `ball_round = 1`) round transitions, and instant `resetRally` / `resetSettings`.
- Updated `CourtCanvas.tsx` with `>=48px` touch-target SVG pucks (`Me`, `Opp`, optional `Shuttle`) and a near-court `Change Shot` trigger pill, and built `RadialStrokeWheel.tsx` with all 11 options (`0..9` + `10`), `Escape`/backdrop close, and `>=48x48px` buttons.
- Wired everything in `App.tsx` with a floating `Change Shot` / `Reset Rally` action cluster and verified `tsc --noEmit`, `vitest run` (4 files, 21 tests), and `vite build` (75.58 kB gzipped JS).

## Task Commits

Each task was committed atomically:

1. **Task 1: Implement `useCourtPointers.ts` multi-touch hook and `useTacticalBoard.ts` state hook** - `b9ce95e` (`feat`)
2. **Task 2: Add interactive `>=48px` court pucks to `CourtCanvas.tsx` and build `RadialStrokeWheel.tsx`** - `e0ff438` (`feat`)

## Files Created/Modified

- `frontend/src/hooks/useCourtPointers.ts` — Multi-touch `PointerEvents` hook with `Map<number, PointerTarget>` and half-court clamping
- `frontend/src/hooks/useCourtPointers.test.ts` — 5 Vitest unit tests (near tap, far tap, simultaneous multi-touch, `NaN` rejection, shuttle drag)
- `frontend/src/hooks/useTacticalBoard.ts` — Central rally state management hook
- `frontend/src/components/RadialStrokeWheel.tsx` — Accessible radial quick-wheel stroke selector (`0..9` + `Serve Start` `10`)
- `frontend/src/components/RadialStrokeWheel.test.tsx` — 5 Vitest component tests (closed, 11 options + `>=48px` targets, stroke dispatch, `Serve Start` `10`, `Escape` close)
- `frontend/src/components/CourtCanvas.tsx` — Added interactive `data-puck` SVG groups and `pointerHandlers` / `onOpenStrokeWheel` props
- `frontend/src/App.tsx` — Wired `useTacticalBoard`, `useCourtPointers`, `CourtCanvas`, `RadialStrokeWheel`, and floating `Change Shot` / `Reset Rally` controls

## Decisions Made

- Placed `Serve Start` (`10`) at the center hub of `RadialStrokeWheel` with the 10 core BWF strokes (`0..9`) arranged radially around a `328x328px` ring so all 11 `>=48x48px` buttons fit cleanly on `360px` mobile viewports without overlap.
- Used `r="48"` invisible SVG hit circles on `player`, `opponent`, and `shuttle` pucks to ensure `>=48px` touch targets even on narrow `360px` screens.

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered

None.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

- `05-03` can now layer `TacticalOverlay` (Top-3 Bezier trajectories, 3x3 zone shading, pulsing reticle), `CoachingDrawer`, `SettingsDrawer`, and `MockTacticalPredictor` directly onto `useTacticalBoard` and `CourtCanvas`.

## Self-Check: PASSED
