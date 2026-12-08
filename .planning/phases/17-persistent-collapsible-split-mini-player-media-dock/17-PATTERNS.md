# Phase 17: Persistent Collapsible Split / Mini-Player Media Dock - Pattern Map

**Mapped:** 2026-12-08
**Files analyzed:** 16 (10 new, 6 modified; 4 legacy modal/test files retired)
**Analogs found:** 16 / 16

## File Classification

| New/Modified File | Action | Role | Data Flow | Closest Analog | Match Quality |
|-------------------|--------|------|-----------|----------------|---------------|
| `frontend/src/hooks/useMediaDockController.ts` | create | hook | event-driven | `frontend/src/hooks/useOfflineStatus.ts` | role-match |
| `frontend/src/hooks/useMediaDockController.test.ts` | create | test | event-driven | `frontend/src/hooks/useLivePerception.test.ts` | role-match |
| `frontend/src/hooks/useVideoAnalysis.ts` | create | hook | request-response / file-I/O | `frontend/src/components/VideoAnalysisModal.tsx` + `frontend/src/hooks/useLivePerception.ts` | exact |
| `frontend/src/hooks/useVideoAnalysis.test.ts` | create | test | request-response / file-I/O | `frontend/src/components/VideoAnalysisModal.test.tsx` + `frontend/src/hooks/useLivePerception.test.ts` | exact |
| `frontend/src/components/PersistentMediaDockHost.tsx` | create | component | event-driven | `frontend/src/App.tsx` + `frontend/src/components/CoachingPeekBar.tsx` | role-match |
| `frontend/src/components/PersistentMediaDockHost.test.tsx` | create | test | event-driven | `frontend/src/App.test.tsx` + `frontend/src/components/LiveCameraModal.test.tsx` | role-match |
| `frontend/src/components/LiveCameraDock.tsx` | create (replaces `LiveCameraModal.tsx`) | component | streaming / event-driven | `frontend/src/components/LiveCameraModal.tsx` + `frontend/src/components/CoachingPeekBar.tsx` | exact |
| `frontend/src/components/LiveCameraDock.test.tsx` | create (migrates `LiveCameraModal.test.tsx`) | test | streaming / event-driven | `frontend/src/components/LiveCameraModal.test.tsx` | exact |
| `frontend/src/components/VideoAnalysisDock.tsx` | create (replaces `VideoAnalysisModal.tsx`) | component | request-response / file-I/O | `frontend/src/components/VideoAnalysisModal.tsx` + `frontend/src/components/CoachingPeekBar.tsx` | exact |
| `frontend/src/components/VideoAnalysisDock.test.tsx` | create (migrates `VideoAnalysisModal.test.tsx`) | test | request-response / file-I/O | `frontend/src/components/VideoAnalysisModal.test.tsx` | exact |
| `frontend/src/App.tsx` | modify | component (shell) | event-driven | `frontend/src/App.tsx` | exact |
| `frontend/src/App.test.tsx` | modify | test | event-driven | `frontend/src/App.test.tsx` | exact |
| `frontend/src/components/SettingsDrawer.tsx` | modify | component | event-driven | `frontend/src/components/SettingsDrawer.tsx` | exact |
| `frontend/src/components/SettingsDrawer.test.tsx` | modify | test | event-driven | `frontend/src/components/SettingsDrawer.test.tsx` | exact |
| `frontend/src/i18n/translations.ts` | modify | config (i18n) | transform | `frontend/src/i18n/translations.ts` | exact |
| `frontend/src/i18n/translations.test.ts` | modify (verify/extend) | test | transform | `frontend/src/i18n/translations.test.ts` | exact |

> **Retired Files:** `frontend/src/components/LiveCameraModal.tsx`, `frontend/src/components/LiveCameraModal.test.tsx`, `frontend/src/components/VideoAnalysisModal.tsx`, and `frontend/src/components/VideoAnalysisModal.test.tsx` are removed once migrated to `LiveCameraDock.*` and `VideoAnalysisDock.*`.

---

## Pattern Assignments

### `frontend/src/hooks/useMediaDockController.ts` (hook, event-driven)

