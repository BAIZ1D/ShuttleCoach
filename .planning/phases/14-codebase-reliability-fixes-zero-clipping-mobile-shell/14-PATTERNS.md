# Phase 14: Codebase Reliability Fixes & Zero-Clipping Mobile Shell - Pattern Map

**Mapped:** 2026-11-20
**Files analyzed:** 28 (2 new test files, 26 modified source/test/config files)
**Analogs found:** 28 / 28

## File Classification

| New/Modified File | Role | Data Flow | Closest Analog | Match Quality |
|-------------------|------|-----------|----------------|---------------|
| `frontend/src/drills/drillGenerator.ts` | utility | transform | `frontend/src/audio/voiceCoach.ts` | exact |
| `frontend/src/drills/drillGenerator.test.ts` | test | transform | `frontend/src/drills/drillGenerator.test.ts` (in-place) | exact |
| `frontend/src/hooks/useTacticalBoard.ts` | hook | event-driven | `frontend/src/hooks/useTacticalBoard.ts` (in-place) | exact |
| `frontend/src/hooks/useTacticalBoard.test.ts` (NEW) | test | event-driven | `frontend/src/hooks/useLivePerception.test.ts` | exact |
| `frontend/src/hooks/useLivePerception.ts` | hook | streaming | `frontend/src/hooks/useLivePerception.ts` (in-place) | exact |
| `frontend/src/hooks/useLivePerception.test.ts` | test | streaming | `frontend/src/hooks/useLivePerception.test.ts` (in-place) | exact |
| `frontend/src/components/DrillPlanModal.tsx` | component | event-driven | `frontend/src/components/DrillPlanModal.tsx` (in-place) | exact |
| `frontend/src/components/DrillPlanModal.test.tsx` | test | event-driven | `frontend/src/components/DrillPlanModal.test.tsx` (in-place) | exact |
| `frontend/src/components/LiveCameraModal.tsx` | component | event-driven | `frontend/src/components/SettingsDrawer.tsx` | exact |
| `frontend/src/components/LiveCameraModal.test.tsx` | test | event-driven | `frontend/src/components/SettingsDrawer.test.tsx` | role-match |
| `frontend/index.html` | config | static | `frontend/index.html` (in-place) | exact |
| `frontend/src/index.css` | config | static | `frontend/src/index.css` (in-place) | exact |
| `frontend/src/App.tsx` | component | event-driven | `frontend/src/App.tsx` (in-place) | exact |
| `frontend/src/App.test.tsx` (NEW) | test | event-driven | `frontend/src/components/CoachingPeekBar.test.tsx` | role-match |
| `frontend/src/components/TopCornerControls.tsx` | component | event-driven | `frontend/src/components/TopCornerControls.tsx` (in-place) | exact |
| `frontend/src/components/TopCornerControls.test.tsx` | test | event-driven | `frontend/src/components/TopCornerControls.test.tsx` (in-place) | exact |
| `frontend/src/components/CourtCanvas.tsx` | component | event-driven | `frontend/src/components/CourtCanvas.tsx` (in-place) | exact |
| `frontend/src/components/CourtCanvas.test.tsx` | test | event-driven | `frontend/src/components/CourtCanvas.test.tsx` (in-place) | exact |
| `frontend/src/components/CoachingPeekBar.tsx` | component | event-driven | `frontend/src/components/CoachingPeekBar.tsx` (in-place) | exact |
| `frontend/src/components/CoachingPeekBar.test.tsx` | test | event-driven | `frontend/src/components/CoachingPeekBar.test.tsx` (in-place) | exact |
| `frontend/src/components/RadialStrokeWheel.tsx` | component | event-driven | `frontend/src/components/SettingsDrawer.tsx` | role-match |
| `frontend/src/components/RadialStrokeWheel.test.tsx` | test | event-driven | `frontend/src/components/RadialStrokeWheel.test.tsx` (in-place) | exact |
| `frontend/src/components/SettingsDrawer.tsx` | component | event-driven | `frontend/src/components/SettingsDrawer.tsx` (in-place) | exact |
| `frontend/src/components/SettingsDrawer.test.tsx` | test | event-driven | `frontend/src/components/SettingsDrawer.test.tsx` (in-place) | exact |
| `frontend/src/components/CourtCalibrationModal.tsx` | component | event-driven | `frontend/src/components/CourtCalibrationModal.tsx` (in-place) | exact |
| `frontend/src/components/CourtCalibrationModal.test.tsx` | test | event-driven | `frontend/src/components/CourtCalibrationModal.test.tsx` (in-place) | exact |
| `frontend/src/components/AudioCueBanner.tsx` | component | event-driven | `frontend/src/components/AudioCueBanner.tsx` (in-place) | exact |
| `frontend/src/components/AudioCueBanner.test.tsx` | test | event-driven | `frontend/src/components/AudioCueBanner.test.tsx` (in-place) | exact |

