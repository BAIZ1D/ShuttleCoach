---
phase: 16-intuitive-shot-visualization-plain-language-localized-ux
plan: 01
subsystem: ui
tags: [i18n, typescript, localization, vitest, zero-dependency, plain-language]

# Dependency graph
requires:
  - phase: 15-authentic-bwf-tournament-court-visual-redesign
    provides: Plain-language 9-zone court label contract (`zoneLabels.ts`) and BWF theme tokens
provides:
  - Zero-dependency 4-language TypeScript i18n dictionary (`EN`, `ID`, `MS`, `TH`) with compile-time 100% key parity
  - Natural grassroots badminton stroke names (codes `0..10`), localized country playstyle labels (full + compact Thai header variants), and offline status label helpers
  - Localized 9-zone far-court labels and out-of-bounds fallbacks across `EN`, `ID`, `MS`, and `TH`
  - Structured `DifferentialMeta` contract on `TacticalRecommendation` with plain-language `differential_badge` output in both `mockPredictor.ts` and `onnxFeatures.ts`
affects: [16-02, 16-03, 16-04, 16-05, 18-automated-mobile-qa]

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "Zero-dependency typed dictionary (`Record<Language, Record<TranslationKey, string>>`) enforcing 100% key parity across EN/ID/MS/TH at compile time"
    - "Safe runtime fallback to English (`resolveLanguage`) for tampered/invalid `localStorage` language codes"
    - "Structured `DifferentialMeta` emitted by predictors alongside plain-language `differential_badge` for localized UI rendering"

key-files:
  created:
    - frontend/src/i18n/translations.ts
    - frontend/src/i18n/translations.test.ts
  modified:
    - frontend/src/utils/zoneLabels.ts
    - frontend/src/utils/zoneLabels.test.ts
    - frontend/src/types/tactical.ts
    - frontend/src/engine/mockPredictor.ts
    - frontend/src/engine/mockPredictor.test.ts
    - frontend/src/engine/onnxFeatures.ts
    - frontend/src/engine/onnxFeatures.test.ts
    - frontend/src/hooks/useOfflineStatus.ts

key-decisions:
  - "Defined `DifferentialBadgeMeta` structurally matching `DifferentialMeta` so `translations.ts` stays cleanly decoupled and type-checks independently across tasks."
  - "Used single-line Thai 9-zone labels (`line2: ''`) and single-line `Tengah` for ID/MS center zone so SVG `<tspan>` centering avoids vertical diacritic collisions."

patterns-established:
  - "All UI copy, stroke names, persona names, zone labels, and status pills resolve via `frontend/src/i18n/translations.ts` and `frontend/src/utils/zoneLabels.ts` with `language = 'en'` default."
  - "Engine predictors never emit raw `INA`/`MAS`/`THA` codes or `Tactical DNA` strings in `differential_badge`."

requirements-completed: [UX-03]

# Metrics
duration: 6 min
completed: 2026-12-04
---

# Phase 16 Plan 01: 4-Language Localization Foundation & Predictor Jargon Removal Summary

**Zero-dependency EN/ID/MS/TH TypeScript dictionary, localized 9-zone court labels, and structured `DifferentialMeta` replacing raw country codes and ML jargon across both tactical predictors**

## Performance

- **Duration:** 6 min
- **Started:** 2026-12-04T02:25:07Z
- **Completed:** 2026-12-04T02:31:00Z
- **Tasks:** 3
- **Files modified:** 10 (2 created, 8 modified)

## Accomplishments
- Built `frontend/src/i18n/translations.ts` with 100% compile-time key parity across `EN`, `ID`, `MS`, and `TH`, natural grassroots stroke names (`0..10`), localized country playstyles (including compact Thai header variants for `360px` viewports), differential badge formatting, offline status labels, and safe English fallback.
- Extended `frontend/src/utils/zoneLabels.ts` with full 4-language 9-zone court labels and localized out-of-bounds fallbacks, using single-line Thai labels to prevent SVG diacritic collisions.
- Added `DifferentialMeta` to `frontend/src/types/tactical.ts`, updated `mockPredictor.ts` and `onnxFeatures.ts` to populate `differential_meta` and emit plain-language `differential_badge` strings without `INA`/`MAS`/`THA` or `Tactical DNA`, and replaced `Warming AI…`/`Preview Engine` in `useOfflineStatus.ts` with `Loading Coach…`/`Quick Coach`.

## Task Commits

Each task was committed atomically:

1. **Task 1: Create zero-dependency 4-language dictionary and unit tests** - `828a8b0` (feat)
2. **Task 2: Extend zoneLabels.ts with ID, MS, and TH 9-zone translations** - `6668efb` (feat)
3. **Task 3: Add structured DifferentialMeta and remove raw INA/MAS/THA jargon from predictors** - `0292b56` (feat)

## Files Created/Modified
- `frontend/src/i18n/translations.ts` - Zero-dependency 4-language dictionary (`t`, `getLocalizedStrokeName`, `getLocalizedPersonaName`, `formatDifferentialBadge`, `getOfflineStatusLabel`, `TranslationKey`).
- `frontend/src/i18n/translations.test.ts` - 7 unit tests verifying 4-language key parity, zero forbidden jargon, stroke/persona/badge/status localization, and safe fallback/interpolation.
- `frontend/src/utils/zoneLabels.ts` - 4-language 9-zone court labels and out-of-bounds fallback.
- `frontend/src/utils/zoneLabels.test.ts` - 4 unit tests covering EN/ID/MS/TH zones, single-line Thai labels, and invalid/out-of-bounds guards.
- `frontend/src/types/tactical.ts` - Exported `DifferentialMeta` interface and optional `differential_meta` field on `TacticalRecommendation`.
- `frontend/src/engine/mockPredictor.ts` - Replaced raw `INA`/`MAS`/`THA` badge strings with `PERSONA_DIFFERENTIAL_META` and `formatDifferentialBadge`.
- `frontend/src/engine/mockPredictor.test.ts` - Verified `differential_meta` and plain-language `differential_badge` with zero jargon.
- `frontend/src/engine/onnxFeatures.ts` - Populated `differential_meta` and formatted `differential_badge` via `formatDifferentialBadge`, removing `Tactical DNA`.
- `frontend/src/engine/onnxFeatures.test.ts` - Updated recommendation assertion to verify `differential_meta` and plain-language `differential_badge`.
- `frontend/src/hooks/useOfflineStatus.ts` - Updated default English status labels to `Loading Coach…` and `Quick Coach`.

## Verification Results

- `cd frontend && npx vitest run src/i18n/translations.test.ts src/utils/zoneLabels.test.ts src/engine/mockPredictor.test.ts src/engine/onnxFeatures.test.ts` → **4 test files passed, 25/25 tests passed**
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
- `translations.ts`, `zoneLabels.ts`, `DifferentialMeta`, and updated predictors are ready for Wave 2 UI wiring (`16-03`, `16-04`, `16-05`).
- Note: Existing component tests (`SettingsDrawer.test.tsx`, `CoachingPeekBar.test.tsx`) that assert legacy English strings (`Preview Engine`, `Warming AI…`, `+15% Net Shot under INA`) will be updated in their respective Phase 16 UI plans.

## Self-Check: PASSED

---
*Phase: 16-intuitive-shot-visualization-plain-language-localized-ux*
*Completed: 2026-12-04*
