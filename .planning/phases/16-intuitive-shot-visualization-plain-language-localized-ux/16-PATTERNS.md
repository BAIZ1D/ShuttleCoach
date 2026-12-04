# Phase 16: Intuitive Shot Visualization & Plain-Language Localized UX - Pattern Map

**Mapped:** 2026-12-04
**Files analyzed:** 21 (3 new, 18 modified + existing test updates)
**Analogs found:** 21 / 21

## File Classification

| New/Modified File | Role | Data Flow | Closest Analog | Match Quality |
|-------------------|------|-----------|----------------|---------------|
| `frontend/src/i18n/translations.ts` *(new)* | utility / dictionary | transform (typed lookup) | `frontend/src/utils/zoneLabels.ts` & `frontend/src/utils/themeTokens.ts` | role-match |
| `frontend/src/i18n/translations.test.ts` *(new)* | test | unit assertion | `frontend/src/utils/zoneLabels.test.ts` | exact |
| `frontend/src/utils/bezierPath.ts` *(modify)* | utility | transform (SVG math) | `frontend/src/utils/bezierPath.ts` (in-place) | exact |
| `frontend/src/utils/bezierPath.test.ts` *(new)* | test | unit assertion | `frontend/src/utils/zoneLabels.test.ts` | exact |
| `frontend/src/utils/zoneLabels.ts` *(modify)* | utility / dictionary | transform (typed lookup) | `frontend/src/utils/zoneLabels.ts` (in-place) | exact |
| `frontend/src/components/CourtOverlay.tsx` *(modify)* | component (SVG) | event-driven / render | `frontend/src/components/CourtOverlay.tsx` (in-place) | exact |
| `frontend/src/components/CourtCanvas.tsx` *(modify)* | component (SVG) | event-driven / render | `frontend/src/components/CourtCanvas.tsx` (in-place) | exact |
| `frontend/src/components/TopCornerControls.tsx` *(modify)* | component | event-driven / render | `frontend/src/components/TopCornerControls.tsx` (in-place) | exact |
| `frontend/src/components/CoachingPeekBar.tsx` *(modify)* | component | event-driven / render | `frontend/src/components/CoachingPeekBar.tsx` (in-place) | exact |
| `frontend/src/components/RadialStrokeWheel.tsx` *(modify)* | component | event-driven / render | `frontend/src/components/RadialStrokeWheel.tsx` (in-place) | exact |
| `frontend/src/components/SettingsDrawer.tsx` *(modify)* | component | event-driven / render | `frontend/src/components/SettingsDrawer.tsx` (in-place) | exact |
| `frontend/src/components/AudioCueBanner.tsx` *(modify)* | component | render | `frontend/src/components/AudioCueBanner.tsx` (in-place) | exact |
| `frontend/src/components/CourtCalibrationModal.tsx` *(modify)* | component (modal) | event-driven / render | `frontend/src/components/CourtCalibrationModal.tsx` (in-place) | exact |
| `frontend/src/components/LiveCameraModal.tsx` *(modify)* | component (modal) | event-driven / streaming | `frontend/src/components/LiveCameraModal.tsx` (in-place) | exact |
| `frontend/src/components/VideoAnalysisModal.tsx` *(modify)* | component (modal) | request-response / render | `frontend/src/components/VideoAnalysisModal.tsx` (in-place) | exact |
| `frontend/src/components/DrillPlanModal.tsx` *(modify)* | component (modal) | transform / render | `frontend/src/components/DrillPlanModal.tsx` (in-place) | exact |
| `frontend/src/App.tsx` *(modify)* | component (shell) | state orchestration | `frontend/src/App.tsx` (in-place) | exact |
| `frontend/src/hooks/useOfflineStatus.ts` *(modify)* | hook / config | event-driven | `frontend/src/hooks/useOfflineStatus.ts` (in-place) | exact |
| `frontend/src/types/tactical.ts` *(modify)* | model / types | contract | `frontend/src/types/tactical.ts` (in-place) | exact |
| `frontend/src/engine/mockPredictor.ts` *(modify)* | service / engine | transform | `frontend/src/engine/mockPredictor.ts` (in-place) | exact |
| `frontend/src/engine/onnxFeatures.ts` *(modify)* | service / engine | transform | `frontend/src/engine/onnxFeatures.ts` (in-place) | exact |