---

## Pattern Assignments

### `frontend/src/drills/drillGenerator.ts` (utility, transform)

**Analog:** `frontend/src/audio/voiceCoach.ts` (and `frontend/src/config/policyConfig.ts`)

**Canonical Stroke IDs pattern** (`frontend/src/config/policyConfig.ts` lines 34-44):
```typescript
export const CORE_CLASSES: Record<string, string> = policyConfigJson.core_classes;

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

**Aligned 0..9 Stroke Dictionary pattern** (`frontend/src/audio/voiceCoach.ts` lines 37-49):
```typescript
const CALLOUT_DICTIONARY: Record<Language, LanguageCalloutMap> = {
  en: {
    0: { left: 'Smash left', center: 'Smash body', right: 'Smash right' },
    1: { left: 'Cross drop', center: 'Soft drop', right: 'Cross drop' },
    2: { left: 'Clear left', center: 'Deep clear', right: 'Clear right' },
    3: { left: 'Drive left', center: 'Flat drive', right: 'Drive right' },
    4: { left: 'Net left', center: 'Tight net', right: 'Net right' },
    5: { left: 'Lob left', center: 'Deep lob', right: 'Lob right' },
    6: { left: 'Push left', center: 'Quick push', right: 'Push right' },
    7: { left: 'Block left', center: 'High lift', right: 'Block right' },
    8: { left: 'Short serve T', center: 'Short serve', right: 'Short serve wide' },
    9: { left: 'Flick serve left', center: 'High serve', right: 'Flick serve right' },
  },
```
*Apply to `drillGenerator.ts` lines 60-121:* Reassign `AUDIO_CALLOUTS_BY_STROKE` keys so `0 = smash` (`Explosive smash`), `3 = drive` (`Flat drive rally`), and `4 = net shot` (`Tight net shot`) across `en`/`id`/`ms`/`th`.

---

### `frontend/src/hooks/useTacticalBoard.ts` (hook, event-driven)

**Analog:** `frontend/src/hooks/useTacticalBoard.ts` (in-place)

**Imports pattern** (lines 1-30):
```typescript
import { useCallback, useEffect, useState } from 'react'; // add useRef
import { T_POINTS } from '../config/policyConfig';
import {
  loadWeaknessProfile,
  recordWeakness,
  resetWeaknessProfile,
  type WeaknessProfile,
} from '../drills/weaknessProfiler';
import { clampToHalfCourt, discretizeZone } from '../utils/courtGeometry';
```

**Atomic State Mutation & Clamping pattern** (lines 222-258 & 315-332):
```typescript
  const setPlayerPosition = useCallback(
    (xM: number, yM: number) => {
      const clamped = clampToHalfCourt(xM, yM, 'near');
      setQuery((prev) => ({
        ...prev,
        player_x_m: clamped.xM,
        player_y_m: clamped.yM,
        ...(independentShuttle
          ? {}
          : {
              incoming_landing_x_m: clamped.xM,
              incoming_landing_y_m: clamped.yM,
              incoming_landing_zone: discretizeZone(clamped.xM, clamped.yM),
            }),
      }));
    },
    [independentShuttle]
  );
```
*Apply:* Add `applyRadarUpdate(update: AtomicBoardUpdate)` using a single `setQuery((prev) => ...)` call that clamps `player`, optional `shuttle`, optional `opponent`, `incomingStrokeCode` (`0..10`), and `ballRound` (`clampRound`) atomically.

**Timer Cleanup pattern** (lines 359-369):
```typescript
  useEffect(() => {
    if (!activeAudioCue) {
      return undefined;
    }
    const timer = window.setTimeout(() => {
      setActiveAudioCue(null);
    }, 2200);
    return () => {
      window.clearTimeout(timer);
    };
  }, [activeAudioCue]);
```
*Apply to lines 180-193 (`recordWeakness`) & line 334 (`resetProfile`):* Use `weaknessTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)` with `600 ms` trailing debounce, clearing any pending timer on subsequent predictions, inside `resetProfile()`, and on unmount.

---

### `frontend/src/hooks/useTacticalBoard.test.ts` (NEW — test, event-driven)

**Analog:** `frontend/src/hooks/useLivePerception.test.ts`

**Hook + Fake Timers Test pattern** (`frontend/src/hooks/useLivePerception.test.ts` lines 1-20 & 68-107):
```typescript
import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useLivePerception, type LiveRadarUpdate } from './useLivePerception';

