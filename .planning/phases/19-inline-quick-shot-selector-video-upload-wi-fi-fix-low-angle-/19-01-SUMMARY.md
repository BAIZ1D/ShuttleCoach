---
phase: 19-inline-quick-shot-selector-video-upload-wi-fi-fix-low-angle
plan: 01
subsystem: ui
tags: [react, typescript, tailwind, i18n, vitest, bundle-budget, safe-area]

# Dependency graph
requires:
  - phase: 18-automated-multi-viewport-playwright-suite-real-device-valida
    provides: Playwright multi-viewport geometry harness, bundle-budget script, and WR-01/WR-02 code review findings
provides:
  - One-tap Row 4 inline incoming shot selector (InlineQuickShotStrip) in live-match frequency order with jsdom-safe auto-scroll
  - Pinned >= 44px "All" button (open-shot-sheet-btn) and Reset Rally button (reset-rally-btn) preserving 56px Row 4 height neutrality
  - 10 new 4-language (EN/ID/MS/TH) zero-jargon Phase 19 translation keys for Row 4, Camera Angle toggle, and structured video error states
  - Strict fail-closed check-bundle-budget.mjs (empty entryAssets guard + full HTML modulepreload scan) and safe-area max-h-full modal cards
affects: [19-02, 19-03, 19-04]

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "Horizontal frequency-ordered chip strip with .no-scrollbar utility and guarded scrollIntoView"
    - "Fail-closed bundle budget check scanning full dist/index.html including modulepreload tags"

key-files:
  created:
    - frontend/src/components/InlineQuickShotStrip.tsx
    - frontend/src/components/InlineQuickShotStrip.test.tsx
  modified:
    - frontend/src/i18n/translations.ts
    - frontend/src/index.css
    - frontend/src/App.tsx
    - frontend/src/App.test.tsx
    - frontend/scripts/check-bundle-budget.mjs
    - frontend/src/components/CourtCalibrationModal.tsx
    - frontend/src/components/DrillPlanModal.tsx

key-decisions:
  - "Owned all 10 Phase 19 four-language translation keys in Plan 19-01 Wave 1 so Plan 19-02 consumes them cleanly in Wave 2 without merge conflicts."
  - "Guarded Element.prototype.scrollIntoView with typeof activeEl?.scrollIntoView === 'function' so external stroke updates smoothly center chips in browsers without throwing in jsdom."
  - "Replaced max-h-[92dvh] with max-h-full on CourtCalibrationModal and DrillPlanModal inner cards so modal frames respect outer safe-area padding on notched iOS viewports."

patterns-established:
  - "Row 4 height neutrality: 56px total (44px chips + py-1 + pb-1) with 152px fixed controls and fluid min-w-0 flex-1 overflow-x-auto strip."

requirements-completed: [UX-19-01, QA-19-01]

# Metrics
duration: 5 min
completed: 2026-12-08
---

# Phase 19 Plan 01: Inline Quick Shot Selector & Phase 18 Review Hardening Summary

**One-tap 11-stroke Row 4 inline chip strip with 4-language Phase 19 copy, pinned "All" sheet button, fail-closed bundle-budget guard, and notched safe-area modal cards**

## Performance

- **Duration:** 5 min
- **Started:** 2026-12-08T06:34:19Z
- **Completed:** 2026-12-08T06:39:38Z
- **Tasks:** 3
- **Files modified:** 9 (2 created, 7 modified)

## Accomplishments
- Added all 10 Phase 19 plain-language translation keys (`action.allShots`, `action.openAllShotsAria`, `action.quickShotStripAria`, `video.cameraAngleLabel`, `video.angleCourtLevel`, `video.angleHighAngle`, `video.errorOffline`, `video.errorServerUnreachable`, `video.errorInvalidFile`, `video.errorProcessingFailed`) across `EN`, `ID`, `MS`, and `TH` with zero banned jargon.
- Implemented `InlineQuickShotStrip` (`QUICK_SHOT_ORDER = [0, 2, 1, 4, 5, 3, 10, 6, 7, 8, 9]`) with `.no-scrollbar` CSS, `>= 44px` chips, `aria-pressed` state, and jsdom-safe `scrollIntoView` centering, wired into Row 4 of `App.tsx` alongside pinned `open-shot-sheet-btn` ("All") and `reset-rally-btn` (`Reset Rally`).
- Resolved Phase 18 advisory warnings `WR-01` (added `entryAssets.length === 0` fail-closed guard and full `dist/index.html` `modulepreload` lazy-chunk scan in `check-bundle-budget.mjs`) and `WR-02` (replaced `max-h-[92dvh]` with `max-h-full` in `CourtCalibrationModal` and `DrillPlanModal`).
- Verified `npm run typecheck`, `vitest run` (12/12 passing across `InlineQuickShotStrip.test.tsx` and `App.test.tsx`), `npm run build`, and `node scripts/check-bundle-budget.mjs --strict` (`111.70 KB gz <= 200 KB gz`, both lazy chunks `[ISOLATED]`).

