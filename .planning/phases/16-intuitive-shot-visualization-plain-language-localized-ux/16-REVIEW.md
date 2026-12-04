---
phase: 16-intuitive-shot-visualization-plain-language-localized-ux
reviewed: 2026-12-04T02:57:00Z
depth: standard
files_reviewed: 19
files_reviewed_list:
  - frontend/src/i18n/translations.ts
  - frontend/src/utils/zoneLabels.ts
  - frontend/src/types/tactical.ts
  - frontend/src/engine/mockPredictor.ts
  - frontend/src/engine/onnxFeatures.ts
  - frontend/src/hooks/useOfflineStatus.ts
  - frontend/src/utils/bezierPath.ts
  - frontend/src/components/CourtOverlay.tsx
  - frontend/src/components/CourtCanvas.tsx
  - frontend/src/components/TopCornerControls.tsx
  - frontend/src/components/AudioCueBanner.tsx
  - frontend/src/components/CoachingPeekBar.tsx
  - frontend/src/components/RadialStrokeWheel.tsx
  - frontend/src/components/SettingsDrawer.tsx
  - frontend/src/components/CourtCalibrationModal.tsx
  - frontend/src/components/LiveCameraModal.tsx
  - frontend/src/components/VideoAnalysisModal.tsx
  - frontend/src/components/DrillPlanModal.tsx
  - frontend/src/App.tsx
findings:
  critical: 0
  warning: 6
  info: 3
  total: 9
status: issues_found
---

# Phase 16: Code Review Report

**Reviewed:** 2026-12-04T02:57:00Z
**Depth:** standard
**Files Reviewed:** 19
**Status:** issues_found

## Summary

Reviewed all 19 non-test source files created or modified across Phase 16 plans 16-01 through 16-05 (plus cross-referenced called modules `homography.ts`, `drillGenerator.ts`, and `useTacticalBoard.ts`). No critical security, crash, or data-loss defects were found, and the zero-dependency 4-language dictionary (`EN`, `ID`, `MS`, `TH`), pure Bezier/pill layout math, incoming shot arrow, and primary jargon eradication are well-structured.

Six warnings and three info items were identified:
- **Localization & jargon leaks in edge paths:** `DrillPlanModal` renders untranslated English weekly focus titles and recovery cues from `drillGenerator.ts`, `CourtCalibrationModal` surfaces raw English geometry validation text (`"collinear"`) from `validateCalibrationQuad`, and `CourtOverlay` has a hardcoded English `Rank N:` `aria-label` on trajectory paths.
- **Visual clipping edge case:** The incoming shot pill in `CourtOverlay` centers directly on `midpoint.x` without clamping by `pillWidth / 2`, allowing long localized stroke names (`↓ Servis Panjang`) to clip outside the SVG viewBox near sidelines.
- **Accessibility & touch targets:** `CoachingPeekBar` leaves a focusable `<button>` inside an `aria-hidden="true"` section when expanded, and several secondary modal/drawer buttons (`Try Again`, `Court Line Setup`, `Refresh`) use `min-h-[36px]` below the 44px mobile touch-target floor.

## Narrative Findings (AI reviewer)

### Warnings

#### WR-01: Untranslated English `focusTitle` and `recoveryCue` in `DrillPlanModal` for ID, MS, and TH

**File:** `frontend/src/components/DrillPlanModal.tsx:149-151` and `frontend/src/components/DrillPlanModal.tsx:176-178` (sourced from `frontend/src/drills/drillGenerator.ts:46-58`)
**Issue:** `DrillPlanModal` passes `{ weeks, language }` to `generateDrillPlan`, which localizes `audioCallout` but returns hardcoded English arrays for `weekPlan.focusTitle` (e.g., `"Base Footwork & Split-Step"`) and `session.recoveryCue` (e.g., `"Split-step on contact, recover smoothly to T-point."`). When a grassroots user switches to `ID`, `MS`, or `TH`, every weekly drill card displays mixed English and local-language copy.
**Fix:** Localize `WEEK_FOCUS_TITLES` and `PROGRESSIVE_RECOVERY_CUES` across `en`, `id`, `ms`, and `th` inside `frontend/src/drills/drillGenerator.ts` (or map week index `1..4` through `translations.ts`):
```ts
const WEEK_FOCUS_TITLES: Record<Language, readonly string[]> = {
  en: ['Base Footwork & Split-Step', 'Controlled Multi-Shuttle Placement', ...],
  id: ['Langkah Dasar & Split-Step', 'Penempatan Kok Terkontrol', ...],
  ms: ['Gerak Kaki Asas & Split-Step', 'Penempatan Bulu Tangkis Terkawal', ...],
  th: ['ก้าวเท้าพื้นฐานและสปลิตสเต็ป', 'การวางลูกหลายลูกอย่างแม่นยำ', ...],
};
```

