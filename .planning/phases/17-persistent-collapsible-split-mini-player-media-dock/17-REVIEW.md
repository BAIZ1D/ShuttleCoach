---
phase: 17-persistent-collapsible-split-mini-player-media-dock
reviewed: 2026-12-08T01:12:00Z
depth: standard
files_reviewed: 8
files_reviewed_list:
  - frontend/src/App.tsx
  - frontend/src/components/LiveCameraDock.tsx
  - frontend/src/components/PersistentMediaDockHost.tsx
  - frontend/src/components/SettingsDrawer.tsx
  - frontend/src/components/VideoAnalysisDock.tsx
  - frontend/src/hooks/useMediaDockController.ts
  - frontend/src/hooks/useVideoAnalysis.ts
  - frontend/src/i18n/translations.ts
findings:
  critical: 0
  warning: 5
  info: 3
  total: 8
status: issues_found
---

# Phase 17: Code Review Report

**Reviewed:** 2026-12-08T01:12:00Z
**Depth:** standard
**Files Reviewed:** 8
**Status:** issues_found

## Summary

Reviewed all 8 non-test source files created or modified in `frontend/src/` across Phase 17 commits `6e072bd` through `f4cbd42` (plus cross-referenced `useLivePerception.ts`, `tier2Client.ts`, and `themeTokens.ts`). No critical security, crash, or data-loss defects were found. The DOM-identity invariant preserving `<video>` across `LiveCameraDock` expand/minimize transitions, lazy loading of `PersistentMediaDockHost`, complete 4-language (`EN`/`ID`/`MS`/`TH`) dock copy, and clean removal of legacy modals (`LiveCameraModal`/`VideoAnalysisModal`) are well-structured.

Five warnings and three info items were identified:
- **State lifecycle & concurrency:** `useMediaDockController` retains stale `cameraLaunch` requests across dock close/reopen cycles, causing "Start Live Camera" to replay a previous Drill Mode launch; `useVideoAnalysis` uses a boolean `cancelledRef` that can allow a cancelled async upload/poll run to corrupt a restarted run, and evaluates `isOffline` without subscribing to `online`/`offline` events.
- **UI & theme correctness:** `VideoAnalysisDock` renders conflicting raw vs. mapped percentages during polling (`(50%) (85%)`), and `App.tsx` / `VideoAnalysisDock.tsx` use Tailwind's OS-driven `dark:` variant instead of the app's `theme` state.
- **Minor quality & accessibility:** Secondary buttons in `LiveCameraDock` use `min-h-[40px]` (< 44px touch-target floor), `handleStopAndClose`/`handleCloseIdle` are duplicated, and `VideoAnalysisDock`'s `role="progressbar"` lacks an accessible label.

## Narrative Findings (AI reviewer)

### Warnings

#### WR-01: Stale `cameraLaunch` replayed when reopening Live Camera after a Drill Mode session

**File:** `frontend/src/hooks/useMediaDockController.ts:25-35, 50-53` and `frontend/src/components/LiveCameraDock.tsx:197-219`
**Issue:** When `dock.openCamera({ mode: 'drill', drillStroke })` is called from `DrillPlanModal`, `cameraLaunch` is set to `{ id: N, mode: 'drill', drillStroke }`. Neither `close()`, `openVideo()`, nor a subsequent `openCamera()` without options clears `cameraLaunch`. Because `PersistentMediaDockHost` unmounts `LiveCameraDock` whenever `activeMode !== 'camera'`, `LiveCameraDock`'s `lastLaunchIdRef` resets to `0` on remount. Reopening "Start Live Camera" from `SettingsDrawer` (`dock.openCamera()`) therefore replays the stale `cameraLaunch` and silently forces the dock into Drill Mode with the previous stroke instead of Live Match mode.
**Fix:** Reset `cameraLaunch` when closing/switching modes or opening the camera without explicit launch options:
```ts
const openCamera = useCallback((options?: OpenCameraOptions) => {
  setActiveMode('camera');
  setDockState('expanded');
  if (options?.mode !== undefined || options?.drillStroke !== undefined) {
    setCameraLaunch((prev) => ({
      id: prev.id + 1,
      mode: options.mode,
      drillStroke: options.drillStroke,
    }));
  } else {
    setCameraLaunch({ id: 0 });
  }
}, []);

const openVideo = useCallback(() => {
  setActiveMode('video');
  setDockState('expanded');
  setCameraLaunch({ id: 0 });
}, []);

const close = useCallback(() => {
  setActiveMode('none');
  setDockState('expanded');
  setCameraLaunch({ id: 0 });
}, []);
```

#### WR-02: Boolean `cancelledRef` in `useVideoAnalysis` allows a cancelled upload/poll run to corrupt a restarted run