describe('useLivePerception', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });
  // ...
  await act(async () => {
    await vi.advanceTimersByTimeAsync(1800);
  });
```
*Apply:* Inject a mock `ITacticalPredictor` directly into `useTacticalBoard(mockPredictor)` (supported by signature at `useTacticalBoard.ts:82-84`), spy on `window.localStorage.setItem`, fire rapid `setPlayerPosition` calls within `< 600 ms`, assert 0 weakness writes during drag and 1 write after `vi.advanceTimersByTimeAsync(600)`, plus cancellation on `resetWeaknessProfile()` and atomic `applyRadarUpdate` preserving distinct `player_x_m/y_m` vs `incoming_landing_x_m/y_m`.

---

### `frontend/src/hooks/useLivePerception.ts` (hook, streaming)

**Analog:** `frontend/src/hooks/useLivePerception.ts` (in-place)

**Ref-Synchronized Loop State pattern** (lines 123-151):
```typescript
  const modeRef = useRef<PerceptionMode>('live');
  const drillFeedStrokeRef = useRef<number>(2);
  const homographyRef = useRef<HomographyMatrix | null>(homography);
  const onRadarUpdateRef = useRef(onRadarUpdate);
  const predictorRef = useRef(predictor);
  // ...
  const playerPosRef = useRef<{ xM: number; yM: number }>({
    xM: T_POINTS.PLAYER_T_X_M,
    yM: T_POINTS.PLAYER_T_Y_M,
  });