#### WR-02: Untranslated English and technical (`"collinear"`) quad validation errors in `CourtCalibrationModal`

**File:** `frontend/src/components/CourtCalibrationModal.tsx:131-134`
**Issue:** While `solveHomographyDLT` failures on line 141 are mapped to the localized plain-language string `t('calibration.accuracyCheck', language)`, `validateCalibrationQuad(corners)` failures return `quad.reason` verbatim from `frontend/src/perception/homography.ts:88-125`. Those strings are English-only and contain mathematical terminology (`"Corners are too close or collinear..."`, `"non-finite coordinates"`), leaking jargon and breaking localization in `ID`, `MS`, and `TH`.
**Fix:** Return a structured error code from `validateCalibrationQuad` (or map `!quad.valid` in `CourtCalibrationModal.tsx` to localized plain-language copy):
```ts
const quad = validateCalibrationQuad(corners);
if (!quad.valid) {
  return { solved: null, error: t('calibration.accuracyCheck', language) };
}
```

#### WR-03: Incoming shot midpoint pill can clip outside the SVG viewBox near court sidelines

**File:** `frontend/src/components/CourtOverlay.tsx:248-257` (with `frontend/src/utils/bezierPath.ts:9-12`)
**Issue:** `buildIncomingTrajectory` clamps `midpoint.x` to `[-70, 588]`, which does not account for `incomingShot.pillWidth / 2` (60 to 160 SVG units). When `Opp` and `Me` are positioned near the left or right sideline (`x ≈ 0` or `518`) or run-off, `midpoint.x - pillWidth / 2` can fall below `-100` or exceed `618` (e.g., `↓ Servis Panjang` has width ~228, extending to `x = -114` at the left sideline), clipping the pill off-screen.
**Fix:** Clamp the incoming pill's center X/Y using `pillWidth / 2` and `pillHeight / 2` inside `CourtOverlay.tsx` (matching `computeReturnPillLayouts`'s `[-86, 604] × [-84, 1424]` bounds):
```ts
const clampedMidX = Math.min(
  Math.max(geometry.midpoint.x, -86 + pillWidth / 2),
  604 - pillWidth / 2
);
const clampedMidY = Math.min(
  Math.max(geometry.midpoint.y, -84 + pillHeight / 2),
  1424 - pillHeight / 2
);
```

#### WR-04: Hardcoded English `aria-label` on return trajectory arrow paths in `CourtOverlay`

**File:** `frontend/src/components/CourtOverlay.tsx:306`
**Issue:** Return trajectory `<path>` elements use ``aria-label={`Rank ${candidate.rank}: ${strokeLabel}`}``, leaving the English word `"Rank"` untranslated in `ID`, `MS`, and `TH` even though `incoming-shot-arrow` (`:234`) and `return-pill-${candidate.rank}` (`:430`) both use localized `t(...)` strings.
**Fix:** Reuse `t('court.returnPillAria', language, { rank: candidate.rank, stroke: strokeLabel, pct: Math.round(candidate.win_prob * 100) })` or add a dedicated localized `court.trajectoryArrowAria` key in `translations.ts`.

#### WR-05: Focusable `<button>` remains keyboard-tabbable inside `aria-hidden="true"` collapsed bar in `CoachingPeekBar`

**File:** `frontend/src/components/CoachingPeekBar.tsx:154-181`
**Issue:** When `isExpanded` is `true`, the Row 4 `<section data-testid="coaching-peek-bar">` sets `aria-hidden="true"`, but its child `<button>` (`renderPeekHeaderButton(false)`) remains focusable via keyboard Tab without `tabIndex={-1}` or `disabled`. This violates WAI-ARIA (`aria-hidden-focus`) and traps assistive technology users on an invisible duplicate toggle behind the scrim.
**Fix:** Pass `hiddenFromAssistiveTech` into `renderPeekHeaderButton` (or add `tabIndex={isExpanded ? -1 : undefined}` and `disabled={isExpanded}`) on the collapsed bar button while the expanded overlay sheet is open.

#### WR-06: Sub-44px mobile touch targets on interactive buttons