**File:** `frontend/src/hooks/useVideoAnalysis.ts:116, 215, 231-323, 370-377`
**Issue:** `useVideoAnalysis` guards async continuations with a single boolean `cancelledRef`. If `cancelAndReset()` is called while a network request (`requestVideoUploadSession`, `uploadVideoChunk`, `finalizeVideoUpload`, or `pollVideoSession`) is still in flight, `phase` immediately resets to `'idle'`. Starting a new `uploadAndAnalyze()` before the previous fetch resolves flips `cancelledRef.current` back to `false`, allowing the superseded run to resume and overwrite `progressPct`, `statusMessage`, `timeline`, `activeIndex`, and `pollTimerRef`.
**Fix:** Use a monotonic numeric `runIdRef` (matching `sessionTokenRef` in `useLivePerception.ts`):
```ts
const runIdRef = useRef(0);

// In unmount effect and cancelAndReset:
runIdRef.current += 1;
clearPendingPollTimer();

// At start of uploadAndAnalyze:
const runId = ++runIdRef.current;
// After every await:
if (runIdRef.current !== runId) return;
```

#### WR-03: `isOffline` in `useVideoAnalysis` does not react to `online` / `offline` network changes

**File:** `frontend/src/hooks/useVideoAnalysis.ts:144`
**Issue:** `const isOffline = !canAttemptNetwork();` is computed synchronously during render without subscribing to `window` `online`/`offline` events. Because `VideoAnalysisDock` stays mounted persistently while the user works on the court, regaining or losing connectivity will leave `isOffline` (and therefore the offline banner and disabled Upload button) stale until an unrelated state update forces a re-render.
**Fix:** Track connectivity in React state with `online`/`offline` listeners:
```ts
const [isOffline, setIsOffline] = useState(() => !canAttemptNetwork());

useEffect(() => {
  if (typeof window === 'undefined') return;
  const syncNetwork = () => setIsOffline(!canAttemptNetwork());
  window.addEventListener('online', syncNetwork);
  window.addEventListener('offline', syncNetwork);
  return () => {
    window.removeEventListener('online', syncNetwork);
    window.removeEventListener('offline', syncNetwork);
  };
}, []);
```

#### WR-04: Conflicting duplicate percentages displayed during video polling

**File:** `frontend/src/hooks/useVideoAnalysis.ts:314-316` and `frontend/src/components/VideoAnalysisDock.tsx:90-92, 312-318`
**Issue:** During polling, `useVideoAnalysis` embeds the raw backend percentage in `statusMessage` (`"${t('video.analyzing', language)} (${statusRes.progress_pct}%)"`), while `VideoAnalysisDock` also renders the mapped overall `progressPct` (`70..100`). In minimized mode (lines 90-92), this displays `"Analyzing match video… (50%) (85%)"`; in expanded mode (lines 312-318), two different percentages appear on the same status row.
**Fix:** Omit the parenthesized raw percentage from `statusMessage` during polling so the mapped `progressPct` is the single source of truth:
```ts
// frontend/src/hooks/useVideoAnalysis.ts:314
setStatusMessage(t('video.analyzing', language));
```

#### WR-05: `dark:text-emerald-400` responds to OS `prefers-color-scheme` instead of in-app `theme`

**File:** `frontend/src/App.tsx:101` and `frontend/src/components/VideoAnalysisDock.tsx:84, 303, 308`
**Issue:** The app manages dark mode via React `theme: 'green' | 'dark'` state and `getChromeTokens(theme)` rather than a `.dark` root class. Using Tailwind's `dark:text-emerald-400` on `Loader2` and `CheckCircle2` icons follows the OS color scheme instead of the selected in-app court theme, creating mismatched icon contrast whenever OS theme and app theme differ.
**Fix:** Branch explicitly on `theme` (matching `App.tsx:184`):
```tsx
className={`h-4 w-4 shrink-0 animate-spin ${
  theme === 'dark' ? 'text-emerald-400' : 'text-emerald-700'
}`}
```

### Info

#### IN-01: Secondary buttons in `LiveCameraDock` and file picker button in `VideoAnalysisDock` use `min-h-[40px]`

**File:** `frontend/src/components/LiveCameraDock.tsx:456, 533, 578, 598` and `frontend/src/components/VideoAnalysisDock.tsx:247`
**Issue:** `Court Line Setup`, `Try Again`, `Voice Cues`, and `Test Voice` in `LiveCameraDock` (plus `file:min-h-[40px]` in `VideoAnalysisDock`) use `40px` minimum height, below the `44px` mobile touch-target floor used elsewhere (`SettingsDrawer` uses `min-h-[48px]` for the same actions).
**Fix:** Raise these controls to `min-h-[44px]` or `min-h-[48px]`.

#### IN-02: Duplicated close handlers in `LiveCameraDock`

**File:** `frontend/src/components/LiveCameraDock.tsx:245-253`
**Issue:** `handleStopAndClose` and `handleCloseIdle` execute the exact same two statements (`stop(); onClose();`).
**Fix:** Remove `handleCloseIdle` and wire `dock-close` directly to `handleStopAndClose`.

#### IN-03: Missing accessible label on `VideoAnalysisDock` progress bar

**File:** `frontend/src/components/VideoAnalysisDock.tsx:320-325`
**Issue:** The `role="progressbar"` container sets `aria-valuemin`, `aria-valuemax`, and `aria-valuenow` without `aria-label` or `aria-labelledby`.
**Fix:** Add `aria-label={analysis.statusMessage ?? t('video.analyzing', language)}` to the `role="progressbar"` element.

---

_Reviewed: 2026-12-08T01:12:00Z_
_Reviewer: the agent (gsd-code-reviewer)_
_Depth: standard_
