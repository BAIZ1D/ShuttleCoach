---
phase: 15-authentic-bwf-tournament-court-visual-redesign
plan: 03
subsystem: ui
tags: [react, typescript, tailwind, vitest, theming, accessibility]

requires:
  - phase: 15-authentic-bwf-tournament-court-visual-redesign
    provides: Shared plain-language zone labels (`zoneLabels.ts`) and dual-theme BWF court & chrome tokens (`themeTokens.ts`) from Plan 15-01
provides:
  - Theme-aware `TopCornerControls` (Row 1 Header Bar) with Warm-Neutral Light (`green`) and Matte Broadcast Slate (`dark`) surfaces and Tournament Emerald active persona pills
  - Theme-aware `CoachingPeekBar` (Row 4 bar + z-30 overlay sheet) with synced plain-language zone names via `getZoneLabel()` and theme-aware offline status pills via `getOfflinePillClass()`
  - Theme-aware `RadialStrokeWheel` responsive 2-column bottom-sheet shot selector with Tournament Emerald active state and Restrained Warm Gold Serve Start styling
  - Theme-aware `AudioCueBanner` bounded high-contrast voice/visual cue toast
affects:
  - 15-04 (App.tsx & SettingsDrawer theme propagation and Phase 15 integration verification)
  - 16-tactical-arrows-multilingual-plain-language-ux

tech-stack:
  added: []
  patterns:
    - Optional `theme?: CourtTheme` prop defaulting to `'green'` across all primary chrome components for backwards-compatible wave integration
    - Tokenized chrome surfaces (`getChromeTokens(theme)`) and status pills (`getOfflinePillClass(offlineState, theme)`) with zero `#FACC15` neon-yellow accents
    - Court-to-coaching-bar plain-language zone synchronization via `getZoneLabel(zone, language)`

key-files:
  created: []
  modified:
    - frontend/src/components/TopCornerControls.tsx
    - frontend/src/components/TopCornerControls.test.tsx
    - frontend/src/components/CoachingPeekBar.tsx
    - frontend/src/components/CoachingPeekBar.test.tsx
    - frontend/src/components/RadialStrokeWheel.tsx
    - frontend/src/components/RadialStrokeWheel.test.tsx
    - frontend/src/components/AudioCueBanner.tsx
    - frontend/src/components/AudioCueBanner.test.tsx

key-decisions:
  - "Kept `theme?: CourtTheme` optional (default `'green'`) on all 4 components so `App.tsx` remains type-safe during parallel Wave 2 execution before Wave 3 wiring"
  - "Preserved all Phase 14 layout invariants (normal-flow header/bar, shrink-0, z-10/z-20/z-30/z-50/z-[70], safe-area insets, min-h-[48px] touch targets, coaching-drag-handle swipe isolation, 2-column shot grid, bounded AudioCueBanner toast)"

patterns-established:
  - "Chrome Theming: Components consume `getChromeTokens(theme)` from `utils/themeTokens.ts` and `getOfflinePillClass(offlineState, theme)` for status pills"
  - "Zone Display: Coaching badges call `getZoneLabel(zone, language)` from `utils/zoneLabels.ts` instead of rendering `Zone N`"

requirements-completed:
  - COURT-01
  - COURT-02

duration: 4 min
completed: 2026-12-04
---

# Phase 15 Plan 03: Primary Coaching Chrome Theming & Plain-Language Zone Sync Summary

**Themed `TopCornerControls`, `CoachingPeekBar`, `RadialStrokeWheel`, and `AudioCueBanner` with Warm-Neutral Light (`green`) and Matte Broadcast Slate (`dark`) chrome tokens, synced `CoachingPeekBar` zone badges to plain-language zone names via `getZoneLabel()`, and removed all `#FACC15` neon-yellow accents.**

## Performance

- **Duration:** 4 min
- **Started:** 2026-12-04T00:59:58Z
- **Completed:** 2026-12-04T01:04:00Z
- **Tasks:** 2
- **Files modified:** 8

