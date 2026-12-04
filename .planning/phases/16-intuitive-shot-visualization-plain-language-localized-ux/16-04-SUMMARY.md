---
phase: 16-intuitive-shot-visualization-plain-language-localized-ux
plan: 04
subsystem: ui
tags: [react, typescript, i18n, localization, tailwind, vitest, ux]

# Dependency graph
requires:
  - phase: 16-intuitive-shot-visualization-plain-language-localized-ux
    provides: Zero-dependency EN/ID/MS/TH dictionary (`translations.ts`), localized 9-zone labels, and structured `DifferentialMeta` from Plan 16-01
provides:
  - Localized 360px-safe country playstyle pills (`All`, `Indonesia`, `Malaysia`, `Thailand` + natural ID/MS/TH equivalents) in `TopCornerControls`
  - Localized Voice Cue / Visual Cue badge labels across EN/ID/MS/TH in `AudioCueBanner`
  - Localized plain-language metrics (`Pro Pick XX%`, `Win XX%`), stroke names, empty state, and `formatDifferentialBadge` integration in `CoachingPeekBar`
  - Natural grassroots badminton stroke names and localized sheet headers in `RadialStrokeWheel`
  - Prominent top-of-drawer 4-language switcher and 100% jargon-free localized copy across EN/ID/MS/TH in `SettingsDrawer`
affects: [16-05, 18-automated-mobile-qa]

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "All primary chrome components accept `language?: Language` (defaulting to `'en'`) and resolve visible copy, ARIA labels, and status pills via `frontend/src/i18n/translations.ts`."
    - "Preserved all existing `data-testid` contracts (`persona-pill-Neutral|INA|MAS|THA`, `stroke-option-{code}`, `candidate-card-{rank}`, `settings-drawer-panel`, `score-steppers-grid`, `voice-status-pill`, etc.) while replacing raw codes and jargon."

key-files:
  created: []
  modified:
    - frontend/src/components/TopCornerControls.tsx
    - frontend/src/components/TopCornerControls.test.tsx
    - frontend/src/components/AudioCueBanner.tsx
    - frontend/src/components/AudioCueBanner.test.tsx
    - frontend/src/components/CoachingPeekBar.tsx
    - frontend/src/components/CoachingPeekBar.test.tsx
    - frontend/src/components/RadialStrokeWheel.tsx
    - frontend/src/components/RadialStrokeWheel.test.tsx
    - frontend/src/components/SettingsDrawer.tsx
    - frontend/src/components/SettingsDrawer.test.tsx

key-decisions:
  - "Added `data-testid=\"language-selector-section\"` to SettingsDrawer's promoted top language block to make DOM-order verification explicit in Vitest."
  - "Removed `capitalize` CSS utility from localized stroke name elements in CoachingPeekBar and SettingsDrawer so multi-word and Thai translations render verbatim."

patterns-established:
  - "Header playstyle pills use `getLocalizedPersonaName(item, language, { compact: true })` with `whitespace-nowrap px-2 sm:px-3` to fit 360px mobile viewports cleanly."
  - "CoachingPeekBar prefers `formatDifferentialBadge(recommendation.differential_meta, language)` with fallback to `recommendation.differential_badge`."

requirements-completed: [UX-03]

# Metrics
duration: 7 min
completed: 2026-12-04
---

# Phase 16 Plan 04: Primary UI Chrome Localization & Jargon Eradication Summary

**4-language (`EN`, `ID`, `MS`, `TH`) grassroots localization and complete developer-jargon removal across `TopCornerControls`, `AudioCueBanner`, `CoachingPeekBar`, `RadialStrokeWheel`, and `SettingsDrawer`**

## Performance

- **Duration:** 7 min
- **Started:** 2026-12-04T02:34:03Z
- **Completed:** 2026-12-04T02:41:00Z
- **Tasks:** 3
- **Files modified:** 10

