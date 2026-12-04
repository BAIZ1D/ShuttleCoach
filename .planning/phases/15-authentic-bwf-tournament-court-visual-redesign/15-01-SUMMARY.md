---
phase: 15-authentic-bwf-tournament-court-visual-redesign
plan: 01
subsystem: ui
tags: [react, typescript, tailwind, svg, pwa, vitest]

requires:
  - phase: 14-codebase-reliability-fixes-zero-clipping-mobile-shell
    provides: 4-row 100dvh mobile shell, CourtTheme persistence, and stable courtGeometry.ts coordinate contracts
provides:
  - Shared Zone 1-9 plain-language label lookup (`frontend/src/utils/zoneLabels.ts`) ready for Phase 16 localization
  - Dual-theme BWF Broadcast Arena / Night-Arena Deep Emerald SVG court palettes and Warm-Neutral Light / Matte Broadcast Slate chrome tokens (`frontend/src/utils/themeTokens.ts`)
  - Theme-aware offline status pill helper (`getOfflinePillClass`) and defensive fallback lookups
  - BWF emerald-teal (`#0D6E5B`) PWA status-bar theme color metadata in `index.html` and `vite.config.ts`
affects:
  - 15-02 (CourtCanvas BWF visual redesign)
  - 15-03 (Primary coaching chrome theming)
  - 15-04 (Phase 15 integration & verification)
  - 16-tactical-arrows-multilingual-plain-language-ux

tech-stack:
  added: []
  patterns:
    - Static literal Tailwind utility token maps (`CHROME_TOKENS`) to guarantee Tailwind 3.4 static purging
    - Defensive nullish theme fallback (`getCourtPalette`, `getChromeTokens`, `getOfflinePillClass`)
    - Single-source plain-language zone labeling with `Language` parameter hook for future i18n

key-files:
  created:
    - frontend/src/utils/zoneLabels.ts
    - frontend/src/utils/zoneLabels.test.ts
    - frontend/src/utils/themeTokens.ts
    - frontend/src/utils/themeTokens.test.ts
  modified:
    - frontend/index.html
    - frontend/vite.config.ts

key-decisions:
  - "Used static literal Tailwind utility strings in themeTokens.ts rather than dynamic class interpolation so production builds preserve all Warm-Neutral Light and Matte Slate chrome classes"
  - "Added _language: Language = 'en' parameter to getZoneLabelParts and getZoneLabel so Phase 16 can plug in EN/ID/MS/TH dictionaries without changing caller signatures"
  - "Aligned static PWA theme-color metadata (index.html and VitePWA manifest) to #0D6E5B to match the BWF emerald-teal tournament mat"

patterns-established:
  - "Zone Labels: Import getZoneLabelParts (SVG two-line) or getZoneLabel (inline badge) from utils/zoneLabels.ts instead of hardcoding Zone 1-9 strings"
  - "Theme Tokens: Import getCourtPalette, getChromeTokens, and getOfflinePillClass from utils/themeTokens.ts for defensive Green/Dark theming with zero #FACC15 neon-yellow accents"

requirements-completed:
  - COURT-01
  - COURT-02

duration: 4 min
completed: 2026-12-04
---

# Phase 15 Plan 01: Shared Zone Labels, BWF Theme Tokens & PWA Theme-Color Summary

**Zero-dependency plain-language Zone 1-9 label helper (`zoneLabels.ts`), dual-theme BWF Broadcast Arena / Night-Arena Deep Emerald court & chrome token module (`themeTokens.ts`) with full Vitest coverage, and `#0D6E5B` PWA theme-color alignment.**

## Performance

- **Duration:** 4 min
- **Started:** 2026-12-04T00:51:33Z
- **Completed:** 2026-12-04T00:55:00Z
- **Tasks:** 2
- **Files modified:** 6 (4 created, 2 modified)

## Accomplishments
- Created `frontend/src/utils/zoneLabels.ts` exporting `ZoneLabelEntry`, `getZoneLabelParts()`, and `getZoneLabel()` mapping Zones 1-9 in `discretizeZone()` row-major order (`Front Left` through `Back Right`) with defensive `Number.isFinite` + `Math.trunc` handling and `'Out of Bounds'` fallback (`D-06`, `D-08`).
- Added Wave 0 unit test suite `frontend/src/utils/zoneLabels.test.ts` covering all 9 zones, out-of-range/non-finite/fractional inputs, and all 4 supported `Language` codes.
- Created `frontend/src/utils/themeTokens.ts` exporting `CourtPalette`, `ChromeTokens`, `COURT_PALETTE`, `CHROME_TOKENS`, `getCourtPalette()`, `getChromeTokens()`, and `getOfflinePillClass()` for BWF Broadcast Arena (`green`) and Night-Arena Deep Emerald (`dark`) palettes with Warm-Neutral Light vs Matte Broadcast Slate chrome and zero `#FACC15` neon-yellow accents (`D-01`, `D-02`, `D-10`, `D-12`, `D-13`).
- Added unit test suite `frontend/src/utils/themeTokens.test.ts` verifying palette hex tokens, defensive fallback for unknown/corrupted themes, absence of `#FACC15`, and theme-aware offline status pill contrast classes.
- Updated `frontend/index.html` (`<meta name="theme-color">`) and `frontend/vite.config.ts` (VitePWA `manifest.theme_color`) to `#0D6E5B`.

## Task Commits

Each task was committed atomically:

1. **Task 1: Create shared plain-language zone label helper and Wave 0 unit tests** - `ed142f7` (feat)
2. **Task 2: Create dual-theme BWF court & chrome token module, unit tests, and update PWA theme-color** - `4eb467d` (feat)

## Files Created/Modified
- `frontend/src/utils/zoneLabels.ts` - Shared Zone 1-9 plain-language label lookup with defensive input validation and Phase 16 `Language` hook
- `frontend/src/utils/zoneLabels.test.ts` - Wave 0 unit tests for `getZoneLabelParts` and `getZoneLabel` (3 tests)
- `frontend/src/utils/themeTokens.ts` - BWF court SVG palettes, Light/Dark chrome Tailwind tokens, and theme-aware offline status pill helper
- `frontend/src/utils/themeTokens.test.ts` - Unit tests for palette hexes, defensive fallback, zero `#FACC15`, and status pill contrast (5 tests)
- `frontend/index.html` - Updated `<meta name="theme-color">` from `#1B6B3A` to `#0D6E5B`
- `frontend/vite.config.ts` - Updated VitePWA manifest `theme_color` from `#1B6B3A` to `#0D6E5B`

## Decisions Made
None - followed plan as specified.

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered
None.

## Verification
- `cd frontend && npx vitest run src/utils/zoneLabels.test.ts src/utils/themeTokens.test.ts`: 2 test files passed, 8/8 tests passed.
- `cd frontend && npm run test -- --run`: 28 test files passed, 127/127 tests passed.
- `cd frontend && npx tsc --noEmit`: exited 0 with zero TypeScript errors.
- Static checks: zero `#FACC15` occurrences in `frontend/src/utils/themeTokens.ts`; `#0D6E5B` present in `frontend/index.html` and `frontend/vite.config.ts`.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness
- Wave 1 foundational contracts (`zoneLabels.ts`, `themeTokens.ts`) are verified and green.
- Ready for Wave 2 plans (`15-02` CourtCanvas BWF redesign and `15-03` primary coaching chrome theming) to execute in parallel.

## Self-Check: PASSED

---
*Phase: 15-authentic-bwf-tournament-court-visual-redesign*
*Completed: 2026-12-04*