**Analog:** `frontend/src/hooks/useOfflineStatus.ts`

**Imports & union-type pattern** (`frontend/src/hooks/useOfflineStatus.ts`, lines 1-5):
```typescript
import { useCallback, useEffect, useRef, useState } from 'react';
import type { EngineStatus } from '../engine/onnxPredictor';
import { registerAppSW } from '../utils/pwaRegister';

export type OfflineStatusState = 'warming' | 'ready' | 'offline' | 'preview';
```
*Phase 17 constraint:* Keep `useMediaDockController.ts` strictly free of perception, MediaPipe, or `tier2Client` imports — import **only** `{ useCallback, useState } from 'react'` so `index-*.js` stays `<= 200 KB` gzipped (`DOCK-01`).

**Hook return shape & memoized callback pattern** (`frontend/src/hooks/useOfflineStatus.ts`, lines 94-107):
```typescript
  const applyUpdate = useCallback(() => {
    void updateSWRef.current(true);
  }, []);

  const statusState = deriveOfflineStatus(engineStatus, isOnline);

  return {
    statusState,
    isOnline,
    swReady,
    updateAvailable,
    applyUpdate,
  };
}
```
Copy this clean exported union type + `useCallback` handler + plain object return convention for `activeMode: 'none' | 'camera' | 'video'`, `dockState: 'expanded' | 'minimized'`, `cameraLaunch: { id, mode?, drillStroke? }`, `openCamera`, `openVideo`, `minimize`, `expand`, `close`.

---

### `frontend/src/hooks/useMediaDockController.test.ts` (test, event-driven)

**Analog:** `frontend/src/hooks/useLivePerception.test.ts`

**Imports & `renderHook` + `act` pattern** (`frontend/src/hooks/useLivePerception.test.ts`, lines 1-9, 80-92):
```typescript
import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  shouldEmitDrillPose,
  useLivePerception,
  type LiveRadarUpdate,
} from './useLivePerception';

describe('useLivePerception', () => {
...
    const { result, unmount } = renderHook(() =>
      useLivePerception({
        homography: null,
        onRadarUpdate,
        predictor: { classifyKinematic },
      })
    );

    act(() => {
      result.current.startDemo();
    });

    expect(result.current.cameraStatus).toBe('demo');
```
Follow this `renderHook` + `act` structure to test single-mode mutual exclusion (`camera` ↔ `video`), `openCamera()` re-expanding without incrementing `cameraLaunch.id` (D-14), and `openCamera({ mode: 'drill', drillStroke })` incrementing `cameraLaunch.id` (D-11).

---

### `frontend/src/hooks/useVideoAnalysis.ts` (hook, request-response / file-I/O)

**Analogs:** `frontend/src/components/VideoAnalysisModal.tsx` (extraction source) + `frontend/src/hooks/useLivePerception.ts` (stable callback ref pattern)

**Imports & API client integration** (`frontend/src/components/VideoAnalysisModal.tsx`, lines 11-22):
```typescript
import {
  MAX_VIDEO_SIZE_BYTES,
  SAMPLE_MATCH_TIMELINE,
  canAttemptNetwork,
  finalizeVideoUpload,
  pollVideoSession,
  requestVideoUploadSession,
  uploadVideoChunk,
  type VideoTimelineEvent,
} from '../api/tier2Client';
import { getLocalizedStrokeName, t } from '../i18n/translations';
import type { Language } from '../types/tactical';
```

**File validation helpers** (`frontend/src/components/VideoAnalysisModal.tsx`, lines 40-41, 92-101):
```typescript
const DEFAULT_CHUNK_SIZE_BYTES = 1_048_576; // 1 MB
const MAX_POLL_ATTEMPTS = 60;

function isSupportedVideoFile(file: File): boolean {
  const lowerName = file.name.toLowerCase();
  return lowerName.endsWith('.mp4') || lowerName.endsWith('.mov');
}

function getContentType(file: File): 'video/mp4' | 'video/quicktime' {
  return file.name.toLowerCase().endsWith('.mov')
    ? 'video/quicktime'
    : 'video/mp4';
}
```