---

## Pattern Assignments

### `frontend/src/i18n/translations.ts` (utility / dictionary, transform)

**Analog:** `frontend/src/utils/zoneLabels.ts` & `frontend/src/utils/themeTokens.ts`

**Imports & typed `Record<Language, ...>` pattern** (`frontend/src/utils/zoneLabels.ts`, lines 1-31):
```typescript
import type { Language } from '../types/tactical';

export interface ZoneLabelEntry {
  readonly line1: string;
  readonly line2: string;
  readonly full: string;
}

const ZONE_LABELS_EN: Record<number, ZoneLabelEntry> = {
  1: { line1: 'Front', line2: 'Left', full: 'Front Left' },
  // ...
};
```

**Fallback-safe accessor pattern** (`frontend/src/utils/themeTokens.ts`, lines 197-203):
```typescript
export function getCourtPalette(theme?: CourtTheme | string): CourtPalette {
  return COURT_PALETTE[theme as CourtTheme] ?? COURT_PALETTE.green;
}
```

**Canonical stroke & persona sources to wrap** (`frontend/src/config/policyConfig.ts`, lines 34-44; `frontend/src/types/tactical.ts`, lines 6-7):
```typescript
export type Persona = 'INA' | 'MAS' | 'THA' | 'Neutral';
export type Language = 'en' | 'id' | 'ms' | 'th';

export const STROKE_OPTIONS: StrokeOption[] = [
  ...Object.entries(policyConfigJson.core_classes)
    .map(([code, label]) => ({
      code: Number(code),
      label,
    }))
    .sort((a, b) => a.code - b.code),
  { code: 10, label: 'serve start' },
];
```

**Pattern to apply in `frontend/src/i18n/translations.ts`:**
- Define `const EN_MESSAGES = { ... } as const;` as the canonical source of truth, export `type TranslationKey = keyof typeof EN_MESSAGES;`, and type `TRANSLATIONS: Record<Language, Record<TranslationKey, string>>` so TypeScript enforces 100% key parity across `en`, `id`, `ms`, `th` at compile time.
- Export `t(key: TranslationKey, language: Language = 'en', params?: Record<string, string | number>): string` with `{param}` interpolation and safe fallback to `TRANSLATIONS.en[key]`.
- Export `getLocalizedStrokeName(code: number, language: Language = 'en'): string` (codes `0..10` matching `16-UI-SPEC.md` lines 155-167).
- Export `getLocalizedPersonaName(persona: Persona, language: Language = 'en', options?: { compact?: boolean }): string` (compact Thai header labels `ทั้งหมด`, `อินโดฯ`, `มาเลย์`, `ไทย` per `16-UI-SPEC.md` line 151).
- Export `formatDifferentialBadge(meta: DifferentialMeta, language: Language = 'en'): string` so `+15% Net Shot (Indonesia style)` / `+15% Netting (gaya Indonesia)` / `+15% Jaring (gaya Indonesia)` / `+15% หน้าเน็ต (สไตล์อินโดนีเซีย)` never leaks raw `INA`/`MAS`/`THA`.

---

### `frontend/src/utils/bezierPath.ts` (utility, SVG math transform)

**Analog:** `frontend/src/utils/bezierPath.ts` (in-place modification)