**File:** `frontend/src/components/LiveCameraModal.tsx:263, 357, 396, 418`, `frontend/src/components/SettingsDrawer.tsx:169`, `frontend/src/components/TopCornerControls.tsx:54`, `frontend/src/components/VideoAnalysisModal.tsx:361`
**Issue:** Several mobile interactive controls fall below the 44px minimum touch-target height:
- `LiveCameraModal.tsx:357` (`Try Again` button in the newly localized camera fallback banner): `min-h-[36px]`
- `LiveCameraModal.tsx:263` (`Court Line Setup` button): `min-h-[36px]`
- `SettingsDrawer.tsx:169` (`Refresh` update button): `min-h-[36px]`
- `LiveCameraModal.tsx:396, 418` (Voice toggle / `Test Voice`), `TopCornerControls.tsx:54` (country playstyle pills), and `VideoAnalysisModal.tsx:361` (`file:min-h-[40px]`): `min-h-[40px]`
**Fix:** Bump the `min-h-[36px]` buttons to at least `min-h-[44px]` (or `min-h-[48px]` to match sibling controls in the same modals/drawer), and increase the `min-h-[40px]` controls to `min-h-[44px]` where layout height permits.

---

### Info

#### IN-01: Unused and duplicated i18n keys between `translations.ts` and modal-local copy tables

**File:** `frontend/src/i18n/translations.ts:124, 128-131, 137-140, 144, 147-148, 150-152, 167, 169, 172, 186-189` and `frontend/src/components/LiveCameraModal.tsx:53-60, 265, 412`
**Issue:** Several keys defined in `translations.ts` (`calibration.accuracyGood`, `calibration.useCamera`, `calibration.uploadPhoto`, `calibration.cameraError`, `camera.statusRunning`, `camera.statusStopped`, `camera.statusCalibrated`, `camera.statusUncalibrated`, `camera.courtLineSetup`, `camera.drillMode`, `camera.rallyMode`, `camera.voiceReady`, `camera.voiceOff`, `camera.radarTitle`, `video.sampleModeBadge`, `video.noEvents`, `video.resetVideo`, `drills.emptyWeakness`, `drills.focusLabel`, `drills.targetZoneLabel`) are unused by any component, while `LiveCameraModal.tsx` duplicates `Camera Paused` and `Tracking Live` inside `LOCAL_CAMERA_COPY.statusLabels` and references `settings.courtLineSetup` / `settings.voiceReady` instead of `camera.*`.
**Fix:** Either wire `LiveCameraModal.tsx` to `t('camera.statusRunning', language)` / `t('camera.statusStopped', language)` and prune unused keys from `translations.ts` to keep the main-shell dictionary lean and prevent copy drift.

#### IN-02: `in` operator in `resolveLanguage` matches `Object.prototype` keys

**File:** `frontend/src/i18n/translations.ts:844-849` and `frontend/src/utils/zoneLabels.ts:65-70`
**Issue:** `resolveLanguage` checks `language && language in TRANSLATIONS` (and `language in ZONE_LABELS`). If a tampered `localStorage` value were `"toString"` or `"constructor"`, the `in` operator would evaluate to `true` and bypass the `'en'` fallback.
**Fix:** Use `Object.prototype.hasOwnProperty.call(TRANSLATIONS, language)` (or a `ReadonlySet<string>(['en', 'id', 'ms', 'th'])`).

#### IN-03: Modal dialogs lack `Escape` key dismissal and `onnxFeatures.ts` assumes non-empty `hydrated` array

**File:** `frontend/src/components/SettingsDrawer.tsx:117`, `frontend/src/components/CourtCalibrationModal.tsx:203`, `frontend/src/components/LiveCameraModal.tsx:197`, `frontend/src/components/VideoAnalysisModal.tsx:299`, `frontend/src/components/DrillPlanModal.tsx:40`, and `frontend/src/engine/onnxFeatures.ts:434-435`
**Issue:** Unlike `RadialStrokeWheel.tsx:31-42`, the other five `role="dialog" aria-modal="true"` overlays do not attach an `Escape` keydown listener to close on keyboard escape. Separately, `onnxFeatures.ts:435` reads `hydrated[0].stroke_code` without checking `hydrated.length > 0`.
**Fix:** Add a shared `useEscapeKey(isOpen, onClose)` hook for modal dialogs, and guard line 434 of `onnxFeatures.ts` with `hydrated.length > 0`.

---

_Reviewed: 2026-12-04T02:57:00Z_
_Reviewer: the agent (gsd-code-reviewer)_
_Depth: standard_