**Stable callback ref pattern** (`frontend/src/hooks/useLivePerception.ts`, lines 148-153):
```typescript
  const onRadarUpdateRef = useRef(onRadarUpdate);
  const predictorRef = useRef(predictor);

  homographyRef.current = homography;
  onRadarUpdateRef.current = onRadarUpdate;
  predictorRef.current = predictor;
```
Use `onLoadTimelineEventRef` and `onAutoCollapseRef` in `useVideoAnalysis` so async polling completion always invokes the latest callbacks without restarting uploads.

**Cancellation & chunked upload/poll loop** (`frontend/src/components/VideoAnalysisModal.tsx`, lines 117-133, 171-208, 246-286):
```typescript
  const cancelledRef = useRef(false);
  const pollTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Unmount cleanup ONLY (do NOT cancel on minimize per D-08)
  useEffect(() => {
    return () => {
      cancelledRef.current = true;
      if (pollTimerRef.current !== null) {
        clearTimeout(pollTimerRef.current);
        pollTimerRef.current = null;
      }
    };
  }, []);
```
Extract the sequential chunk upload (`slice(start, end)` → `uploadVideoChunk`), `finalizeVideoUpload`, and `pollVideoSession` loop verbatim from `VideoAnalysisModal.tsx` lines 179-287, adding:
- `activeIndex` state (`number | null`), `activeEvent`, `canStepPrev`, `canStepNext`
- Auto-load Shot 1 (`events[0]`) + `onAutoCollapseRef.current?.()` on `loadSampleTimeline()` and on `statusRes.status === 'completed'` (D-06)
- `selectShot(index)`, `stepPrev()`, `stepNext()` clamping to `[0, timeline.length - 1]`
- Explicit `cancelAndReset()` called only on Close (`X`) (D-08)

---

### `frontend/src/hooks/useVideoAnalysis.test.ts` (test, request-response / file-I/O)

**Analogs:** `frontend/src/components/VideoAnalysisModal.test.tsx` + `frontend/src/hooks/useLivePerception.test.ts`

**Spy & mock pattern for `tier2Client`** (`frontend/src/components/VideoAnalysisModal.test.tsx`, lines 1-9, 89-138):
```typescript
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as tier2Client from '../api/tier2Client';
...
    vi.spyOn(tier2Client, 'canAttemptNetwork').mockReturnValue(true);
    const sessionSpy = vi
      .spyOn(tier2Client, 'requestVideoUploadSession')
      .mockResolvedValue({
        session_id: 'sess-video-123',
        status: 'staged_v2_preview',
        max_size_bytes: tier2Client.MAX_VIDEO_SIZE_BYTES,
        chunk_count: 2,
        supported_codecs: ['H.264/MP4'],
        pipeline_roadmap: [],
      });
```
Combine this `vi.spyOn(tier2Client, ...)` mocking with `renderHook` + `act` from `useLivePerception.test.ts` to test file validation, 2-chunk upload + poll completion auto-loading Shot 1, `stepPrev`/`stepNext` boundary clamping, and `cancelAndReset()` clearing timers without touching the court.

---

### `frontend/src/components/PersistentMediaDockHost.tsx` (component, event-driven)

**Analogs:** `frontend/src/App.tsx` (mode dispatch & `applyRadarUpdate` adapter) + `frontend/src/components/CoachingPeekBar.tsx` (themed Row-slot wrapper)

**Timeline event → atomic `LiveRadarUpdate` adapter** (`frontend/src/App.tsx`, lines 287-298):
```tsx
            onLoadTimelineEvent={(event) => {
              board.applyRadarUpdate({
                playerX: event.player_x_m,
                playerY: event.player_y_m,
                shuttleX: event.incoming_landing_x_m,
                shuttleY: event.incoming_landing_y_m,
                opponentX: event.opponent_x_m,
                opponentY: event.opponent_y_m,
                incomingStrokeCode: event.incoming_core_type_code,
                ballRound: event.ball_round,
              });
            }}
```

