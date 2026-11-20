---
phase: 14-codebase-reliability-fixes-zero-clipping-mobile-shell
plan: 03
subsystem: ui
tags: [react, tailwind, mobile-shell, safe-area, gestures, vitest, pwa]

# Dependency graph
requires:
  - phase: 14-codebase-reliability-fixes-zero-clipping-mobile-shell
    plan: 01
    provides: Atomic applyRadarUpdate helper in useTacticalBoard and distinct shuttleX/Y radar payloads
  - phase: 14-codebase-reliability-fixes-zero-clipping-mobile-shell
    plan: 02
    provides: Responsive 2-column RadialStrokeWheel bottom sheet, 360px-safe modals, and z-[70] AudioCueBanner
provides:
  - 4-row h-[100dvh] flex-column zero-clipping mobile shell in App.tsx (Header -> media-dock-slot -> court-stage -> Row 4 Action Strip + CoachingPeekBar)
  - Row 1 normal-flow TopCornerControls <header> with safe-area top padding at z-10
  - Unobstructed CourtCanvas without duplicate SVG court-stroke-trigger
  - Single-row Row 4 court-action-strip with active Incoming Shot pill and compact 48px Reset Rally button
  - Row 4 normal-flow CoachingPeekBar with drag-handle-only swipe isolation and non-shifting z-30 overlay expansion + scrim
  - Atomic board.applyRadarUpdate(...) wiring for LiveCameraModal onRadarUpdate and VideoAnalysisModal onLoadTimelineEvent
  - App.test.tsx integration tests covering shell row order, single Change Shot trigger, and zero leaked IDs/staging controls
affects: [15, 16, 17, 18]

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "4-row h-[100dvh] flex-column shell with zero competing position: fixed HUD overlays"
    - "Row 2 empty media-dock-slot (empty:hidden) reserved for Phase 17 PersistentMediaDockHost"
    - "Non-shifting overlay sheet expansion: collapsed Row 4 CoachingPeekBar stays mounted in flow while z-30 scrim + overlay sheet rises above it"
    - "Pointer swipe gestures bound exclusively to touch-none coaching-drag-handle"

key-files:
  created:
    - frontend/src/App.test.tsx
  modified:
    - frontend/src/components/TopCornerControls.tsx
    - frontend/src/components/TopCornerControls.test.tsx
    - frontend/src/components/CourtCanvas.tsx
    - frontend/src/components/CourtCanvas.test.tsx
    - frontend/src/components/CoachingPeekBar.tsx
    - frontend/src/components/CoachingPeekBar.test.tsx
    - frontend/src/App.tsx

key-decisions:
  - "Keep the collapsed Row 4 CoachingPeekBar bar mounted underneath (with aria-hidden when expanded and matching handle height) so toggling isExpanded never changes Row 3 court-stage height"
  - "Render data-testid='coaching-drag-handle' only on the active visible surface (collapsed bar when closed, overlay sheet when expanded) to keep test selectors unique"

patterns-established:
  - "All external perception and video timeline callbacks route through board.applyRadarUpdate(...) in App.tsx"
  - "Main shell gzipped JS bundle stays well within budget (94.89 kB JS + 5.53 kB CSS = ~100.4 kB gzipped <= 200 KB)"

requirements-completed:
  - FIX-02
  - FIX-04
  - LAY-01
  - LAY-03

# Metrics
duration: 6min
completed: 2026-11-20
---

# Phase 14 Plan 03: 4-Row Zero-Clipping Mobile Shell, Gesture Isolation & Atomic Wiring Summary

**Replaced competing fixed HUD overlays with a 4-row `h-[100dvh]` safe-area mobile shell, consolidated Change Shot and Reset Rally into a single Row 4 action strip, isolated CoachingPeekBar swipe gestures to a dedicated drag handle with non-shifting `z-30` overlay expansion, and wired App.tsx perception/timeline callbacks atomically via `board.applyRadarUpdate`**

## Performance

- **Duration:** 6 min
- **Started:** 2026-11-20T02:18:37Z
- **Completed:** 2026-11-20T02:24:55Z
- **Tasks:** 3
- **Files modified:** 8 (7 modified, 1 created)

