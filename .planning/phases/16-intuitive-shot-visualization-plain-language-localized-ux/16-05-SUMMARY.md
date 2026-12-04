---
phase: 16-intuitive-shot-visualization-plain-language-localized-ux
plan: 05
subsystem: ui
tags: [react, typescript, i18n, localization, modals, app-shell, vitest, vite, pwa]

# Dependency graph
requires:
  - phase: 16-intuitive-shot-visualization-plain-language-localized-ux
    provides: 4-language dictionary (`translations.ts`), localized 9-zone court labels (`zoneLabels.ts`), upgraded `CourtOverlay`/`CourtCanvas` (16-03), and localized primary chrome components (16-04)
provides:
  - Full 4-language (`EN`, `ID`, `MS`, `TH`) plain-language localization and complete jargon eradication across all 4 lazy modals (`CourtCalibrationModal`, `LiveCameraModal`, `VideoAnalysisModal`, `DrillPlanModal`)
  - End-to-end `App.tsx` wiring of `opponentX`, `opponentY`, `incomingStrokeCode`, and `language` across `CourtOverlay`, `CourtCanvas`, `TopCornerControls`, `AudioCueBanner`, `RadialStrokeWheel`, Row 4 Action Strip, and all 4 lazy modals
  - Verified full Vitest suite (30/30 files, 172/172 tests), zero TypeScript errors (`tsc --noEmit`), and production Vite PWA build well within the `<= 200 KB` gzipped main-shell budget (`107.28 KB`)
affects: [17-collapsible-split-mini-player-dock, 18-automated-mobile-qa]

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "All 4 lazy modals accept `language?: Language` (defaulting to `'en'`) and resolve visible copy, stroke names, zone labels, and error states via `translations.ts` and `zoneLabels.ts` with zero leaked engineering jargon or raw stack traces (T-16-08, T-16-09)"
    - "Single source of truth for `board.language` propagated from `App.tsx` down to court SVG, chrome controls, and lazy modals without external i18n runtime overhead"

key-files:
  created: []
  modified:
    - frontend/src/components/CourtCalibrationModal.tsx
    - frontend/src/components/CourtCalibrationModal.test.tsx
    - frontend/src/components/LiveCameraModal.tsx
    - frontend/src/components/LiveCameraModal.test.tsx
    - frontend/src/components/VideoAnalysisModal.tsx
    - frontend/src/components/VideoAnalysisModal.test.tsx
    - frontend/src/components/DrillPlanModal.tsx
    - frontend/src/components/DrillPlanModal.test.tsx
    - frontend/src/App.tsx
    - frontend/src/App.test.tsx

key-decisions:
  - "Mapped camera permission errors in `LiveCameraModal` and video upload/validation errors in `VideoAnalysisModal` directly to plain localized guidance matching `16-UI-SPEC.md` (mitigating T-16-08 so raw browser/server error strings never leak to grassroots users)."
  - "Kept supplementary modal-only UI labels (e.g., Undo/Clear/demo preview status) in lightweight local 4-language lookup records inside each lazy modal chunk so `translations.ts` and the main shell stay lean while lazy chunks remain 3–10 KB gzipped."

patterns-established:
  - "Phase 16 end-to-end localization complete: every screen, court arrow, zone label, action strip, coaching bar, settings drawer, and lazy modal switches live across EN, ID, MS, and TH with zero `DLT`, `homography`, `reprojection`, `TTS`, `Tier-2`, `PII`, `Acting Score`, `Ball Round`, or `(v2)` jargon."

requirements-completed: [UX-01, UX-02, UX-03]

# Metrics
duration: 11 min
completed: 2026-12-04
---

# Phase 16 Plan 05: Lazy Modal Localization, App.tsx Wiring & Full Verification Summary

**4-language grassroots localization and jargon removal across all 4 lazy modals (`CourtCalibrationModal`, `LiveCameraModal`, `VideoAnalysisModal`, `DrillPlanModal`), full `App.tsx` incoming-shot & language wiring, and verified 172/172 Vitest suite + 107.28 KB gzipped PWA bundle**

## Performance

- **Duration:** 11 min
- **Started:** 2026-12-04T02:43:09Z
- **Completed:** 2026-12-04T02:54:00Z
- **Tasks:** 3
- **Files modified:** 10

## Accomplishments
- Localized `CourtCalibrationModal` (`Court Line Setup`, 4-corner guidance, alignment accuracy, localized corner names & buttons) and `LiveCameraModal` (`Live Camera Coach`, `Voice Ready`, `Court Line Setup`, localized Drill Feed stroke options via `getLocalizedStrokeName`, plain camera-off guidance with `Try Again`) across `EN`, `ID`, `MS`, and `TH` with zero `DLT`, `homography`, `reprojection`, `TTS`, or `(v2)` jargon.
- Localized `VideoAnalysisModal` (`Match Video Analysis`, plain offline/upload failure messages with zero `Tier-2` or `(v2)` strings, localized timeline stroke names via `getLocalizedStrokeName`) and `DrillPlanModal` (`Practice Drills`, localized headings/buttons, plain localized zone names via `getZoneLabel` replacing raw `Zone N`, and localized stroke names).
- Wired `opponentX`, `opponentY`, `incomingStrokeCode`, and `language={board.language}` in `App.tsx` across `CourtOverlay`, `CourtCanvas`, `TopCornerControls`, `AudioCueBanner`, `RadialStrokeWheel`, Row 4 Action Strip (`Change Shot · {LocalizedStrokeName}` / `Reset Rally`), and all 4 lazy modals, plus added end-to-end integration tests for incoming arrow Serve Start hiding, `return-pill-2` selection without auto-expanding the drawer, and live `ID` language switching.