**Core host switch pattern:**
Render `<div data-testid="media-dock-host" className="w-full">` switching cleanly between `activeMode === 'camera'` (`<LiveCameraDock ... />`) and `activeMode === 'video'` (`<VideoAnalysisDock ... />`). Because the two children are conditionally rendered by `activeMode`, switching modes unmounts the previous dock and automatically runs `useLivePerception`'s `cleanupResources()` or `useVideoAnalysis`'s unmount cancellation (D-09).

---

### `frontend/src/components/PersistentMediaDockHost.test.tsx` (test, event-driven)

**Analogs:** `frontend/src/components/LiveCameraModal.test.tsx` + `frontend/src/App.test.tsx`

**Timer & `navigator.mediaDevices` lifecycle pattern** (`frontend/src/components/LiveCameraModal.test.tsx`, lines 6-20):
```typescript
  const originalMediaDevices = navigator.mediaDevices;

  beforeEach(() => {
    vi.useFakeTimers();
    window.localStorage.clear();
  });

  afterEach(() => {
    vi.useRealTimers();
    Object.defineProperty(navigator, 'mediaDevices', {
      configurable: true,
      value: originalMediaDevices,
    });
    vi.restoreAllMocks();
  });
```
Use this setup to assert:
1. `const videoBefore = screen.getByTestId('live-camera-video')` → rerender `dockState="minimized"` → rerender `dockState="expanded"` → `expect(videoBefore).toBe(screen.getByTestId('live-camera-video'))` (`Object.is` identity).
2. Switching `activeMode="camera"` → `activeMode="video"` calls `track.stop()` on active `MediaStreamTrack`.
3. Updating the `homography` prop while `cameraStatus === 'active'` does **not** call `track.stop()` or restart `getUserMedia` (D-10).

---

### `frontend/src/components/LiveCameraDock.tsx` (component, streaming / event-driven)

**Analogs:** `frontend/src/components/LiveCameraModal.tsx` (exact perception & controls source) + `frontend/src/components/CoachingPeekBar.tsx` (non-blocking themed Row `<section>` bar)

**Imports & hook wiring** (`frontend/src/components/LiveCameraModal.tsx`, lines 1-13):
```typescript
import { useEffect, useRef } from 'react';
import {
  Camera,
  ChevronDown,
  ChevronUp,
  Play,
  Square,
  VideoOff,
  Volume2,
  X,
} from 'lucide-react';
import type { VoiceStatus } from '../audio/voiceCoach';
import { STROKE_OPTIONS } from '../config/policyConfig';
import {
  useLivePerception,
  type CameraStatus,
  type LiveRadarUpdate,
  type PerceptionMode,
} from '../hooks/useLivePerception';
import { getLocalizedStrokeName, t } from '../i18n/translations';
import type { HomographyMatrix } from '../perception/homography';
import type { CourtTheme, Language } from '../types/tactical';
import { getChromeTokens } from '../utils/themeTokens';
```

**Non-blocking themed Row `<section>` pattern** (`frontend/src/components/CoachingPeekBar.tsx`, lines 53, 72-76):
```tsx
  const chrome = getChromeTokens(theme);
...
      <section
        data-testid="coaching-peek-bar"
        aria-label={t('coaching.ariaLabel', language)}
        className={`shrink-0 z-20 w-full border-t px-4 pb-[env(safe-area-inset-bottom)] backdrop-blur ${chrome.surfaceBar}`}
      >
```
Apply this non-blocking `<section role="region" aria-label={t('camera.dialogAria', language)}>` pattern with `chrome.surfaceBar`, `chrome.surfaceCard`, `chrome.surfaceControl`, `chrome.surfaceInput`, `chrome.accentSolid`, `chrome.accentSoft`, `chrome.warningBadge`, `chrome.dangerSoft`, and `chrome.focusRing` — removing all `fixed inset-0`, `role="dialog"`, `aria-modal="true"`, and `#FACC15` classes from `LiveCameraModal.tsx`.

