---
phase: 14-codebase-reliability-fixes-zero-clipping-mobile-shell
plan: 02
subsystem: ui
tags: [react, tailwind, mobile-ux, a11y, responsive, z-index, vitest]

# Dependency graph
requires: []
provides:
  - "Accessible viewport-fit=cover meta without user-scalable=no or maximum-scale=1.0"
  - "Safe-area CSS calc() toast utilities (.top-safe-toast, .max-w-safe-toast)"
  - "Responsive 2-column bottom-sheet RadialStrokeWheel with full-width Serve Start"
  - "360px-safe SettingsDrawer with stacked score steppers, 16px select, and zero staging handshake control"
  - "16px drill-feed select in LiveCameraModal preventing iOS Safari auto-zoom"
  - "360px-safe CourtCalibrationModal at z-50 with wrapping footer actions"
  - "Bounded 2-line wrapping AudioCueBanner toast at z-[70] below top safe-area inset"
affects: [14-03, 15, 16, 17, 18]

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "Safe-area CSS calc() utility classes (.top-safe-toast, .max-w-safe-toast) in index.css"
    - "Z-index hierarchy: modals/drawers/sheets at z-50, non-blocking AudioCueBanner toast at z-[70]"
    - "16px (text-base) on all mobile <select> elements to eliminate iOS Safari auto-zoom"
    - "2-column bottom-sheet grid (grid-cols-2) for 10 core strokes + full-width Serve Start CTA"

key-files:
  created: []
  modified:
    - frontend/index.html
    - frontend/src/index.css
    - frontend/src/components/RadialStrokeWheel.tsx
    - frontend/src/components/RadialStrokeWheel.test.tsx
    - frontend/src/components/SettingsDrawer.tsx
    - frontend/src/components/SettingsDrawer.test.tsx
    - frontend/src/components/LiveCameraModal.tsx
    - frontend/src/components/LiveCameraModal.test.tsx
    - frontend/src/components/CourtCalibrationModal.tsx
    - frontend/src/components/CourtCalibrationModal.test.tsx
    - frontend/src/components/AudioCueBanner.tsx
    - frontend/src/components/AudioCueBanner.test.tsx

key-decisions:
  - "Followed plan as specified — used .top-safe-toast and .max-w-safe-toast CSS classes in index.css so calc() operators always emit valid whitespace."

patterns-established:
  - "Mobile <select> controls must use text-base (16px) and min-h-[48px] to prevent iOS Safari focus zoom."
  - "All modal backdrops normalize to z-50 while non-blocking AudioCueBanner floats at z-[70] with pointer-events-none."

requirements-completed:
  - FIX-04
  - LAY-02
  - LAY-03

# Metrics
duration: 4min
completed: 2026-11-20
---

# Phase 14 Plan 02: Responsive Modals, Sheets & Interaction-Trap Elimination Summary

**Accessible viewport meta, 2-column bottom-sheet shot selector, 360px-safe stacked score steppers & calibration footer, 16px anti-zoom selects, staging handshake removal, and bounded z-[70] safe-area AudioCueBanner toast**

## Performance

- **Duration:** 4 min
- **Started:** 2026-11-20T02:11:14Z
- **Completed:** 2026-11-20T02:15:46Z
- **Tasks:** 3
- **Files modified:** 12

## Accomplishments
- Removed `user-scalable=no` and `maximum-scale=1.0` from `frontend/index.html` while keeping `viewport-fit=cover`, and added `.top-safe-toast` and `.max-w-safe-toast` CSS helpers in `frontend/src/index.css`.
- Replaced the hardcoded `328px` radial ring in `RadialStrokeWheel.tsx` with a safe-area-padded `max-h-[85dvh] overflow-y-auto` bottom sheet featuring a 2-column grid of `min-h-[48px] min-w-[48px]` tiles for core strokes `0..9` plus a full-width `Serve Start` (`code = 10`) button.
- Updated `SettingsDrawer.tsx` to stack score steppers (`grid-cols-1 sm:grid-cols-2`, `text-xl`), enforced `text-base` (`16px`) on both `SettingsDrawer` and `LiveCameraModal` `<select>` controls, and removed the developer-only `Test v2 Staging Handshake` UI while keeping `tier2Client.ts` untouched.
- Normalized `CourtCalibrationModal.tsx` to `z-50` with `p-3 sm:p-5` and a wrapping 360px-safe footer (`flex-wrap` + `w-full sm:w-auto` `Save Calibration`), and updated `AudioCueBanner.tsx` to a bounded 2-line wrapping toast (`max-w-safe-toast`, `top-safe-toast`, `line-clamp-2`, `pointer-events-none`) at `z-[70]`.