```
*Apply:*
- Extend `LiveRadarUpdate` (lines 29-35) with `shuttleX?: number; shuttleY?: number; ballRound?: number;`.
- Update `emitClassifiedHit` (lines 191-231) and its callers (lines 308-315, 518-525) to pass `(token, playerX, playerY, shuttleX, shuttleY, opponentX, opponentY, hitHeight)` so `playerPos` stays at `playerPosRef.current` while `shuttleX`/`shuttleY` carries projected landing coordinates.
- Add `lastDrillEmitMsRef` and `lastDrillEmitPosRef` (reset in `cleanupResources` / `setMode('drill')`) to throttle lines 529-535 (`>= 150 ms` AND `>= 0.12 m` displacement, immediate emit on first pose).

---

### `frontend/src/App.tsx` (component, event-driven)

**Analog:** `frontend/src/App.tsx` (in-place)

**Root Shell & Lazy Modal Mounting pattern** (lines 70-140 & 200-281):
```tsx
  return (
    <main
      className={`h-[100dvh] w-full overflow-hidden relative select-none flex flex-col ${
        board.theme === 'dark' ? 'bg-[#020617]' : 'bg-[#14532D]'
      }`}
    >
      <TopCornerControls ... />
      <AudioCueBanner cue={board.activeAudioCue} />
      <div className="flex-1 min-h-0 w-full pb-16 flex items-center justify-center">
        <CourtCanvas ...>
          <CourtOverlay ... />
        </CourtCanvas>
      </div>
      {/* ... */}
      <CoachingPeekBar ... />
```
*Apply:*
1. Convert `<main>` to the 4-row flex column: Row 1 `TopCornerControls` (`z-10`), Row 2 `<div data-testid="media-dock-slot" className="shrink-0 z-10 w-full empty:hidden" />`, Row 3 `<div data-testid="court-stage" className="relative z-10 flex-1 min-h-0 w-full px-2 flex items-center justify-center">` (remove `pb-16` and `onOpenStrokeWheel` prop on `CourtCanvas`), Row 4 `<div data-testid="court-action-strip" ...>` + `<CoachingPeekBar ... />`.
2. Remove the floating `fixed bottom-20 right-3` cluster (lines 106-126).
3. Replace multi-call `onRadarUpdate` (lines 225-237) and `onLoadTimelineEvent` (lines 247-256) with single `board.applyRadarUpdate(...)` calls.

---

### `frontend/src/App.test.tsx` (NEW — test, event-driven)

**Analog:** `frontend/src/components/CoachingPeekBar.test.tsx` & `frontend/src/components/CourtCanvas.test.tsx`

**RTL Component Render & DOM Assertion pattern** (`frontend/src/components/CourtCanvas.test.tsx` lines 1-20):
```tsx
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import App from './App';
```
*Apply:* Render `<App />`, assert `<main>` has `h-[100dvh]` and `flex-col`, assert `media-dock-slot`, `court-stage`, `court-action-strip`, and `coaching-peek-bar` exist, assert exactly one `"Change Shot"` button and zero `court-stroke-trigger`, zero `"AUDIO-01"`, and zero `"Test v2 Staging Handshake"`.

---

### `frontend/src/components/TopCornerControls.tsx` (component, event-driven)

**Analog:** `frontend/src/components/TopCornerControls.tsx` (in-place)

**Persona Pill + Status Dot pattern** (lines 25-71):
```tsx
  return (
    <div className="pointer-events-none fixed top-3 inset-x-3 z-20 flex items-center justify-between gap-2">
      <div
        role="group"
        aria-label="Regional tactical persona"
        className="pointer-events-auto inline-flex min-h-[48px] items-center gap-1 rounded-full border border-slate-700/80 bg-slate-900/95 p-1 shadow-lg backdrop-blur"
      >
        {/* PERSONAS map with data-testid={`persona-pill-${item}`} */}
      </div>
      <button
        type="button"
        aria-label="Open Settings"
        onClick={onOpenSettings}
        className="pointer-events-auto relative flex min-h-[48px] min-w-[48px] items-center justify-center rounded-full border border-slate-700/80 bg-slate-900/95 text-slate-100 shadow-lg backdrop-blur transition hover:bg-slate-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FACC15]"
      >
        <SlidersHorizontal className="h-5 w-5" aria-hidden="true" />
        <span data-testid="status-dot" data-status={offlineState} ... />
      </button>
    </div>
  );
```
*Apply:* Replace outer `div` with `<header className="shrink-0 z-10 w-full flex items-center justify-between gap-2 pt-[max(0.75rem,env(safe-area-inset-top))] px-3 pb-2">` (removing `fixed` and `pointer-events-none`), keeping `min-w-0` safe horizontal fit at `360px` (`px-2.5 sm:px-3` on persona pills if needed) and preserving `persona-pill-*` and `status-dot`.

---

### `frontend/src/components/CoachingPeekBar.tsx` (component, event-driven)

**Analog:** `frontend/src/components/CoachingPeekBar.tsx` (in-place)

**Empty State + Collapsed Peek + Expanded Drawer pattern** (lines 40-128):
```tsx
  if (!recommendation) {
    return (
      <section
        data-testid="coaching-peek-bar"
        aria-label="Tactical Coaching Advice"
        className="fixed bottom-0 inset-x-0 z-30 h-16 border-t border-slate-800 bg-slate-900/95 px-4 text-slate-100 backdrop-blur flex items-center justify-between"
      >
        {/* ... */}
      </section>
    );
  }
```
*Apply:*
1. Both the `!recommendation` branch (line 45) and the collapsed bar (line 85) MUST sit in normal Row 4 flex flow (`shrink-0 z-20 pb-[env(safe-area-inset-bottom)]`), never `fixed`.
2. Keep the collapsed Row 4 bar mounted underneath when `isExpanded` is `true` so Row 3 SVG dimensions never shift (`D-07`).
3. When `isExpanded` is `true`, render a `fixed inset-0 z-30 bg-slate-950/60` tap-outside scrim (`data-testid="coaching-drawer-scrim"`, `onClick={onToggleExpand}`) and a `fixed inset-x-0 bottom-0 z-30` overlay sheet (`max-h-[65dvh]` scrollable `coaching-drawer-content`, `pb-[env(safe-area-inset-bottom)]`).
4. Move `onPointerDown` / `onPointerUp` swipe handlers off `<section>` and bind them exclusively to `<div data-testid="coaching-drag-handle" className="touch-none ...">` (`D-06`, `LAY-03`).
5. Preserve `onClick={() => onSelectRank(candidate.rank as ActiveRank)}` without closing the sheet (`D-08`). Also enforce UI-SPEC typography (`text-xl` for win-prob badge, `font-semibold`/`font-normal` only).

---

### `frontend/src/components/RadialStrokeWheel.tsx` (component, event-driven)

**Analog:** `frontend/src/components/SettingsDrawer.tsx` (modal backdrop + Escape key + grid buttons) & `frontend/src/components/RadialStrokeWheel.tsx` (in-place)

**Dialog Backdrop & Escape Key pattern** (`RadialStrokeWheel.tsx` lines 29-40, 58-68):
```tsx
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);
```
*Apply:*
- Change dialog backdrop to bottom-aligned sheet: `fixed inset-0 z-50 flex items-end justify-center bg-slate-950/75 backdrop-blur-sm`.
- Change panel to `w-full max-w-md max-h-[85dvh] overflow-y-auto rounded-t-3xl border-t border-x border-slate-700/80 bg-slate-900/95 p-4 pb-[max(1rem,env(safe-area-inset-bottom))] shadow-2xl space-y-4`.
- Replace hardcoded `wheelSize = 328` ring with `<div className="grid grid-cols-2 gap-2">` for `coreStrokes` (`0..9`) where every button preserves `data-testid="stroke-option-{code}"` and `min-w-[48px] min-h-[48px]` (required by `RadialStrokeWheel.test.tsx:38-39`), followed by full-width `w-full min-w-[48px] min-h-[48px]` `Serve Start` (`data-testid="stroke-option-10"`).

---

### `frontend/src/components/CourtCanvas.tsx` (component, event-driven)

**Analog:** `frontend/src/components/CourtCanvas.tsx` (in-place)

**Duplicate Trigger Removal** (lines 12, 55, 335-379):
- Remove the `{onOpenStrokeWheel && (<g data-testid="court-stroke-trigger" ...>...</g>)}` block (lines 335-379) and remove/deprecate `onOpenStrokeWheel` prop from `CourtCanvasProps` (`D-01`, `FIX-04`).

---

### `frontend/src/components/SettingsDrawer.tsx` & `frontend/src/components/LiveCameraModal.tsx` (component, event-driven)

**Analog:** `frontend/src/components/SettingsDrawer.tsx` (in-place)

**Score Steppers & `<select>` pattern** (`SettingsDrawer.tsx` lines 193, 207, 236, 304-310):
```tsx
{/* Line 193: change grid-cols-2 -> grid-cols-1 sm:grid-cols-2 */}
<div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
  {/* ... */}
  <span className="text-xl font-semibold tabular-nums">{actingScore}</span>