**Key changes from `LiveCameraModal.tsx`:**
- Receive reactive `homography: HomographyMatrix | null` from `App.tsx` instead of `useMemo(() => loadStoredHomography()...)` (lines 140-143) so `CourtCalibrationModal` hot-updates `useLivePerception` (`homographyRef.current = homography` at `useLivePerception.ts` line 151) without restarting the stream (D-10).
- Replace `useEffect([isOpen, initialMode, initialDrillStroke])` (lines 164-175) with `useEffect` keyed on `launchRequest.id` (`> 0`) so re-expanding from `SettingsDrawer` never resets active mode/stroke (D-14).
- Add one-shot auto-minimize `useEffect` tracking `prevStatusRef` when `cameraStatus` enters `'active' | 'demo'` (D-01).
- Keep `<video ref={videoRef} data-testid="live-camera-video" playsInline muted />` at a single invariant child index inside `<div data-testid="live-camera-video-wrapper">` (never split across `isMinimized ? ... : ...`), switching only wrapper size classes (`w-full max-h-[152px] aspect-video` ↔ `h-11 w-[64px]`) (D-02).
- On `"Court Line Setup"` click (lines 259-262): call `onOpenCalibration()` **without** calling `stop()` (D-10).
- Preserve `text-base` (`16px`) on `#drill-feed-stroke-select` (line 313) to prevent iOS Safari auto-zoom (`LAY-03`).

---

### `frontend/src/components/LiveCameraDock.test.tsx` (test, streaming / event-driven)

**Analog:** `frontend/src/components/LiveCameraModal.test.tsx`

**Migrated test assertions** (`frontend/src/components/LiveCameraModal.test.tsx`, lines 22-63, 65-160):
- Replace `screen.getByRole('dialog', ...)` (lines 35, 140) with `screen.getByRole('region', ...)`.
- Preserve all 4 existing test suites: Live/Drill toggle + `text-base` on `<select>` + `onRadarUpdate`, missing `getUserMedia` graceful fallback banner, Practice Demo advancing timers + `live-radar-status-pill` hits update, and Indonesian localization + Voice Ready (zero jargon).
- Add new tests for:
  - One-shot auto-minimize when Practice Demo / Camera starts (`onMinimize` called once)
  - Minimized `media-dock-mini-player` showing Drill Feed stroke summary (D-04), `dock-expand`, and `dock-stop`
  - Single `<video>` DOM node `Object.is` identity across `expanded` ↔ `minimized`
  - Zero `#FACC15` classes in both `green` and `dark` themes (`container.innerHTML` check from `SettingsDrawer.test.tsx` line 360)

---

### `frontend/src/components/VideoAnalysisDock.tsx` (component, request-response / file-I/O)

**Analogs:** `frontend/src/components/VideoAnalysisModal.tsx` (UI controls & timeline) + `frontend/src/components/CoachingPeekBar.tsx` (themed Row `<section>` bar)

**Controls & accessibility pattern** (`frontend/src/components/VideoAnalysisModal.tsx`, lines 333-482):
- Preserve `data-testid="video-offline-notice"`, `#video-clip-input` (`accept="video/mp4,video/quicktime,.mp4,.mov"`), `role="alert"` error box, `role="progressbar"` (`aria-valuemin={0}`, `aria-valuemax={100}`, `aria-valuenow={progressPct}`), and timeline list with `getLocalizedStrokeName(ev.incoming_core_type_code, language)`.
- Delegate all state/upload/polling/stepper logic to `useVideoAnalysis({ onLoadTimelineEvent, onAutoCollapse: onMinimize, pollIntervalMs, language })`.
- Replace blocking modal wrapper (`fixed inset-0`, `role="dialog"`) with `<section role="region" data-testid={isMinimized ? 'video-rally-stepper' : 'video-analysis-dock'} aria-label={t('video.dialogAria', language)} className={... chrome.surfaceBar}>`.
- When `isMinimized`:
  - If `isBusy` (`uploading | finalizing | polling`): render `56px` progress strip (`Loader2` + truncated status + `{progressPct}%` + `dock-expand` + `dock-close`) keeping upload/poll alive (D-08).
  - Else if `timeline.length > 0`: render `56px` `< Prev | Shot N/M · LocalizedStroke | Next >` stepper (`stepper-prev`, `stepper-label`, `stepper-next`, `dock-expand`, `dock-close`) with `min-h-[48px] min-w-[48px]` buttons and `flex-1 min-w-0 truncate` center label (D-07).
