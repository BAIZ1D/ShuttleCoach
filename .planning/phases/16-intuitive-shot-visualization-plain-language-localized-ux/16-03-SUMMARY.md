---
phase: 16-intuitive-shot-visualization-plain-language-localized-ux
plan: 03
subsystem: ui
tags: [svg, react, typescript, localization, court-overlay, court-canvas, vitest]

# Dependency graph
requires:
  - phase: 16-intuitive-shot-visualization-plain-language-localized-ux
    provides: 4-language i18n dictionary (`translations.ts`), localized 9-zone labels (`zoneLabels.ts`), and pure SVG incoming/pill layout math (`bezierPath.ts`) from Plans 16-01 & 16-02
provides:
  - Cobalt dashed incoming shot arrow (`#38BDF8`, `Opp -> Shuttle/Me`) with trimmed arrowhead and non-interactive localized midpoint pill hidden during Serve Start (`code === 10`)
  - Confidence-colored arrowheads on all 3 return arrows, static landing rings on inactive options, and tappable localized `#N Shot · XX%` pill badges with clamping and overlap separation
  - Localized 9-zone court labels (with centered single-line `<tspan dy="0">` for Thai and ID/MS center zone) and localized `Me`/`Opp` puck labels across EN, ID, MS, and TH
affects: [16-04, 16-05, 18-automated-mobile-qa]

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "Render inactive arrows/rings/pills before active elements so active trajectory and pill badges are never occluded"
    - "Isolate SVG pill selection from court drag handlers using `onPointerDown={(e) => e.stopPropagation()}` + keyboard `Enter`/`Space` handling (T-16-06)"
    - "Conditionally render a single centered `<tspan dy=\"0\">` when `line2 === ''` so Thai and ID/MS center zone labels sit centered without vertical offset"

key-files:
  created: []
  modified:
    - frontend/src/components/CourtOverlay.tsx
    - frontend/src/components/CourtOverlay.test.tsx
    - frontend/src/components/CourtCanvas.tsx
    - frontend/src/components/CourtCanvas.test.tsx

key-decisions:
  - "Passed `orderedCandidateMeta` (inactive first, active last) directly to `computeReturnPillLayouts` so active pills receive collision-resolution priority while rendering topmost in SVG paint order."
  - "Used `#4ADE80` / `#FBBF24` / `#FB923C` accent fills for active pill percentages while keeping inactive pill text `#F1F5F9` for clear visual hierarchy on the emerald court mat."

patterns-established:
  - "All SVG text in `CourtOverlay` and `CourtCanvas` renders strictly as React text children (`<text>` / `<tspan>`) with localized strings from `translations.ts` and `zoneLabels.ts` (T-16-05)."

requirements-completed: [UX-01, UX-02, UX-03]

# Metrics
duration: 5 min
completed: 2026-12-04
---

# Phase 16 Plan 03: On-Court Incoming Shot Arrow, Numbered Return Pills & 4-Language Court Labels Summary

**Cobalt incoming opponent shot arc with localized midpoint pill, arrowheads and tappable `#1`/`#2`/`#3` win-percentage pill badges on all 3 returns, and 4-language 9-zone & Me/Opp puck labels on the BWF court**

## Performance

- **Duration:** 5 min
- **Started:** 2026-12-04T02:33:56Z
- **Completed:** 2026-12-04T02:38:30Z
- **Tasks:** 2
- **Files modified:** 4

## Accomplishments
- Upgraded `CourtOverlay.tsx` with `#38BDF8` dashed curved incoming shot arrow (`incoming-shot-arrow`) and non-interactive cobalt midpoint pill (`incoming-shot-label` displaying `↓ {LocalizedStrokeName}`), hidden during Serve Start (`incomingStrokeCode === 10`).
- Added confidence-colored `markerEnd` arrowheads to all 3 return arrows, static landing rings (`target-ring-{rank}`) on inactive candidates, and accessible tappable return pill badges (`return-pill-{rank}` formatted `#N {LocalizedStrokeName} · {XX}%`) using `computeReturnPillLayouts` with pointerDown propagation stopped so pucks are never dragged.
- Localized `CourtCanvas.tsx` 9-zone labels (with single-line `<tspan dy="0">` centering for `Tengah` in ID/MS and all 9 Thai zones), court `aria-label`, and `Me`/`Opp` puck labels across `EN`, `ID`, `MS`, and `TH`.

## Task Commits

Each task was committed atomically:

1. **Task 1: Upgrade CourtOverlay with incoming shot arrow, arrowheads on all 3 returns, static rings, and tappable pill badges** - `52d2aa4` (feat)
2. **Task 2: Localize CourtCanvas 9-zone labels and Me/Opp puck labels across 4 languages** - `40770a3` (feat)

## Files Created/Modified
- `frontend/src/components/CourtOverlay.tsx` - Added incoming shot arrow + midpoint pill (`UX-01`), arrowheads on all 3 returns, static inactive landing rings, and tappable localized `#1`/`#2`/`#3` return pill badges (`UX-02`).
- `frontend/src/components/CourtOverlay.test.tsx` - Preserved 3 existing tests and added 5 unit tests covering incoming arrow/pill in EN & ID, Serve Start hiding, all-3 arrowheads & static rings, localized pill rendering (EN/ID/TH), and click/keyboard selection with pointerDown isolation.
- `frontend/src/components/CourtCanvas.tsx` - Added optional `language?: Language` prop, localized 9-zone labels with single-line `<tspan dy="0">` centering, localized court `aria-label`, and localized `Me`/`Opp` puck text (`UX-03`).
- `frontend/src/components/CourtCanvas.test.tsx` - Preserved all 6 existing BWF court tests (updating court `aria-label` matcher to `t('court.ariaLabel', 'en')`) and added ID and TH localization + single-line `<tspan>` unit tests.

## Verification Results

- `cd frontend && npx vitest run src/components/CourtOverlay.test.tsx src/components/CourtCanvas.test.tsx` → **2 test files passed, 16/16 tests passed**
- `cd frontend && npx tsc --noEmit` → **0 errors**

## Decisions Made
None - followed plan as specified.

## Deviations from Plan
None - plan executed exactly as written.

## Issues Encountered
None.

## User Setup Required
None - no external service configuration required.

## Next Phase Readiness
- `CourtOverlay` and `CourtCanvas` now expose `opponentX`, `opponentY`, `incomingStrokeCode`, and `language` props ready to be wired by `App.tsx` in Plan 16-05.

## Self-Check: PASSED

---
*Phase: 16-intuitive-shot-visualization-plain-language-localized-ux*
*Completed: 2026-12-04*