{/* Line 309 (and LiveCameraModal.tsx line 235): change text-sm -> text-base */}
<select
  id="incoming-stroke-select"
  aria-label="Incoming Stroke"
  value={incomingCode}
  onChange={(e) => onSelectStroke(Number(e.target.value))}
  className="w-full min-h-[48px] rounded-xl border border-slate-700 bg-slate-950 px-3 text-base capitalize text-slate-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FACC15]"
>
```
**Staging Handshake Removal** (`SettingsDrawer.tsx` lines 547-586):
- Remove `Test v2 Staging Handshake` button, `videoSession`/`videoNotice`/`videoStagingBusy` state, `handleTestVideoStaging`, and unused `stageVideoUpload` import from `SettingsDrawer.tsx` (keeping `tier2Client.ts` exports intact). Update `SettingsDrawer.test.tsx` lines 204-222 accordingly.

---

### `frontend/src/components/CourtCalibrationModal.tsx` (component, event-driven)

**Analog:** `frontend/src/components/CourtCalibrationModal.tsx` (in-place)

**Backdrop & Responsive Footer pattern** (lines 160-166 & 349-388):
```tsx
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Court Calibration"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-3 sm:p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl overflow-y-auto max-h-[92dvh] rounded-2xl border border-slate-800 bg-slate-900 p-3 sm:p-5 text-slate-100 shadow-2xl space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
```
*Apply to lines 350-388:* Change inner button container from `flex items-center gap-2` to `flex flex-wrap items-center gap-2 w-full sm:w-auto` and add `w-full sm:w-auto` to `Save Calibration` (`min-h-[48px]`). Replace stray `font-medium` (lines 337, 344) with `font-normal` and `text-lg` (line 169) with `text-base` per UI-SPEC.

---

### `frontend/src/components/AudioCueBanner.tsx` (component, event-driven)

**Analog:** `frontend/src/components/AudioCueBanner.tsx` (in-place)

**Bounded Wrapping Toast pattern** (lines 16-28):
```tsx
  return (
    <div
      role="status"
      aria-live="polite"
      data-testid="audio-cue-banner"
      className="pointer-events-none fixed top-[calc(env(safe-area-inset-top)_+_0.75rem)] left-1/2 z-[70] -translate-x-1/2 flex max-w-[calc(100vw_-_24px)] items-center gap-2 rounded-2xl border-2 border-[#FACC15] bg-slate-950/95 px-4 py-2 text-sm font-normal text-[#FACC15] shadow-2xl backdrop-blur"
    >
      <span className="shrink-0 rounded-full bg-[#FACC15]/20 px-2 py-0.5 text-xs font-semibold uppercase tracking-wider text-[#FACC15]">
        {cue.usedFallback ? 'Visual Cue' : 'Voice Cue'}
      </span>
      <span className="min-w-0 line-clamp-2 font-semibold">{cue.text}</span>
    </div>
  );