- Replace all `#FACC15` classes (lines 314, 326, 389, 410, 433, 474) with `getChromeTokens(theme)` (`chrome.accentSolid`, `chrome.surfaceControl`, `chrome.surfaceCardActive`, `chrome.warningBadge`, `chrome.focusRing`, `bg-emerald-600`).

---

### `frontend/src/components/VideoAnalysisDock.test.tsx` (test, request-response / file-I/O)

**Analog:** `frontend/src/components/VideoAnalysisModal.test.tsx`

**Migrated test assertions** (`frontend/src/components/VideoAnalysisModal.test.tsx`, lines 11-185):
- Replace `screen.getByRole('dialog', ...)` (lines 21, 61) with `screen.getByRole('region', ...)`.
- Preserve all 3 existing test suites: `> 50 MB` / non-MP4/MOV rejection with zero network calls, offline sample rally in Indonesian (`language="id"`), and online 2-chunk upload + finalize + poll completion.
- Update sample/completion assertions for D-06: verify `onLoadTimelineEvent` is called immediately with `SAMPLE_MATCH_TIMELINE[0]` and `onMinimize` is called automatically.
- Add new tests for minimized `video-rally-stepper` (`stepper-prev` disabled at Shot 1, `stepper-next` stepping to Shot 2 and calling `onLoadTimelineEvent`, `stepper-next` disabled at Shot M, `dock-expand`, `dock-close`), minimized upload progress strip (D-08), and zero `#FACC15` across Green/Dark themes.

---

### `frontend/src/App.tsx` (component / root shell, event-driven)

**Analog:** `frontend/src/App.tsx` (in-place modification)

**Lazy import pattern** (`frontend/src/App.tsx`, lines 17-39):
```typescript
const CourtCalibrationModal = lazy(() =>
  import('./components/CourtCalibrationModal').then((m) => ({
    default: m.CourtCalibrationModal,
  }))
);
```
Replace `LiveCameraModal` and `VideoAnalysisModal` lazy imports (lines 23-33) with a single lazy `PersistentMediaDockHost` import:
```typescript
const PersistentMediaDockHost = lazy(() =>
  import('./components/PersistentMediaDockHost').then((m) => ({
    default: m.PersistentMediaDockHost,
  }))
);
```

**Reactive homography state pattern** (`frontend/src/App.tsx`, lines 14, 55-57, 247-256):
```typescript
import {
  loadStoredHomography,
  type HomographyMatrix,
} from './perception/homography';
...
  const [homography, setHomography] = useState<HomographyMatrix | null>(
    () => loadStoredHomography()?.matrix ?? null
  );
  const isCalibrated = homography !== null;
```
In `CourtCalibrationModal`'s `onCalibrated` callback (line 253), update `setHomography(loadStoredHomography()?.matrix ?? null)` so any active camera dock receives the new matrix immediately (D-10).

**Row 2 anchor & Suspense fallback pattern** (`frontend/src/App.tsx`, lines 96-100):
```tsx
      {/* Row 2: PersistentMediaDockHost slot */}
      <div
        data-testid="media-dock-slot"
        className="shrink-0 z-20 w-full empty:hidden"
      >
        {dock.activeMode !== 'none' && (
          <Suspense fallback={<div data-testid="media-dock-loading" ... />}>
            <PersistentMediaDockHost ... />
          </Suspense>
        )}
      </div>
```
Notice z-index changes from `z-10` to `z-20` (still below `CoachingPeekBar` expanded `z-30`, dialogs `z-50`, and `AudioCueBanner` `z-[70]`), and when `dock.activeMode === 'none'` the div has zero children so `empty:hidden` keeps Row 2 at `0px`.

---

### `frontend/src/App.test.tsx` (test, event-driven)

**Analog:** `frontend/src/App.test.tsx` (in-place extension)