## Accomplishments
- Replaced raw `Neutral`/`INA`/`MAS`/`THA` header buttons in `TopCornerControls` with 360px-safe localized country playstyle labels (`All`, `Indonesia`, `Malaysia`, `Thailand`, compact Thai labels `ทั้งหมด`/`อินโดฯ`/`มาเลย์`/`ไทย`) while preserving `persona-pill-*` test IDs, and localized `AudioCueBanner` Voice/Visual Cue badges across all 4 languages.
- Updated `CoachingPeekBar` to display localized grassroots stroke names, `Pro Pick XX%` + `Win XX%` metrics, localized differential badges via `formatDifferentialBadge`, localized empty state, and localized status/warning pills; updated `RadialStrokeWheel` to render natural grassroots stroke names (`Smes`, `Dropshot`, `Netting`, `Smesy`, `Jaring`, `ตบ`, `หยอด`, `หน้าเน็ต`) and localized sheet headers.
- Promoted the 4-language switcher (`EN`/`ID`/`MS`/`TH`) to the top of `SettingsDrawer` (above score steppers) and eliminated every forbidden jargon string (`Acting Score`, `Ball Round`, `DLT`, `homography`, `TTS`, `Tier-2`, `PII`, `(v2`, `(v2 Preview)`) across all 4 languages.

## Task Commits

Each task was committed atomically:

1. **Task 1: Localize TopCornerControls country playstyle pills and AudioCueBanner badges** - `1cc98eb` (feat)
2. **Task 2: Localize CoachingPeekBar metrics/badges and RadialStrokeWheel grassroots stroke names** - `2621aea` (feat)
3. **Task 3: Eradicate jargon and localize SettingsDrawer with prominent top language switcher** - `5cfbc73` (feat)

## Files Created/Modified
- `frontend/src/components/TopCornerControls.tsx` - Added optional `language` prop, localized compact country playstyle pills, localized ARIA labels and status-dot tooltip.
- `frontend/src/components/TopCornerControls.test.tsx` - Verified EN/ID/TH localized country names, 360px-safe pill classes, and preserved `persona-pill-*` test IDs.
- `frontend/src/components/AudioCueBanner.tsx` - Added optional `language` prop and localized Voice Cue / Visual Cue badge text.
- `frontend/src/components/AudioCueBanner.test.tsx` - Added 4-language badge localization assertions.
- `frontend/src/components/CoachingPeekBar.tsx` - Wired `t()`, `getLocalizedStrokeName()`, `formatDifferentialBadge()`, and `getOfflineStatusLabel()` across collapsed bar, empty state, and expanded drawer.
- `frontend/src/components/CoachingPeekBar.test.tsx` - Verified `Pro Pick` / `Win` metrics, localized differential badges, localized stroke names, and localized empty state across EN/ID/MS/TH.
- `frontend/src/components/RadialStrokeWheel.tsx` - Added optional `language` prop, localized header/ARIA labels, and natural grassroots stroke names.
- `frontend/src/components/RadialStrokeWheel.test.tsx` - Verified natural grassroots stroke names in ID/MS/TH while preserving `stroke-option-*` test IDs.
- `frontend/src/components/SettingsDrawer.tsx` - Promoted language selector above score steppers and localized all labels, controls, `<select>` options, status badges, and reset confirmation with zero jargon.
- `frontend/src/components/SettingsDrawer.test.tsx` - Verified top language switcher placement, zero forbidden jargon across all 4 languages, plain-language labels, and localized incoming shot options.

## Verification Results

- `cd frontend && npx vitest run src/components/TopCornerControls.test.tsx src/components/AudioCueBanner.test.tsx src/components/CoachingPeekBar.test.tsx src/components/RadialStrokeWheel.test.tsx src/components/SettingsDrawer.test.tsx` → **5 test files passed, 31/31 tests passed**
- `cd frontend && npx tsc --noEmit` → **0 errors**
- `rg -n 'Acting Score|Ball Round|DLT|homography|TTS|Tier-2|PII|\(v2' frontend/src/components/SettingsDrawer.tsx` → **0 matches**

## Decisions Made
None - followed plan as specified.

## Deviations from Plan
None - plan executed exactly as written.

## Issues Encountered
None.

## User Setup Required
None - no external service configuration required.

## Next Phase Readiness
- All 5 primary chrome components (`TopCornerControls`, `AudioCueBanner`, `CoachingPeekBar`, `RadialStrokeWheel`, `SettingsDrawer`) accept `language` and render 100% localized plain-language copy across `EN`, `ID`, `MS`, and `TH`.
- Ready for Plan 16-05 (`App.tsx` wiring of `board.language` into `TopCornerControls`, `RadialStrokeWheel`, `AudioCueBanner`, and modals).

## Self-Check: PASSED

---
*Phase: 16-intuitive-shot-visualization-plain-language-localized-ux*
*Completed: 2026-12-04*