```
*Note:* Uses underscores in Tailwind `calc()` arbitrary values (`100vw_-_24px`, `env(safe-area-inset-top)_+_0.75rem`) so CSS `calc()` emits valid whitespace around `+` and `-`.

---

### `frontend/src/components/DrillPlanModal.tsx` (component, event-driven)

**Analog:** `frontend/src/components/DrillPlanModal.tsx` (in-place)

**Leaked ID Removal** (lines 168-171):
```tsx
<span className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 text-xs font-semibold text-emerald-300">
  <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
  Voice Cue: &ldquo;{session.audioCallout}&rdquo;
</span>
```
*Apply:* Replace `AUDIO-01:` prefix with player-friendly `Voice Cue:` and update `DrillPlanModal.test.tsx:99` from `expect(onStartDrillMode).toHaveBeenCalledWith(3, 'Explosive smash')` to `expect(onStartDrillMode).toHaveBeenCalledWith(3, 'Flat drive rally')`.

---

### `frontend/index.html` & `frontend/src/index.css` (config, static)

**Analog:** `frontend/index.html` (in-place) & `frontend/src/index.css` (in-place)

**Viewport Meta** (`frontend/index.html` lines 5-8):
```html
    <meta
      name="viewport"
      content="width=device-width, initial-scale=1.0, viewport-fit=cover"
    />