**Existing shell & interaction test pattern** (`frontend/src/App.test.tsx`, lines 9-45, 88-123):
```typescript
    const header = screen.getByRole('banner');
    const mediaDockSlot = screen.getByTestId('media-dock-slot');
    const courtStage = screen.getByTestId('court-stage');
    const actionStrip = screen.getByTestId('court-action-strip');
    const peekBar = screen.getByTestId('coaching-peek-bar');
```
Extend `App.test.tsx` to verify:
- Opening Live Camera or Match Video Analysis from `SettingsDrawer` mounts `PersistentMediaDockHost` inside `media-dock-slot` (Row 2) while keeping `court-stage` and `court-action-strip` visible and interactive (D-12).
- Opening Sample Rally collapses to `video-rally-stepper`, stepping `stepper-next` updates the court, and `Reset Rally` works without closing the dock.
- Zero `#FACC15` anywhere in `container.innerHTML` even with the dock open in both Green and Dark themes.

---

### `frontend/src/components/SettingsDrawer.tsx` (component, event-driven)

**Analog:** `frontend/src/components/SettingsDrawer.tsx` (in-place modification)

**Status pill & card header pattern** (`frontend/src/components/SettingsDrawer.tsx`, lines 109-111, 463-499, 528-545):
```tsx
  const readyBadgeClass = isDark
    ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
    : 'border-emerald-600/35 bg-emerald-50 text-emerald-800';
...
        {/* Live Camera Coach & Court Line Setup */}
        <div className={`rounded-xl border p-3 space-y-2 ${chrome.surfaceCard}`}>
          <div className="flex items-center justify-between gap-2">
            <span className={`text-xs font-semibold ${chrome.textSecondary}`}>
              {t('settings.liveCameraCoach', language)}
            </span>
            <span
              data-testid="calibration-status-badge"
              className={`rounded-full border px-2 py-0.5 text-[11px] font-semibold ${
                isCalibrated ? readyBadgeClass : neutralPillClass
              }`}
            >
              {isCalibrated
                ? t('settings.courtSetupReady', language)
                : t('settings.courtSetupNeeded', language)}
            </span>
          </div>
```
Add optional `activeDockMode?: MediaDockMode` prop (default `'none'`). When `activeDockMode === 'camera'`, render `<span data-testid="camera-dock-active-badge" className={... readyBadgeClass}>{t('dock.activeBadge', language)}</span>` alongside the Live Camera trigger; when `activeDockMode === 'video'`, render `<span data-testid="video-dock-active-badge" className={... readyBadgeClass}>{t('dock.activeBadge', language)}</span>` in the Match Video Analysis card header (D-14).

---

### `frontend/src/components/SettingsDrawer.test.tsx` (test, event-driven)

**Analog:** `frontend/src/components/SettingsDrawer.test.tsx` (in-place extension)

**`makeProps` factory & badge assertion pattern** (`frontend/src/components/SettingsDrawer.test.tsx`, lines 18-40, 257-276):
```typescript
function makeProps(overrides = {}) {
  return {
    isOpen: true,
    ...
    ...overrides,
  };
}
```
Extend with a test passing `activeDockMode: 'camera'` and `activeDockMode: 'video'` to assert `camera-dock-active-badge` / `video-dock-active-badge` renders `Running` (and localized `Aktif` / `กำลังทำงาน`) with zero `#FACC15` and zero forbidden jargon.

---

### `frontend/src/i18n/translations.ts` & `frontend/src/i18n/translations.test.ts` (config / test, transform)

**Analog:** `frontend/src/i18n/translations.ts` (lines 10-160, 851-864) & `frontend/src/i18n/translations.test.ts` (lines 28-52)

**Dictionary & interpolation pattern** (`frontend/src/i18n/translations.ts`, lines 851-864):
```typescript
export function t(
  key: TranslationKey,
  language: Language = 'en',
  params?: Record<string, string | number>
): string {
  const lang = resolveLanguage(language);
  const template = TRANSLATIONS[lang][key] ?? TRANSLATIONS.en[key] ?? String(key);
  if (!params) {
    return template;
  }
  return template.replace(/\{(\w+)\}/g, (match, token: string) =>
    token in params ? String(params[token]) : match
  );
}
```
Add all 12+ `dock.*` keys from `17-UI-SPEC.md` (lines 194-207) — plus optional consolidated `camera.*` keys — to `EN_MESSAGES`, `ID_MESSAGES`, `MS_MESSAGES`, and `TH_MESSAGES`. TypeScript enforces `Record<TranslationKey, string>` completeness across all 4 language maps, and `translations.test.ts` automatically validates 100% key parity and zero forbidden jargon across `EN`/`ID`/`MS`/`TH`.