## Task Commits

Each task was committed atomically:

1. **Task 1: Fix viewport meta in index.html/index.css and convert RadialStrokeWheel to a 2-column responsive bottom sheet** - `7bfe8b5` (feat)
2. **Task 2: Stack SettingsDrawer score steppers, enforce 16px selects in SettingsDrawer & LiveCameraModal, and remove Test v2 Staging Handshake** - `c6c7834` (feat)
3. **Task 3: Make CourtCalibrationModal 360px-responsive at z-50 and bound AudioCueBanner toast at z-[70]** - `68f12a4` (feat)

## Files Created/Modified
- `frontend/index.html` - Removed `maximum-scale=1.0` and `user-scalable=no` from viewport meta while preserving `viewport-fit=cover`.
- `frontend/src/index.css` - Added `.top-safe-toast` and `.max-w-safe-toast` safe-area `calc()` utility classes.
- `frontend/src/components/RadialStrokeWheel.tsx` - Converted hardcoded `328px` radial wheel to a responsive 2-column bottom sheet with full-width `Serve Start`.
- `frontend/src/components/RadialStrokeWheel.test.tsx` - Added assertions for `items-end`, `max-h-[85dvh]`, `overflow-y-auto`, `grid-cols-2`, `w-full` Serve Start, close button sizing, and zero `328px` width.
- `frontend/src/components/SettingsDrawer.tsx` - Stacked score steppers (`grid-cols-1 sm:grid-cols-2`), updated score readout to `text-xl`, switched `<select>` to `text-base`, and removed `Test v2 Staging Handshake` state/handler/UI.
- `frontend/src/components/SettingsDrawer.test.tsx` - Replaced staging handshake test with regression check verifying absence, plus assertions for stacked stepper grid and `text-base` select.
- `frontend/src/components/LiveCameraModal.tsx` - Updated drill-feed `<select>` from `text-sm` to `text-base`.
- `frontend/src/components/LiveCameraModal.test.tsx` - Added assertion verifying `text-base` (and not `text-sm`) on drill-feed `<select>`.
- `frontend/src/components/CourtCalibrationModal.tsx` - Changed backdrop from `z-[60]` to `z-50`, responsive padding `p-3 sm:p-5`, heading `text-base`, `font-normal` notices, and wrapping footer with `w-full sm:w-auto` `Save Calibration`.
- `frontend/src/components/CourtCalibrationModal.test.tsx` - Added assertions for `z-50`, `flex-wrap` footer actions, and `w-full sm:w-auto` Save button.
- `frontend/src/components/AudioCueBanner.tsx` - Converted to bounded `z-[70]` safe-area toast (`top-safe-toast`, `max-w-safe-toast`, `rounded-2xl`, `line-clamp-2`, no `whitespace-nowrap`).
- `frontend/src/components/AudioCueBanner.test.tsx` - Added assertions for `z-[70]`, `pointer-events-none`, `max-w-safe-toast`, `top-safe-toast`, `rounded-2xl`, `line-clamp-2`, and absence of `whitespace-nowrap`.

## Decisions Made
None - followed plan as specified.

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered
None.

## User Setup Required
None - no external service configuration required.

## Next Phase Readiness
- All modals, drawers, sheets, select inputs, and the `AudioCueBanner` toast are now responsive and interaction-trap-free across `360×640` through `428×926` viewports.
- Ready for Plan `14-03` (4-row `h-[100dvh]` mobile shell integration in `App.tsx`, `TopCornerControls.tsx`, `CoachingPeekBar.tsx`, and `CourtCanvas.tsx`).

---
*Phase: 14-codebase-reliability-fixes-zero-clipping-mobile-shell*
*Completed: 2026-11-20*