**Existing core pattern** (`frontend/src/utils/bezierPath.ts`, lines 5-36):
```typescript
export function getConfidenceColor(winProb: number): string {
  if (!Number.isFinite(winProb) || winProb < 0.45) {
    return '#F97316';
  }
  if (winProb >= 0.6) {
    return '#22C55E';
  }
  return '#F59E0B';
}

export function buildTrajectoryPath(
  startX: number,
  startY: number,
  endX: number,
  endY: number,
  rank = 1
): string {
  const dx = endX - startX;
  const dy = endY - startY;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;

  // Offset control point slightly per rank so Top-3 paths never overlap identically
  const direction = rank === 2 ? 1 : rank === 3 ? -1 : 0.45;
  const arcMagnitude = Math.min(Math.max(len * 0.14, 24), 90) * direction;

  const midX = (startX + endX) / 2 + nx * arcMagnitude;
  const midY = (startY + endY) / 2 + ny * arcMagnitude;

  return `M ${startX.toFixed(1)} ${startY.toFixed(1)} Q ${midX.toFixed(1)} ${midY.toFixed(1)} ${endX.toFixed(1)} ${endY.toFixed(1)}`;
}
```

**Extensions to add (pure functions, zero DOM/React dependencies):**
- `buildIncomingTrajectory(startX, startY, endX, endY)` returning `{ pathD, midpoint: { x, y }, start, end }` with `34` SVG unit start trim (outer edge of `Opp` puck), `30` SVG unit end trim (outer edge of `Shuttle`/`Me` puck), short-distance guard (`len < 72`), gentle arc control offset (`min(len * 0.10, 52)`), and `B(0.5) = 0.25*P0 + 0.5*P1 + 0.25*P2` clamped to `x ∈ [-70, 588]`, `y ∈ [-70, 1410]`.
- `computeReturnPillLayouts(items)` computing pill `x`, `y`, `width`, `height` anchored `y - 44` (flipping to `y + 44` when `y < 60`), clamped to `x ∈ [-86, 604 - pillWidth]`, `y ∈ [-84, 1424 - pillHeight]`, with priority-preserving vertical nudge (`±48` SVG units, re-clamped) when two pills overlap horizontally and `|y2 - y1| < 48`.

---

### `frontend/src/utils/zoneLabels.ts` (utility / dictionary, transform)

**Analog:** `frontend/src/utils/zoneLabels.ts` (in-place modification)

**Existing signature already prepared for Phase 16** (`frontend/src/utils/zoneLabels.ts`, lines 37-54):
```typescript
export function getZoneLabelParts(
  zone: number,
  _language: Language = 'en'
): ZoneLabelEntry {
  if (!Number.isFinite(zone)) {
    return OUT_OF_BOUNDS_LABEL;
  }

  const normalizedZone = Math.trunc(zone);
  return ZONE_LABELS_EN[normalizedZone] ?? OUT_OF_BOUNDS_LABEL;
}

export function getZoneLabel(zone: number, language: Language = 'en'): string {
  return getZoneLabelParts(zone, language).full;
}
```
- Replace `_language` with `language`, add `ZONE_LABELS: Record<Language, Record<number, ZoneLabelEntry>>` and `OUT_OF_BOUNDS_LABELS: Record<Language, ZoneLabelEntry>` for `en`, `id`, `ms`, `th` matching `16-UI-SPEC.md` lines 171-181. Keep `line2: ''` for single-word `ID`/`MS` center (`Tengah`) and `TH` labels so `<tspan>` centers cleanly.

---

### `frontend/src/components/CourtOverlay.tsx` (component, SVG event-driven)

**Analog:** `frontend/src/components/CourtOverlay.tsx` (in-place modification)

**Props & SVG marker `<defs>` pattern** (`frontend/src/components/CourtOverlay.tsx`, lines 7-15, 94-114):
```typescript
export interface CourtOverlayProps {
  recommendation: TacticalRecommendation | null;
  activeRank: ActiveRank;
  playerX: number;
  playerY: number;
  opponentX?: number;
  opponentY?: number;
  incomingStrokeCode?: number;
  language?: Language;
  shuttleX?: number | null;
  shuttleY?: number | null;
  onSelectRank: (rank: ActiveRank) => void;
}
```
```tsx
      <defs>
        {(['#22C55E', '#F59E0B', '#F97316', '#38BDF8'] as const).map((hex) => {
          const safeId = hex === '#38BDF8' ? 'arrowhead-incoming' : `arrowhead-${hex.slice(1)}`;
          return (
            <marker
              key={safeId}
              id={safeId}
              markerWidth="8"
              markerHeight="8"
              refX="6.5"
              refY="4"
              orient="auto"
              markerUnits="strokeWidth"
            >
              <path d="M 0 0.8 L 7.5 4 L 0 7.2 Z" fill={hex} />
            </marker>
          );
        })}
      </defs>
```