## Accomplishments
- Converted `TopCornerControls` from a `position: fixed` overlay to a normal-flow Row 1 `<header>` (`shrink-0 z-10`) with `pt-[max(0.75rem,env(safe-area-inset-top))]` and 360px-safe pill padding (`LAY-01`).
- Removed the duplicate SVG `court-stroke-trigger` pill and `onOpenStrokeWheel` prop from `CourtCanvas.tsx`, leaving the interactive SVG court unobstructed (`D-01`, `FIX-04`).
- Refactored `CoachingPeekBar.tsx` so both empty and collapsed states sit in Row 4 normal flex flow with `pb-[env(safe-area-inset-bottom)]`, isolated pointer swipe-to-expand/collapse strictly to `data-testid="coaching-drag-handle"` (`touch-none`), and rendered the expanded Top-3 sheet as a `z-30` bottom overlay with a tap-outside scrim (`coaching-drawer-scrim`) while keeping the collapsed Row 4 bar mounted so Row 3 court dimensions never jump (`D-06`, `D-07`, `D-08`, `LAY-01`, `LAY-03`).
- Assembled the 4-row `h-[100dvh]` shell in `App.tsx` with Row 2 `media-dock-slot` (`empty:hidden`), Row 3 `court-stage` (`flex-1 min-h-0`), Row 4 `court-action-strip` (left active Incoming Shot pill + right compact `48px` `Reset Rally` button), removed the floating `fixed bottom-20 right-3` cluster, and routed both `LiveCameraModal` `onRadarUpdate` and `VideoAnalysisModal` `onLoadTimelineEvent` through a single atomic `board.applyRadarUpdate(...)` call (`D-01`, `D-02`, `D-03`, `FIX-02`, `FIX-04`, `LAY-01`).
- Created `frontend/src/App.test.tsx` verifying 4-row DOM order, single `"Change Shot"` button, zero `court-stroke-trigger`, zero `"AUDIO-01"`, zero `"Test v2 Staging Handshake"`, and opening `RadialStrokeWheel` from `court-action-strip`.

## Task Commits

Each task was committed atomically:

1. **Task 1: Convert TopCornerControls to Row 1 normal-flow header and remove duplicate court-stroke-trigger from CourtCanvas** - `52b3b99` (feat)
2. **Task 2: Refactor CoachingPeekBar to Row 4 normal flow with drag-handle-only swipe and z-30 overlay expansion** - `08a9ec7` (feat)
3. **Task 3: Assemble 4-row 100dvh shell, Row 4 court-action-strip, and atomic applyRadarUpdate wiring in App.tsx + create App.test.tsx** - `87e1933` (feat)

## Files Created/Modified
- `frontend/src/components/TopCornerControls.tsx` - Converted outer wrapper to normal-flow Row 1 `<header>` with `shrink-0 z-10` and `pt-[max(0.75rem,env(safe-area-inset-top))]`.
- `frontend/src/components/TopCornerControls.test.tsx` - Added assertions for `<header>` tag, `shrink-0`, `z-10`, safe-area top padding, and absence of `fixed`.
- `frontend/src/components/CourtCanvas.tsx` - Removed duplicate `court-stroke-trigger` SVG pill and `onOpenStrokeWheel` prop.
- `frontend/src/components/CourtCanvas.test.tsx` - Added assertion verifying `court-stroke-trigger` is never rendered.
- `frontend/src/components/CoachingPeekBar.tsx` - Moved empty/collapsed states to Row 4 normal flex flow with safe-area bottom padding, bound swipe gestures strictly to `coaching-drag-handle`, and added `z-30` overlay sheet + `coaching-drawer-scrim` with non-shifting layout.
- `frontend/src/components/CoachingPeekBar.test.tsx` - Added tests for normal-flow Row 4 classes, drag-handle-only swipe isolation, scrim dismiss, and keeping sheet open on `#1`/`#2`/`#3` candidate tap.
- `frontend/src/App.tsx` - Assembled 4-row `h-[100dvh]` shell with `media-dock-slot`, `court-stage`, and `court-action-strip`; removed floating `fixed bottom-20 right-3` cluster; wired `onRadarUpdate` and `onLoadTimelineEvent` to `board.applyRadarUpdate(...)`.
- `frontend/src/App.test.tsx` - Created shell integration tests for 4-row ordering, single Change Shot trigger, zero leaked IDs/staging controls, and action-strip interactions.

## Decisions Made
- Kept the collapsed Row 4 `CoachingPeekBar` mounted underneath (marked `aria-hidden` when expanded, with matching drag-handle bar height) so toggling expansion never shifts Row 3 `court-stage` height on `360×640` screens.
- Rendered `data-testid="coaching-drag-handle"` only on the currently active visible surface so `getByTestId('coaching-drag-handle')` remains unambiguous.

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered
- jsdom lacks a native `PointerEvent` constructor, so `fireEvent.pointerDown` dropped `clientY` in `CoachingPeekBar.test.tsx`; dispatched `new MouseEvent('pointerdown'/'pointerup', { bubbles: true, clientY })` in the test helper to accurately exercise the React pointer swipe handlers.

## Verification

- `cd frontend && npm test` — 26 test files passed, 119 tests passed.
- `cd frontend && npm run typecheck` (`tsc --noEmit`) — passed with 0 errors.
- `cd frontend && npm run build` (`vite build`) — succeeded; main shell JS `dist/assets/index-ggPfDKy-.js` = `94.89 kB` gzipped + CSS `5.53 kB` gzipped (~`100.4 kB` gzipped, well under the `<= 200 KB` budget).

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness
- Phase 14 (`14-01`, `14-02`, `14-03`) is complete with all `FIX-01`–`FIX-04` and `LAY-01`–`LAY-03` requirements implemented and verified.
- Ready for Phase 14 verification and Phase 15 (BWF Tournament Court Visual Redesign) and Phase 17 (plugging `PersistentMediaDockHost` directly into Row 2 `media-dock-slot`).

---
*Phase: 14-codebase-reliability-fixes-zero-clipping-mobile-shell*
*Completed: 2026-11-20*