```
**Safe-Area / `100dvh` Base Styles** (`frontend/src/index.css` lines 5-18):
- Preserve `@layer base` `html, body, #root` full-viewport reset and `@media (prefers-reduced-motion: reduce)` block; optionally add `.top-safe-toast` / safe-area utilities if preferred over Tailwind arbitrary `calc()` classes.

---

## Shared Patterns

### 1. Canonical Stroke Source of Truth
**Source:** `frontend/src/config/policyConfig.ts` (lines 34-44) & `frontend/src/audio/voiceCoach.ts` (lines 37-86)
**Apply to:** `drillGenerator.ts`, `RadialStrokeWheel.tsx`, `useTacticalBoard.ts`, `useLivePerception.ts`
- Always import `CORE_CLASSES` / `STROKE_OPTIONS` from `../config/policyConfig` rather than duplicating stroke name arrays.
- Stroke codes `0..9` MUST match `policy_config.json`: `0=smash`, `1=drop`, `2=clear`, `3=drive`, `4=net shot`, `5=lob`, `6=push/rush`, `7=defensive shot`, `8=short service`, `9=long service`, `10=serve start`.

### 2. Touch Targets, Typography & Z-Index Contract
**Source:** `14-UI-SPEC.md` & `frontend/src/components/TopCornerControls.tsx` (lines 31-60)
**Apply to:** All modified UI components (`App.tsx`, `TopCornerControls.tsx`, `CoachingPeekBar.tsx`, `RadialStrokeWheel.tsx`, `SettingsDrawer.tsx`, `CourtCalibrationModal.tsx`, `AudioCueBanner.tsx`, `DrillPlanModal.tsx`, `LiveCameraModal.tsx`)
- Touch targets: `min-h-[48px]` (and `min-w-[48px]` on icon-only buttons and stroke tiles).
- Typography: strictly `text-xs` (12px), `text-sm` (14px), `text-base` (16px — mandatory on all `<select>`), `text-xl` (20px) and weights `font-normal` (400) / `font-semibold` (600).
- Z-index tiers: `z-10` (Rows 1–3), `z-20` (Row 4 Action Strip + collapsed `CoachingPeekBar`), `z-30` (Expanded `CoachingPeekBar` scrim + sheet), `z-50` (all modals/drawers), `z-[70]` (`AudioCueBanner`).
- Focus ring: `focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FACC15]`.

### 3. Vitest + RTL Testing Convention
**Source:** `frontend/src/hooks/useLivePerception.test.ts` (lines 1-20) & `frontend/src/components/SettingsDrawer.test.tsx` (lines 1-28)
**Apply to:** All new and updated `*.test.ts` / `*.test.tsx` files
- Co-locate test files next to source files (`Foo.tsx` -> `Foo.test.tsx`).
- Use `makeProps(overrides = {})` / `makeRecommendation()` factory helpers.
- Use `vi.useFakeTimers()` + `vi.advanceTimersByTimeAsync(...)` + `vi.useRealTimers()` in `afterEach` for debounce (`600 ms`) and throttle (`150 ms`) hook tests.
- Query by `getByRole`, `getByLabelText`, and stable `data-testid` attributes (`coaching-peek-bar`, `coaching-drag-handle`, `coaching-drawer-scrim`, `coaching-drawer-content`, `candidate-card-{rank}`, `stroke-option-{code}`, `audio-cue-banner`, `court-action-strip`, `media-dock-slot`, `court-stage`).

## No Analog Found

None — all 28 files have either an exact in-place codebase analog or a direct role+data-flow match in `frontend/src/`.

## Metadata

**Analog search scope:** `frontend/src/`, `frontend/index.html`, `models/onnx/policy_config.json`
**Files scanned:** 16 source/test/config files read directly + full `frontend/src` file inventory (61 files)
**Pattern extraction date:** 2026-11-20