**Pointer-isolation & click-to-select pattern** (`frontend/src/components/CourtOverlay.tsx`, lines 151-191):
```tsx
            {!isActive && (
              <path
                d={pathD}
                fill="none"
                stroke="transparent"
                strokeWidth={24}
                vectorEffect="non-scaling-stroke"
                className="cursor-pointer"
                onPointerDown={(e) => e.stopPropagation()}
                onClick={(e) => {
                  e.stopPropagation();
                  onSelectRank(candidate.rank as ActiveRank);
                }}
              />
            )}
```
- Apply `markerEnd={`url(#${markerId})`}` to ALL 3 return arrows (not just active).
- Render static landing ring (`data-testid="target-ring-{rank}"`, `r="11"` outline + `r="4"` center dot) on inactive candidates.
- Render incoming cobalt dashed arc (`data-testid="incoming-shot-arrow"`) and non-interactive midpoint pill (`data-testid="incoming-shot-label"`, `pointerEvents="none"`) whenever `incomingStrokeCode !== 10` and `opponentX`/`opponentY` are finite.
- Render tappable `#N Shot · XX%` pill badges (`data-testid="return-pill-{rank}"`) with `role="button"`, `tabIndex={0}`, `aria-pressed={isActive}`, `onPointerDown={(e) => e.stopPropagation()}`, `onClick`, and `Enter`/`Space` key handler — inactive pills first, active pill topmost.

---

### `frontend/src/components/CourtCanvas.tsx` (component, SVG render)

**Analog:** `frontend/src/components/CourtCanvas.tsx` (in-place modification)

**Zone label & puck label pattern** (`frontend/src/components/CourtCanvas.tsx`, lines 262-292, 456-495):
```tsx
        {FAR_ZONE_LABELS.map(({ zone, xM, yM }) => {
          const pos = metersToSvg(xM, yM);
          const { line1, line2 } = getZoneLabelParts(zone, language);
          // ...
```
- Add optional `language?: Language` prop (default `'en'`).
- Pass `language` to `getZoneLabelParts(zone, language)`; when `line2 === ''`, render a single centered `<tspan x={pos.x} dy="0">` instead of shifting `dy="-0.45em"` so single-line labels (`Tengah`, Thai zone names) sit vertically centered.
- Localize `aria-label`, `Opp` puck text (`t('puck.opp', language)`), and `Me` puck text (`t('puck.me', language)`).

---

### `frontend/src/components/TopCornerControls.tsx` (component, event-driven)

**Analog:** `frontend/src/components/TopCornerControls.tsx` (in-place modification)

**Playstyle pill group & Settings button pattern** (`frontend/src/components/TopCornerControls.tsx`, lines 31-79):
```tsx
    <header className="shrink-0 z-10 w-full flex items-center justify-between gap-2 pt-[max(0.75rem,env(safe-area-inset-top))] px-3 pb-2">
      <div
        role="group"
        aria-label={t('header.playstyleGroupAria', language)}
        className={`inline-flex min-w-0 min-h-[48px] items-center gap-1 rounded-full border p-1 shadow-lg backdrop-blur ${chrome.surfacePill}`}
      >
        {PERSONAS.map((item) => {
          const isSelected = persona === item;
          return (
            <button
              key={item}
              type="button"
              data-testid={`persona-pill-${item}`}
              aria-pressed={isSelected}
              onClick={() => onSelectPersona(item)}
              className={`min-h-[40px] whitespace-nowrap rounded-full px-2 sm:px-3 text-xs font-semibold transition ...`}
            >
              {getLocalizedPersonaName(item, language, { compact: true })}
            </button>
          );
        })}
      </div>
```
- Add optional `language?: Language` prop (default `'en'`).
- Preserve `data-testid="persona-pill-Neutral|INA|MAS|THA"` and `data-testid="status-dot"`.
- Localize `title={getOfflineStatusLabel(offlineState, language)}` and `aria-label={t('header.openSettings', language)}`.

---

### `frontend/src/components/CoachingPeekBar.tsx` (component, event-driven)

**Analog:** `frontend/src/components/CoachingPeekBar.tsx` (in-place modification)

**Candidate card metrics & badges pattern** (`frontend/src/components/CoachingPeekBar.tsx`, lines 113-128, 208-297):
- Replace `activeCandidate.stroke_name` with `getLocalizedStrokeName(activeCandidate.stroke_code, language)`.
- Replace `Shot {shotPct}%` / `Win {winPct}%` (lines 289-296) with `t('coaching.proPick', language, { pct: shotPct })` / `t('coaching.winPct', language, { pct: winPct })`.
- Render localized differential badge via `recommendation.differential_meta ? formatDifferentialBadge(recommendation.differential_meta, language) : recommendation.differential_badge`.
- Localize empty state heading/body (lines 73-79), `Tight Line Margin`, `Recover to T-Point`, `Expand`/`Collapse` aria-labels, and `statusMeta.label`.

---

### `frontend/src/components/RadialStrokeWheel.tsx` (component, event-driven)

**Analog:** `frontend/src/components/RadialStrokeWheel.tsx` (in-place modification)

**2-column stroke grid pattern** (`frontend/src/components/RadialStrokeWheel.tsx`, lines 74-133):
- Add optional `language?: Language` prop (default `'en'`).
- Replace `formatStrokeLabel(stroke.label)` with `getLocalizedStrokeName(stroke.code, language)` for both `coreStrokes` (`0..9`) and `serveStartOption` (`10`).
- Localize dialog `aria-label`, `"Incoming Shot"`, `"Select Stroke"`, and close button `aria-label`.

---

### `frontend/src/components/SettingsDrawer.tsx` (component, event-driven)

**Analog:** `frontend/src/components/SettingsDrawer.tsx` (in-place modification)

**Settings section cards & two-tap reset pattern** (`frontend/src/components/SettingsDrawer.tsx`, lines 129-588):
- Move the `Coaching Language` (`EN` / `ID` / `MS` / `TH`) selector prominently near the top of the drawer (right after header / update banner, per `D-14`).
- Replace EVERY forbidden jargon string per `16-UI-SPEC.md` lines 187-204:
  - `Acting Score` → `t('settings.myScore', language)` (`My Score`)
  - `Ball Round` → `t('settings.rallyShot', language)` (`Rally Shot #`)
  - `Voice Coaching (TTS)` → `t('settings.voiceCoaching', language)` (`Voice Coaching`)
  - `Anonymous Telemetry (Opt-In)` / `Tier-2` / `Zero PII or device IDs` → `Online Sync` / `Share Anonymous Practice Stats` / `No personal data or device IDs saved.`
  - `Live Camera & Calibration (v2)` / `3×3 DLT homography matrix` / `Calibrate Court (4-Point)` / `Launch Live Camera (v2)` → `Live Camera Coach` / plain 4-corner instruction / `Court Line Setup` / `Start Live Camera`
  - `Personalized Drills (v2)` → `Practice Drills`
  - `Video Analysis (v2 Preview)` / `Upload & Analyze Clip (v2)` → `Match Video Analysis` / `Analyze Match Video`
  - Reset confirmation: `"Restore default English language, All playstyles, and Tournament Green court?"` with `Confirm Reset` and `Keep Settings`.
- Localize `<select id="incoming-stroke-select">` `<option>` labels using `getLocalizedStrokeName(opt.code, language)`.

---

### `frontend/src/components/AudioCueBanner.tsx` (component, render)

**Analog:** `frontend/src/components/AudioCueBanner.tsx` (in-place modification)

**Badge pattern** (`frontend/src/components/AudioCueBanner.tsx`, lines 10-36):
- Add optional `language?: Language` prop (default `'en'`).
- Localize `cue.usedFallback ? t('audio.visualCue', language) : t('audio.voiceCue', language)`.

---

### Modals (`CourtCalibrationModal.tsx`, `LiveCameraModal.tsx`, `VideoAnalysisModal.tsx`, `DrillPlanModal.tsx`)

**Analogs:** Each modal modified in-place; follow `DrillPlanModal.tsx`'s existing `language: Language` prop pattern (`DrillPlanModal.tsx`, lines 7-14).

**Shared modal prop convention:**
```typescript
export interface ModalProps {
  isOpen: boolean;
  language?: Language; // default 'en' so existing unit tests stay backwards-compatible
  onClose: () => void;
  // ...
}
```
- **`CourtCalibrationModal.tsx`**: Remove `4-Point Court Calibration (v2)`, `homography`, `reprojection error` jargon; use `Court Line Setup`, plain 4-corner prompts (`Far-Left`, `Far-Right`, `Near-Right`, `Near-Left`), and plain accuracy status (`Alignment accuracy: ... m`) localized across `en`/`id`/`ms`/`th`.
- **`LiveCameraModal.tsx`**: Replace `Live Camera Perception` → `Live Camera Coach`, `TTS Ready` → `Voice Ready`, `Calibrate Court` → `Court Line Setup`, `Drill Feed Stroke` options via `getLocalizedStrokeName(opt.code, language)`, and plain camera-denied error copy matching `16-UI-SPEC.md` line 214.
- **`VideoAnalysisModal.tsx`**: Replace `Video Clip Analysis (v2)` → `Match Video Analysis`, remove `Tier-2 server` / `Tier-2 backend` strings, use `getLocalizedStrokeName(ev.incoming_core_type_code, language)`, and plain upload/offline copy matching `16-UI-SPEC.md` line 214.
- **`DrillPlanModal.tsx`**: Localize title (`Practice Drills`), `Weakness Profile`, `Reset Profile`, `2/3/4 Weeks`, `Week N`, `shuttles × sets`, `Voice Cue`, `Start in Drill Mode`, `getZoneLabel(spot.zone, language)` (replacing `Zone {spot.zone}`), and `getLocalizedStrokeName(spot.strokeCode, language)`.

---

### `frontend/src/App.tsx` (component shell, state orchestration)

**Analog:** `frontend/src/App.tsx` (in-place modification)

**Wiring pattern** (`frontend/src/App.tsx`, lines 66-180, 234-306):
```tsx
  const activeStrokeLabel = getLocalizedStrokeName(
    board.query.incoming_core_type_code,
    board.language
  );
```
- Pass `language={board.language}` to `TopCornerControls`, `AudioCueBanner`, `CourtCanvas`, `CourtOverlay`, `RadialStrokeWheel`, `CourtCalibrationModal`, `LiveCameraModal`, `VideoAnalysisModal` (`CoachingPeekBar`, `SettingsDrawer`, `DrillPlanModal` already receive it).
- Pass `opponentX={board.query.opponent_x_m}`, `opponentY={board.query.opponent_y_m}`, `incomingStrokeCode={board.query.incoming_core_type_code}` to `CourtOverlay`.
- Localize Row 4 Action Strip (`Change Shot · {activeStrokeLabel}` and `Reset Rally`).

---

### `frontend/src/engine/mockPredictor.ts`, `frontend/src/engine/onnxFeatures.ts`, `frontend/src/types/tactical.ts` (engine / model, transform)

**Analogs:** Modified in-place.

**Existing badge generation to clean up:**
- `frontend/src/engine/mockPredictor.ts`, lines 29-33:
```typescript
const PERSONA_DIFFERENTIAL_BADGES: Record<Exclude<Persona, 'Neutral'>, string> = {
  INA: '+15% Net Shot under INA',
  MAS: '+15% Smash under MAS',
  THA: '+12% Clear & Lob under THA',
};
```
- `frontend/src/engine/onnxFeatures.ts`, lines 434-445:
```typescript
  let differentialBadge: string | null = null;
  if (query.persona !== 'Neutral' && query.persona in REGIONAL_BOOSTS) {
    // ...
    differentialBadge = `${sign}${deltaStr}% ${toTitleCase(hydrated[0].stroke_name)} Likelihood under ${query.persona} Tactical DNA`;
  }
```
- Add optional `DifferentialMeta` to `frontend/src/types/tactical.ts`:
```typescript
export interface DifferentialMeta {
  delta_pct: number;
  stroke_code: number;
  persona: Exclude<Persona, 'Neutral'>;
}
```
  and `differential_meta?: DifferentialMeta | null;` on `TacticalRecommendation`.
- Emit plain-English `differential_badge` without raw `INA`/`MAS`/`THA` or `Tactical DNA` (e.g., `+15% Net Shot (Indonesia style)`) AND populate `differential_meta` in both `mockPredictor.ts` and `onnxFeatures.ts` so `CoachingPeekBar` renders fully localized badges in `EN`/`ID`/`MS`/`TH`.

---

## Shared Patterns

### 1. SVG Pointer Isolation (No Accidental Puck Dragging)
**Source:** `frontend/src/components/CourtOverlay.tsx` (lines 159-163, 180-190)
**Apply to:** All interactive elements inside `CourtCanvas` SVG (`return-pill-{rank}`, alternative arrows). Non-interactive overlays (`incoming-shot-label`, `target-reticle`, `target-zone-highlight`) MUST use `pointerEvents="none"`.
```tsx
onPointerDown={(e) => e.stopPropagation()}
onClick={(e) => {
  e.stopPropagation();
  onSelectRank(candidate.rank as ActiveRank);
}}
```

### 2. Zero-Dependency Localization & Default `language = 'en'`
**Source:** `frontend/src/utils/zoneLabels.ts` (lines 37-54)
**Apply to:** All components, hooks, and utilities accepting `language`.
- Always default `language: Language = 'en'` on component props and utility functions so existing tests and callers remain backward-compatible while full app state passes `board.language`.
- Never import third-party i18n or animation libraries (`<= 200 KB` gzipped main shell budget).

### 3. Unified Theme Tokens
**Source:** `frontend/src/utils/themeTokens.ts` (lines 197-214)
**Apply to:** All UI chrome (`TopCornerControls`, `CoachingPeekBar`, `RadialStrokeWheel`, `SettingsDrawer`, `AudioCueBanner`, `App`). Never introduce `#FACC15` into Green/Dark chrome components that already use `getChromeTokens(theme)`.

### 4. Preserved `data-testid` Contracts
**Source:** `16-CONTEXT.md` (line 96) & existing `.test.tsx` files
**Apply to:** All modified components and tests.
- Keep existing: `court-overlay`, `trajectory-arrow-{rank}`, `target-reticle`, `target-zone-highlight`, `margin-warning-ring`, `t-point-recovery-marker`, `persona-pill-Neutral|INA|MAS|THA`, `status-dot`, `coaching-peek-bar`, `candidate-card-{rank}`, `stroke-option-{code}`, `court-action-strip`, `engine-status-pill`, `voice-status-pill`, `calibration-status-badge`.
- Add new: `incoming-shot-arrow`, `incoming-shot-label`, `target-ring-{rank}`, `return-pill-{rank}`.

### 5. Vitest + React Testing Library Pattern
**Source:** `frontend/src/components/CourtOverlay.test.tsx` (lines 1-92) & `frontend/src/components/SettingsDrawer.test.tsx` (lines 1-27)
**Apply to:** New `translations.test.ts`, `bezierPath.test.ts`, and updated component tests.
```typescript
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
```

---

## No Analog Found

All 21 files have direct in-place or role-matched analogs in the existing `frontend/src/` tree. The only greenfield modules (`frontend/src/i18n/translations.ts`, `translations.test.ts`, `bezierPath.test.ts`) directly mirror `zoneLabels.ts` / `themeTokens.ts` / `zoneLabels.test.ts` and the exact copy/geometry contracts in `16-UI-SPEC.md`.

---

## Metadata

**Analog search scope:** `frontend/src/` (components, utils, hooks, engine, drills, config, types, tests)
**Files scanned:** 18 source & test files
**Pattern extraction date:** 2026-12-04