## Task Commits

Each task was committed atomically:

1. **Task 1: Localize CourtCalibrationModal and LiveCameraModal and remove jargon** - `f93686c` (feat)
2. **Task 2: Localize VideoAnalysisModal and DrillPlanModal and remove jargon** - `cad7e42` (feat)
3. **Task 3: Wire incoming shot props and language in App.tsx and verify full suite + bundle budget** - `6ec27a9` (feat)

## Files Created/Modified
- `frontend/src/components/CourtCalibrationModal.tsx` - Added `language?: Language` prop, localized `Court Line Setup`, 4-corner instructions, alignment accuracy, and controls; removed `DLT`, `homography`, `reprojection`, and `(v2)` copy.
- `frontend/src/components/CourtCalibrationModal.test.tsx` - Verified EN/ID localization, 4-corner flow, localStorage save/reset, and zero leaked jargon.
- `frontend/src/components/LiveCameraModal.tsx` - Added `language?: Language` prop, localized `Live Camera Coach`, `Voice Ready`, `Court Line Setup`, Drill Feed stroke options, `lastDetectedStroke`, and plain camera-off fallback banner with `Try Again`.
- `frontend/src/components/LiveCameraModal.test.tsx` - Verified EN/ID localization, plain camera-off guidance, practice demo updates, and zero `TTS`/`(v2)` jargon.
- `frontend/src/components/VideoAnalysisModal.tsx` - Added `language?: Language` prop, localized `Match Video Analysis`, removed all `Tier-2` and `(v2)` strings, and mapped timeline strokes via `getLocalizedStrokeName`.
- `frontend/src/components/VideoAnalysisModal.test.tsx` - Verified plain upload/validation error copy, offline sample timeline in Indonesian, chunked online upload flow, and zero `Tier-2`/`(v2)` jargon.
- `frontend/src/components/DrillPlanModal.tsx` - Localized all headings, week tabs, volume/sets badges, voice cues, buttons, stroke names (`getLocalizedStrokeName`), and court zone names (`getZoneLabel`).
- `frontend/src/components/DrillPlanModal.test.tsx` - Verified EN/TH localization, plain-language zone names (replacing `Zone 9`/`Zone 1`), week switching, and drill mode launch.
- `frontend/src/App.tsx` - Passed `opponentX`, `opponentY`, `incomingStrokeCode`, and `language` to `CourtOverlay`, passed `language={board.language}` to all child components and lazy modals, and localized Row 4 Action Strip.
- `frontend/src/App.test.tsx` - Updated existing shell tests for localized labels and added integration tests for incoming arrow Serve Start hiding, `return-pill-2` selection without expanding `CoachingPeekBar`, and live `ID` language switching with zero jargon.

## Verification Results

- **Full Vitest suite** (`cd frontend && npx vitest run`): **30/30 test files passed, 172/172 tests passed (0 failures)**
- **TypeScript type-check** (`cd frontend && npx tsc --noEmit`): **0 errors (exit code 0)**
- **Production Vite PWA build** (`cd frontend && npm run build`): **Passed (exit code 0)**
  - Main-shell JS (`dist/assets/index-D4JRmwBO.js`): **363.82 KB raw / 107.28 KB gzipped** (`<= 200 KB` budget — 92.72 KB headroom)
  - Main CSS (`dist/assets/index-BxEHsFwJ.css`): **29.53 KB raw / 6.04 KB gzipped**
  - Code-split lazy modals: `DrillPlanModal` (`3.10 KB` gzip), `CourtCalibrationModal` (`3.24 KB` gzip), `VideoAnalysisModal` (`3.87 KB` gzip), `LiveCameraModal` (`9.55 KB` gzip)

## Decisions Made
None - followed plan as specified.

## Deviations from Plan
None - plan executed exactly as written.

## Issues Encountered
- Initial run of the 3 new `App.test.tsx` integration tests failed synchronously because `useTacticalBoard` resolves the initial recommendation asynchronously; switched assertions to `await screen.findByTestId(...)` and all 172/172 tests passed cleanly.

## User Setup Required
None - no external service configuration required.

## Next Phase Readiness
- Phase 16 (`UX-01`, `UX-02`, `UX-03`) is complete end-to-end across all court visuals, primary chrome, and lazy modals in `EN`, `ID`, `MS`, and `TH`.
- Ready for Phase 17 (Collapsible Split / Mini-Player Dock for Live Camera & Video) and Phase 18 (Automated Multi-Viewport Mobile QA & Real-Device Protocol).

## Self-Check: PASSED

---
*Phase: 16-intuitive-shot-visualization-plain-language-localized-ux*
*Completed: 2026-12-04*