---

## Shared Patterns

### Theme Chrome Tokens (Zero `#FACC15` Guardrail)
**Source:** `frontend/src/utils/themeTokens.ts` (lines 28-57, 108-177, 201-203)
**Apply to:** `PersistentMediaDockHost.tsx`, `LiveCameraDock.tsx`, `VideoAnalysisDock.tsx`, `SettingsDrawer.tsx`, `App.tsx` (loading strip)
```typescript
export function getChromeTokens(theme?: CourtTheme | string): ChromeTokens {
  return CHROME_TOKENS[theme as CourtTheme] ?? CHROME_TOKENS.green;
}
```
Key tokens to use across all dock surfaces:
- Bar container: `chrome.surfaceBar`
- Inner panels/cards: `chrome.surfaceCard`, active shot row: `chrome.surfaceCardActive`
- Secondary buttons (Expand, Minimize, Close, Prev, Next, Practice Demo, Try Sample): `chrome.surfaceControl`
- `<select>` inputs: `chrome.surfaceInput` + `text-base` (`16px`)
- Primary CTAs & active toggle segment: `chrome.accentSolid`
- Running/active badges: `chrome.accentSoft`
- Uncalibrated notice / Offline Sample notice: `chrome.warningBadge` / `chrome.goldBadge`
- Stop Camera / Error banners: `chrome.dangerSoft`
- Focus rings on all buttons/inputs: `focus:outline-none focus-visible:ring-2 ${chrome.focusRing}`

### Zero-Jargon 4-Language Localization
**Source:** `frontend/src/i18n/translations.ts` (lines 851-879)
**Apply to:** All dock components, `useVideoAnalysis`, `SettingsDrawer`, `App.tsx` loading strip
```typescript
import { getLocalizedStrokeName, t } from '../i18n/translations';
// Usage:
t('dock.shotProgress', language, { current: activeIndex + 1, total: timeline.length })
getLocalizedStrokeName(event.incoming_core_type_code, language)
```

### Mobile Touch-Target & `360px` Overflow Guardrails
**Source:** `frontend/src/App.tsx` (lines 143-170), `frontend/src/components/SettingsDrawer.tsx` (lines 215-235, 324-330)
**Apply to:** All interactive controls in `LiveCameraDock.tsx`, `VideoAnalysisDock.tsx`, `SettingsDrawer.tsx`
- Every button: `min-h-[48px] min-w-[48px]` (icon buttons) or `min-h-[48px]` (full-width CTAs)
- Every `<select>`: `text-base` (`16px`) — never `text-sm` (prevents iOS Safari auto-zoom)
- Flex text children inside `360px` rows: `min-w-0 flex-1 truncate` so Thai/Indonesian/Malay strings never overflow horizontally

### Stable Callback Ref Pattern in Long-Lived Hooks
**Source:** `frontend/src/hooks/useLivePerception.ts` (lines 147-153)
**Apply to:** `useVideoAnalysis.ts`, `LiveCameraDock.tsx`
```typescript
const onLoadTimelineEventRef = useRef(onLoadTimelineEvent);
onLoadTimelineEventRef.current = onLoadTimelineEvent;
```
Prevents stale closures in async upload/poll loops and prevents `useEffect` dependency churn from restarting active media sessions.

---

## No Analog Found

None — all 16 new/modified files have direct exact or role-match analogs in `frontend/src/`.

---

## Metadata

**Analog search scope:** `frontend/src/App.tsx`, `frontend/src/hooks/`, `frontend/src/components/`, `frontend/src/utils/themeTokens.ts`, `frontend/src/i18n/`
**Files scanned:** 12 files read in full or targeted non-overlapping ranges
**Pattern extraction date:** 2026-12-08