## Task Commits

Each task was committed atomically:

1. **Task 1: Add Phase 19 4-language translations, .no-scrollbar utility, and InlineQuickShotStrip component with Wave-0 unit tests** - `e7535fb` (feat)
2. **Task 2: Wire InlineQuickShotStrip, pinned "All" sheet button, and Reset Rally into Row 4 of App.tsx and update App.test.tsx** - `dbb87fc` (feat)
3. **Task 3: Resolve Phase 18 advisory warnings WR-01 and WR-02** - `e45ae92` (fix)

## Files Created/Modified
- `frontend/src/components/InlineQuickShotStrip.tsx` - Frequency-ordered 11-stroke horizontal scrollable chip strip with `getChromeTokens` styling and guarded `scrollIntoView`.
- `frontend/src/components/InlineQuickShotStrip.test.tsx` - Wave-0 Vitest unit tests verifying frequency order, `aria-pressed` & 1-tap selection, 4-language zero-jargon copy, and `scrollIntoView` guard.
- `frontend/src/i18n/translations.ts` - 10 new Phase 19 plain-language keys across `EN`, `ID`, `MS`, and `TH`.
- `frontend/src/index.css` - Added `.no-scrollbar` utility class for native scrollbar suppression.
- `frontend/src/App.tsx` - Replaced Row 4 single `Change Shot` pill with `InlineQuickShotStrip`, pinned `open-shot-sheet-btn` ("All"), and `reset-rally-btn`.
- `frontend/src/App.test.tsx` - Updated Row 4 shell assertions for 1-tap inline selection, `RadialStrokeWheel` sheet sync, `Reset Rally`, and Indonesian localization.
- `frontend/scripts/check-bundle-budget.mjs` - Added `entryAssets.length === 0` exit-1 guard and full `dist/index.html` (`modulepreload`) scan for lazy chunks.
- `frontend/src/components/CourtCalibrationModal.tsx` - Replaced inner card `max-h-[92dvh]` with `max-h-full`.
- `frontend/src/components/DrillPlanModal.tsx` - Replaced inner card `max-h-[92dvh]` with `max-h-full`.

## Decisions Made
- Landed all 10 Phase 19 translation keys in Wave 1 (`19-01`) so `19-02` can reference `video.cameraAngleLabel`, `video.angleCourtLevel`, `video.angleHighAngle`, and `video.error*` directly without editing `translations.ts`.
- Used `max-h-full` on inner modal scroll containers so safe-area padding boxes on outer fixed backdrops (`pt-[max(...,env(safe-area-inset-top))]` / `pb-[max(...,env(safe-area-inset-bottom))]`) remain intact on notched iOS viewports.

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered
None.

## User Setup Required
None - no external service configuration required.

## Next Phase Readiness
- Row 4 inline quick shot selector and all 10 Phase 19 4-language dictionary keys are in place and verified.
- Ready for Plan `19-02` (Video Upload Wi-Fi Fix & Camera Angle Toggle).

## Self-Check: PASSED
- Created files verified on disk: `frontend/src/components/InlineQuickShotStrip.tsx`, `frontend/src/components/InlineQuickShotStrip.test.tsx`.
- Task commits verified in git history: `e7535fb`, `dbb87fc`, `e45ae92`.
- Automated verification passed: `tsc --noEmit`, `vitest run` (12/12 tests), `vite build`, and `node scripts/check-bundle-budget.mjs --strict` (`111.70 KB gz`).

---
*Phase: 19-inline-quick-shot-selector-video-upload-wi-fi-fix-low-angle*
*Completed: 2026-12-08*