## Accomplishments
- Updated `TopCornerControls.tsx` to accept optional `theme?: CourtTheme` (default `'green'`) and render `getChromeTokens(theme)` surfaces (`bg-stone-50/95` in Green, `bg-slate-900/95` in Dark), Tournament Emerald active persona pills (`bg-emerald-700` / `bg-emerald-600`), theme-aware status dot ring (`chrome.statusDotRing`), and zero `#FACC15` accents while preserving Phase 14 normal-flow header structure and 48px touch targets.
- Updated `CoachingPeekBar.tsx` to accept optional `theme?: CourtTheme` (default `'green'`), replace `Zone N` badges with plain-language zone names (`Front Left`, `Front Right`, `Back Center`, etc.) via `getZoneLabel()` in both collapsed header and `#1`/`#2`/`#3` candidate cards, apply `getOfflinePillClass(offlineState, theme)` to the latency/offline status pill, and apply Warm-Neutral Light / Matte Broadcast Slate tokens across collapsed bar, scrim, overlay sheet, badges, and candidate cards.
- Updated `RadialStrokeWheel.tsx` and `AudioCueBanner.tsx` to accept optional `theme?: CourtTheme` (default `'green'`) and render unified Green/Dark broadcast chrome with Tournament Emerald active selections, Restrained Warm Gold Serve Start accent, and high-contrast bounded voice/visual cue toasts with zero `#FACC15`.
- Extended all four unit test suites (`TopCornerControls.test.tsx`, `CoachingPeekBar.test.tsx`, `RadialStrokeWheel.test.tsx`, `AudioCueBanner.test.tsx`) to verify Green/Dark chrome classes, plain-language zone rendering, and absence of `#FACC15`.

## Task Commits

Each task was committed atomically:

1. **Task 1: Theme TopCornerControls and CoachingPeekBar + sync plain-language zone badges** - `469bae4` (feat)
2. **Task 2: Theme RadialStrokeWheel and AudioCueBanner for Green/Dark outdoor legibility** - `96e0e0a` (feat)

## Files Created/Modified
- `frontend/src/components/TopCornerControls.tsx` - Theme-aware Row 1 Header Bar with Tournament Emerald active persona pill and zero `#FACC15`
- `frontend/src/components/TopCornerControls.test.tsx` - Added Green/Dark theme & zero-`#FACC15` assertions (3 tests passing)
- `frontend/src/components/CoachingPeekBar.tsx` - Theme-aware Row 4 coaching bar + z-30 overlay sheet with `getZoneLabel()` plain-language zone badges and `getOfflinePillClass()` status pills
- `frontend/src/components/CoachingPeekBar.test.tsx` - Added plain-language zone name, Green/Dark theme, status pill contrast, and zero-`#FACC15` assertions (8 tests passing)
- `frontend/src/components/RadialStrokeWheel.tsx` - Theme-aware 2-column bottom-sheet shot selector with Tournament Emerald selection and Warm Gold Serve Start button
- `frontend/src/components/RadialStrokeWheel.test.tsx` - Added Green/Dark theme & zero-`#FACC15` assertions (6 tests passing)
- `frontend/src/components/AudioCueBanner.tsx` - Theme-aware bounded high-contrast voice/visual cue toast
- `frontend/src/components/AudioCueBanner.test.tsx` - Added Green/Dark theme & zero-`#FACC15` assertions (3 tests passing)

## Decisions Made
None - followed plan as specified.

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered
None.

## Verification
- `cd frontend && npx vitest run src/components/TopCornerControls.test.tsx src/components/CoachingPeekBar.test.tsx`: 2 test files passed, 11/11 tests passed.
- `cd frontend && npx vitest run src/components/RadialStrokeWheel.test.tsx src/components/AudioCueBanner.test.tsx`: 2 test files passed, 9/9 tests passed.
- `cd frontend && npm run test -- --run`: 28 test files passed, 132/132 tests passed.
- `cd frontend && npx tsc --noEmit`: exited 0 with zero TypeScript errors.
- Static check: zero `#FACC15` occurrences across `TopCornerControls.tsx`, `CoachingPeekBar.tsx`, `RadialStrokeWheel.tsx`, and `AudioCueBanner.tsx`.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness
- All four primary coaching chrome components are themed and tested for both Green and Dark modes with optional `theme` props defaulting to `'green'`.
- Ready for Wave 3 (`15-04`) to wire `theme={board.theme}` from `App.tsx`, theme `SettingsDrawer` and Row 4 Action Strip, and run full Phase 15 verification.

## Self-Check: PASSED

---
*Phase: 15-authentic-bwf-tournament-court-visual-redesign*
*Completed: 2026-12-04*
