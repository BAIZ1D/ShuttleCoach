# Architecture Research: v2.1 Mobile UX Overhaul, Persistent Media Dock & Zero-Clipping Shell

**Domain:** Offline-First Mobile PWA — Interactive Tactical Court + Persistent Live Camera / Video Analysis Dock
**Researched:** 2026-11-20
**Confidence:** HIGH (grounded in direct inspection of `frontend/src/` and Vite/React 19 runtime constraints)

---

## Executive Diagnosis: Why Live Camera & Video Analysis Currently Break

The user-reported failure — *"when the modal opens I can't see the main screen, and when I close it, it stops working"* — is caused by **four concrete architectural defects** in the v2.0 modal lifecycle:

### 1. Live Camera Teardown & Full-Screen Occlusion
- **Conditional Unmounting ([`App.tsx:210-240`](file:///Users/baizid_alhamid/Downloads/GSE%20Project/frontend/src/App.tsx#L210-L240)):** `{isLiveCameraOpen && <Suspense><LiveCameraModal ... /></Suspense>}` destroys the component subtree the instant the modal closes.
- **Engine Bound to Modal Lifecycle ([`LiveCameraModal.tsx:74-114`](file:///Users/baizid_alhamid/Downloads/GSE%20Project/frontend/src/components/LiveCameraModal.tsx#L74-L114)):** `useLivePerception` is instantiated *inside* `LiveCameraModal`. Closing the modal triggers `stop()` three separate ways: `handleClose()` (line 112), the `useEffect` watching `isOpen` (line 95), and `useLivePerception`'s unmount cleanup ([`useLivePerception.ts:185-189`](file:///Users/baizid_alhamid/Downloads/GSE%20Project/frontend/src/hooks/useLivePerception.ts#L185-L189)), which cancels `requestAnimationFrame`, clears `demoTimerRef`, stops every `MediaStreamTrack`, clears `videoElRef.current.srcObject`, and closes `PoseTracker`.
- **Opaque Full-Screen Backdrop ([`LiveCameraModal.tsx:129`](file:///Users/baizid_alhamid/Downloads/GSE%20Project/frontend/src/components/LiveCameraModal.tsx#L129)):** `fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm` completely hides `CourtCanvas` and `CourtOverlay` while `onRadarUpdate` is actively mutating board state underneath.

### 2. Video Analysis State Wipe & Forced Close on Timeline Selection
- **Local Modal State Wipe ([`App.tsx:242-259`](file:///Users/baizid_alhamid/Downloads/GSE%20Project/frontend/src/App.tsx#L242-L259), [`VideoAnalysisModal.tsx:64-91`](file:///Users/baizid_alhamid/Downloads/GSE%20Project/frontend/src/components/VideoAnalysisModal.tsx#L64-L91)):** `selectedFile`, `phase`, `progressPct`, `timeline`, and `pollTimerRef` all live inside `VideoAnalysisModal`. Closing sets `cancelledRef.current = true`, aborts in-flight chunked uploads/polling, and wipes the extracted `timeline` array on unmount.
- **Self-Destructing Shot Inspection ([`VideoAnalysisModal.tsx:431-434`](file:///Users/baizid_alhamid/Downloads/GSE%20Project/frontend/src/components/VideoAnalysisModal.tsx#L431-L434)):** Clicking **"Load onto Court"** executes `onLoadTimelineEvent(ev); handleClose();`. To step to the next shot in the same rally, the user must reopen Settings -> Video Analysis and re-upload or re-load the sample timeline from scratch.

### 3. Radar-to-Board Sync Bugs (Race, Overwrite & Frame-Spam)
- **Non-Atomic Multi-Setter Sync ([`App.tsx:225-237`](file:///Users/baizid_alhamid/Downloads/GSE%20Project/frontend/src/App.tsx#L225-L237)):** `onRadarUpdate` invokes up to 4 separate setters (`setPlayerPosition`, `setShuttlePosition`, `setOpponentPosition`, `selectStroke`). It unconditionally overwrites shuttle position with `update.playerX/playerY`, even when `independentShuttle` is active.
- **Conflated Hit Coordinates ([`useLivePerception.ts:502-525`](file:///Users/baizid_alhamid/Downloads/GSE%20Project/frontend/src/hooks/useLivePerception.ts#L502-L525)):** On a detected shuttle hit, `emitClassifiedHit` passes shuttle `landingX, landingY` as `pX, pY` into `playerX, playerY` of `LiveRadarUpdate`, snapping the player puck onto the shuttle landing point instead of keeping player ankle position distinct from shuttle landing coordinates.
- **Unthrottled 60fps Drill Emissions ([`useLivePerception.ts:529-535`](file:///Users/baizid_alhamid/Downloads/GSE%20Project/frontend/src/hooks/useLivePerception.ts#L529-L535)):** In `drill` mode, `onRadarUpdateRef.current(...)` fires on *every* `requestAnimationFrame` tick (~30–60 Hz), triggering 30–60 ONNX worker `predict(query)` calls/sec and writing `recordWeakness()` ([`useTacticalBoard.ts:180-193`](file:///Users/baizid_alhamid/Downloads/GSE%20Project/frontend/src/hooks/useTacticalBoard.ts#L180-L193)) to `localStorage` on every frame.
- **Stale Homography Cache ([`LiveCameraModal.tsx:69-72`](file:///Users/baizid_alhamid/Downloads/GSE%20Project/frontend/src/components/LiveCameraModal.tsx#L69-L72)):** `storedHomography` is only read when `isOpen` changes, so recalibrating the court does not propagate into an already-mounted perception session.

### 4. Fixed-Overlay Viewport Collisions & Mobile Clipping
- **Four Competing `position: fixed` Layers ([`App.tsx:76-139`](file:///Users/baizid_alhamid/Downloads/GSE%20Project/frontend/src/App.tsx#L76-L139)):** `TopCornerControls` (`fixed top-3`), `AudioCueBanner` (`fixed top-16 whitespace-nowrap`), the floating action cluster (`fixed bottom-20 right-3`), and `CoachingPeekBar` (`fixed bottom-0 h-16`) all float independently over `<main>` without `env(safe-area-inset-*)` padding.
- **360px Overflow & Duplicate Controls:** The floating `"Change Shot (defensive_clear)"` + `"Reset Rally"` cluster ([`App.tsx:107-126`](file:///Users/baizid_alhamid/Downloads/GSE%20Project/frontend/src/App.tsx#L107-L126)) exceeds 360px width when combined with long stroke names and duplicates the SVG `"Change Shot"` pill inside [`CourtCanvas.tsx:336-379`](file:///Users/baizid_alhamid/Downloads/GSE%20Project/frontend/src/components/CourtCanvas.tsx#L336-L379).

---

## Standard Architecture (v2.1 Target)

### System Overview

Replace the flat fixed-overlay canvas + blocking modals with a **4-Row Flex-Column Viewport Shell** and a **Persistent Lazy-Mounted Media Dock Host**.

```
┌──────────────────────────────────────────────────────────────────────┐
│  <main class="h-[100dvh] flex flex-col overflow-hidden safe-areas">  │
├──────────────────────────────────────────────────────────────────────┤
│  ROW 1: TopHeaderBar (shrink-0, in-flow, safe-top)                   │
│  [Persona Selector]   [Quick Camera/Video Pill]   [Settings + Dot]   │
├──────────────────────────────────────────────────────────────────────┤
│  ROW 2: PersistentMediaDockHost (shrink-0, in-flow, LAZY CHUNK)      │
│  Mounted while activeSource !== 'none'; NEVER unmounted on collapse! │
│  ┌────────────────────────────────────────────────────────────────┐  │
│  │ Expanded Strip (~180-220px):                                   │  │
│  │  • Camera: live <video> + mode/drill controls + Voice + [Min]  │  │
│  │  • Video:  upload/sample + compact scrubber + shot stepper     │  │
│  ├────────────────────────────────────────────────────────────────┤  │
│  │ Mini-Player Strip (52px):                                      │  │
│  │  • Camera: tiny live <video> thumb (72x40) + LIVE/Hits + [Exp] │  │
│  │  • Video:  Shot 2/5 pill + [< Prev] [Next >] + [Exp] + [Stop]  │  │
│  └────────────────────────────────────────────────────────────────┘  │
├──────────────────────────────────────────────────────────────────────┤
│  ROW 3: TacticalCourtStage (flex-1 min-h-0, relative)                │
│  • Auto-resizes cleanly via SVG preserveAspectRatio="xMidYMid meet"  │
│  • CourtCanvas (BWF Tournament Mat + Labeled Tactical Zones)         │
│  • CourtOverlay (Incoming Shot Arrow + #1/#2/#3 Return Arrows + %)   │
│  • Inline compact bottom-edge ActionBar (Change Shot | Reset)        │
│  • Non-clipping AudioCueToast (constrained max-w-[calc(100%-24px)])  │
├──────────────────────────────────────────────────────────────────────┤
│  ROW 4: CoachingPeekBar (shrink-0, in-flow, safe-bottom)             │
│  • 64px Peek Header -> expands upward as bottom sheet overlay        │
└──────────────────────────────────────────────────────────────────────┘

Secondary Utility Modals (truly modal by nature — keep lazy-loaded):
  • SettingsDrawer (slide-over)
  • CourtCalibrationModal (4-point homography setup; bumps calibrationVersion)
  • DrillPlanModal (weakness review -> activates MediaDockHost in camera+drill)
  • RadialStrokeWheel (quick incoming shot picker)
```

### Component Responsibilities

| Component / Hook | Responsibility | Lifecycle & Bundle |
|------------------|----------------|--------------------|
| [`App.tsx`](file:///Users/baizid_alhamid/Downloads/GSE%20Project/frontend/src/App.tsx) | Composes the 4-row flex shell, owns `useTacticalBoard` + lightweight `useMediaDockController` (`activeSource`, `dockDisplayMode`, `calibrationVersion`). | Main shell (`<= 200 KB` gzip) |
| `useTacticalBoard` | Single source of truth for `TacticalQuery`, ONNX worker predictions, voice cues, weakness profiler, and **atomic** `applyRadarUpdate` / `applyTimelineEvent` actions. | Main shell |
| `useMediaDockController` *(new, ~1 KB)* | Lightweight state machine in main shell: `activeSource: 'none' \| 'camera' \| 'video'`, `displayMode: 'expanded' \| 'mini'`, `cameraPreset` (`live`/`drill`, `drillStroke`), `calibrationVersion`. | Main shell |
| `PersistentMediaDockHost` *(new, lazy)* | Dynamically imported via `React.lazy` only when `activeSource !== 'none'`. Stays mounted across `'expanded' <-> 'mini'` transitions; unmounts **only** on explicit Stop/Close (`activeSource = 'none'`). | Lazy chunk (`media-dock`) |
| `LiveCameraDock` *(replaces `LiveCameraModal`)* | Instantiates `useLivePerception`, owns the **single persistent `<video>` element** whose CSS wrapper switches between expanded preview and mini-player thumbnail without remounting the DOM node. | Lazy chunk (`media-dock`) |
| `useVideoAnalysis` *(new, in lazy chunk)* | Owns chunked upload, polling loop, `AbortController`, extracted `timeline[]`, `activeEventIndex`, and `URL.createObjectURL(file)` cleanup. Survives collapse/expand and shot stepping. | Lazy chunk (`media-dock`) |
| `VideoAnalysisDock` *(replaces `VideoAnalysisModal`)* | Renders expanded upload/timeline panel or 52px mini-player stepper (`Shot 2/5`, `< Prev`, `Next >`, `Expand`, `Close`) synced to the live court. | Lazy chunk (`media-dock`) |

---

## Recommended Project Structure

```
frontend/src/
├── App.tsx                             # 4-row flex-column shell + lazy dock mount
├── hooks/
│   ├── useTacticalBoard.ts             # + atomic applyRadarUpdate() & applyTimelineEvent()
│   ├── useMediaDockController.ts       # NEW (~1 KB): dock state machine (main shell)
│   ├── useLivePerception.ts            # FIXED: separate shuttle/player coords + drill throttle
│   ├── useVideoAnalysis.ts             # NEW: persistent upload/poll/timeline/stepper state
│   ├── useCourtPointers.ts             # Unchanged pointer drag/tap geometry
│   └── useOfflineStatus.ts             # Unchanged offline/SW status
├── components/
│   ├── TopHeaderBar.tsx                # Replaces fixed TopCornerControls (in-flow + safe-top)
│   ├── dock/
│   │   ├── PersistentMediaDockHost.tsx # Lazy entry: switches Camera vs Video dock
│   │   ├── LiveCameraDock.tsx          # Replaces LiveCameraModal (single <video> node)
│   │   └── VideoAnalysisDock.tsx       # Replaces VideoAnalysisModal (persistent stepper)
│   ├── CourtCanvas.tsx                 # BWF Tournament Court + labeled zones (no duplicate pill)
│   ├── CourtOverlay.tsx                # Incoming arrow + #1/#2/#3 numbered/percentage arrows
│   ├── CoachingPeekBar.tsx             # In-flow footer + upward-expanding sheet + safe-bottom
│   ├── AudioCueBanner.tsx              # Max-width clamped toast inside CourtStage
│   ├── SettingsDrawer.tsx              # Launches dock via controller instead of modal flags
│   ├── CourtCalibrationModal.tsx       # Kept lazy; emits calibrationVersion bump
│   ├── DrillPlanModal.tsx              # Kept lazy; launches CameraDock in 'drill' mode
│   └── RadialStrokeWheel.tsx           # Kept in-shell; plain-language stroke labels
```

### Structure Rationale

- **`components/dock/`:** Groups the persistent, non-blocking media dock UI and keeps `LiveCameraDock` + `VideoAnalysisDock` behind a single `React.lazy` boundary (`PersistentMediaDockHost`), preserving the `<= 200 KB` main shell budget.
- **`hooks/useMediaDockController.ts` vs `hooks/useLivePerception.ts`:** Separating the 40-line dock state machine (in main shell) from the perception/CV/upload hooks (inside the lazy dock chunk) guarantees **zero additional bytes** in the initial PWA shell while keeping camera/video engines alive across collapse/expand.

---

## Architectural Patterns

### Pattern 1: Single-DOM-Node CSS Morphing for Persistent `<video>`

**What:** Keep one `<video ref={videoRef} playsInline muted />` mounted in the exact same React tree position inside `LiveCameraDock` regardless of whether `displayMode` is `'expanded'` or `'mini'`. Change only its container's layout classes (`h-32 w-full` vs `h-10 w-[72px] shrink-0`).
**When to use:** Whenever a live `MediaStream` (`getUserMedia`) or HTML5 `<video>` playback must transition between an expanded panel and a collapsed mini-player/PIP.
**Trade-offs:** Slightly more careful Tailwind flex layout in `LiveCameraDock`, but completely avoids stream blackouts, iOS Safari `play()` gesture re-locks, and `PoseTracker` re-initialization.

**Example:**
```tsx
// LiveCameraDock.tsx — single <video> node never unmounts between 'expanded' and 'mini'
const isMini = displayMode === 'mini';

return (
  <section
    aria-label="Live Camera Dock"
    className="shrink-0 border-b border-slate-700/80 bg-slate-900/95 px-3 py-2 text-slate-100"
  >
    <div className={isMini ? 'flex items-center gap-2.5' : 'space-y-2.5'}>
      {/* Persistent <video> wrapper — NEVER conditionally unmounted */}
      <div
        className={
          isMini
            ? 'relative h-10 w-[72px] shrink-0 overflow-hidden rounded-md bg-slate-950'
            : 'relative aspect-video max-h-40 w-full overflow-hidden rounded-xl bg-slate-950'
        }
      >
        <video
          ref={videoRef}
          playsInline
          muted
          className="h-full w-full object-cover"
        />
      </div>

      {/* Controls conditionally switch between compact 1-row bar and full controls */}
      {isMini ? (
        <CompactCameraBar status={cameraStatus} hitCount={hitCount} onExpand={onExpand} onStop={handleStopAndClose} />
      ) : (
        <ExpandedCameraControls /* mode, drill selector, start/demo/stop, voice, minimize */ />
      )}
    </div>
  </section>
);
```

### Pattern 2: Lazy-Mounted Persistent Host (Budget-Safe Lifted Lifecycle)

**What:** `App.tsx` owns only lightweight controller state (`activeSource`, `displayMode`). `PersistentMediaDockHost` is lazy-loaded when `activeSource !== 'none'` and remains mounted for the entire session (expanded or mini) until the user explicitly stops/closes the session.
**When to use:** Mobile PWAs with strict initial bundle budgets (`<= 200 KB` gzip) that also require long-lived background features (camera CV, video upload/polling).
**Trade-offs:** Switching from `'camera'` to `'video'` intentionally tears down the camera stream first (good for mobile battery and hardware locks), while minimizing either dock preserves 100% of its live state.

**Example:**
```tsx
// App.tsx — lazy chunk loads on first activation, stays mounted across collapse/expand
{dock.activeSource !== 'none' && (
  <Suspense fallback={<DockSkeletonBar />}>
    <PersistentMediaDockHost
      activeSource={dock.activeSource}
      displayMode={dock.displayMode}
      calibrationVersion={dock.calibrationVersion}
      cameraPreset={dock.cameraPreset}
      voiceEnabled={board.voiceEnabled}
      voiceStatus={board.voiceStatus}
      onToggleVoice={board.toggleVoice}
      onTestVoice={board.testVoice}
      onSetDisplayMode={dock.setDisplayMode}
      onCloseSession={dock.closeSession}
      onOpenCalibration={() => setIsCalibrationOpen(true)}
      onRadarUpdate={board.applyRadarUpdate}
      onLoadTimelineEvent={board.applyTimelineEvent}
    />
  </Suspense>
)}
```

### Pattern 3: Atomic Board Sync + Throttled Perception Emissions

**What:** Replace multi-setter `onRadarUpdate` / `onLoadTimelineEvent` closures in `App.tsx` with single atomic `useCallback` reducers (`applyRadarUpdate`, `applyTimelineEvent`) inside `useTacticalBoard.ts`, and gate continuous `drill`-mode pose updates in `useLivePerception.ts` with a spatial/temporal threshold (`>= 150 ms` OR `>= 0.12 m` movement).
**When to use:** Any real-time CV/sensor stream feeding an ONNX inference loop.
**Trade-offs:** Adds ~150 ms latency cap in continuous drill tracking (imperceptible on court), while cutting ONNX worker calls by 90% and preventing `localStorage` thrashing in `recordWeakness()`.

---

## Data Flow

### Persistent Dock-to-Court Flow

```
[User taps "Live Camera" or "Video Analysis" in Header / Settings / DrillPlan]
        │
        ▼
[useMediaDockController] sets activeSource = 'camera' | 'video', displayMode = 'expanded'
        │
        ▼ (lazy-loads chunk once; stays mounted while activeSource !== 'none')
[PersistentMediaDockHost]
   ├── LiveCameraDock (useLivePerception)
   │      • Single <video> node + PoseTracker + ShuttleKalmanTracker
   │      • Emits { playerX, playerY, opponentX?, opponentY?, shuttleX?, shuttleY?, incomingStrokeCode? }
   │      • User taps [Minimize] ──► displayMode = 'mini' (52px strip; stream & rAF keep running!)
   │      • CourtCanvas expands to fill freed flex space & updates LIVE on every hit!
   │
   └── VideoAnalysisDock (useVideoAnalysis)
          • Chunked upload / polling OR offline SAMPLE_MATCH_TIMELINE
          • Emits VideoTimelineEvent on tap OR [< Prev] / [Next >] in mini-player
          • Auto-collapses to 'mini' when user taps a shot so the court is immediately visible!
        │
        ▼ (single atomic state update)
[useTacticalBoard.applyRadarUpdate / applyTimelineEvent]
        │
        ▼ (single TacticalQuery revision)
[onnxPredictor.predict(query)] (Web Worker, <50ms)
        │
        ▼
[CourtCanvas + CourtOverlay + CoachingPeekBar + voiceCoach]
```

### Key Data Flows

1. **Camera Hit -> Live Court + Voice Cue:** `useLivePerception` detects a shuttle inflection (`HitInflectionDetector`), projects shuttle hit coordinates separately from `playerPosRef`, classifies incoming stroke via `onnxPredictor.classifyKinematic`, and calls `board.applyRadarUpdate(...)`. `useTacticalBoard` performs one atomic `setQuery`, runs tactical ONNX inference, updates `CourtOverlay` (visible immediately below the dock!), and triggers `voiceCoach.speakRecommendation`.
2. **Video Timeline Stepping (Zero Re-Upload):** `useVideoAnalysis` holds `timeline[]` and `activeIndex`. Selecting a shot in expanded mode loads it onto the court via `board.applyTimelineEvent(ev)` and smoothly collapses the dock to `'mini'` (`52px`) rather than closing/unmounting it. In mini mode, `< Prev` and `Next >` step through `timeline[activeIndex]` while watching the court arrows and win percentages update live.
3. **Live Calibration Refresh:** If the user taps "Calibrate" from the dock, `CourtCalibrationModal` opens above the shell. On save, `dock.bumpCalibrationVersion()` increments `calibrationVersion`, causing `LiveCameraDock` to reload `loadStoredHomography()?.matrix` into `homographyRef.current` immediately without restarting the camera stream.

---

## Scaling & Mobile Performance Considerations

| Constraint | Target | Architectural Guardrail |
|------------|--------|-------------------------|
| Main shell bundle | `<= 200 KB` gzip (currently `99.17 KB`) | Keep `PersistentMediaDockHost`, `useLivePerception`, `useVideoAnalysis`, and `@mediapipe/tasks-vision` strictly behind dynamic `import()` / `React.lazy`. |
| Small mobile viewports | `360x640` – `428x926` (iOS & Android) | 4-row flex column (`h-[100dvh]`) with `shrink-0` header/dock/footer and `flex-1 min-h-0` court stage; `env(safe-area-inset-top/bottom)` on header/footer; zero `whitespace-nowrap` fixed toasts. |
| ONNX inference & battery | `< 50 ms` inference, low thermal throttle | Throttle continuous `drill` pose emissions (`150 ms` / `0.12 m` delta); guard `recordWeakness()` against duplicate consecutive logs of identical `(stroke, zone)` pairs. |
| Mobile camera hardware lock | Single active `getUserMedia` stream | `activeSource` is mutually exclusive (`'none' \| 'camera' \| 'video'`); `document.visibilitychange` pauses/resumes rAF cleanly if backgrounded. |

---

## Anti-Patterns to Avoid

### Anti-Pattern 1: Conditional JSX Rendering of `<video>` Across Expanded/Mini Modes
- **What people do:** `{isMini ? <video ref={ref} className="w-16" /> : <video ref={ref} className="w-full" />}`.
- **Why it's wrong:** React unmounts and recreates the `<video>` element when toggling modes, severing `video.srcObject` and causing black frames or iOS autoplay errors.
- **Do this instead:** Render one `<video>` element in a stable tree position and toggle only CSS classes on its wrapper.

### Anti-Pattern 2: Lifting `useLivePerception` Directly into `App.tsx`
- **What people do:** Move `useLivePerception()` into `App.tsx` so it never unmounts.
- **Why it's wrong:** Pulls `useLivePerception`, `shuttleTracker`, `kinematicClassifier`, and `poseTracker` into the eager main shell chunk even for users who only use the manual tactical board.
- **Do this instead:** Keep a 1 KB `useMediaDockController` in `App.tsx` and mount `useLivePerception` inside the lazy-loaded `PersistentMediaDockHost` while `activeSource === 'camera'`.

### Anti-Pattern 3: Stacking `position: fixed` Chrome Over a Full-Height Court
- **What people do:** Place header pills, floating action buttons, banners, and a floating PIP overlay all with `position: fixed` over `<CourtCanvas />`.
- **Why it's wrong:** On 360px–390px screens, fixed elements overlap the far baseline, near baseline, and each other; adding a dock creates cascading `top-[...]` magic-number hacks.
- **Do this instead:** Use a flex-column viewport shell where Header, Collapsible Dock, Court Stage (`flex-1 min-h-0`), and Coaching Peek Bar participate in normal layout flow.

---

## Integration Points & Suggested Build Order

### Internal Boundaries

| Boundary | Contract | Notes |
|----------|----------|-------|
| `App.tsx` <-> `useMediaDockController` | `openCamera(preset?)`, `openVideo()`, `setDisplayMode('expanded' \| 'mini')`, `closeSession()`, `bumpCalibrationVersion()` | Single entry point for Header, SettingsDrawer, and DrillPlanModal. |
| `PersistentMediaDockHost` <-> `useTacticalBoard` | `applyRadarUpdate(update: LiveRadarUpdate)` & `applyTimelineEvent(event: VideoTimelineEvent)` | Atomic single `setQuery` update; preserves distinct `player` vs `shuttle` coordinates. |
| `CourtCalibrationModal` <-> `LiveCameraDock` | `calibrationVersion: number` prop | Forces `loadStoredHomography()` refresh in live session without restarting `getUserMedia`. |

### Suggested v2.1 Refactor Build Order

1. **Step 1 — State & Engine Fixes (Zero Visual Risk):**
   - Add atomic `applyRadarUpdate` and `applyTimelineEvent` to `useTacticalBoard.ts` (plus duplicate-weakness guard).
   - Fix `useLivePerception.ts`: separate `shuttleX/shuttleY` from `playerX/playerY` on hit events, throttle `drill` mode emissions (`150 ms` / `0.12 m`), and accept reactive `homography` updates.
   - Extract `useVideoAnalysis.ts` hook with `AbortController` and `activeEventIndex` stepper.
2. **Step 2 — 4-Row Zero-Clipping Flex Shell:**
   - Refactor `App.tsx` into the 4-row `h-[100dvh] flex flex-col` shell with `env(safe-area-inset-*)` support.
   - Replace fixed `TopCornerControls` with in-flow `TopHeaderBar` (including direct Camera/Video dock shortcut).
   - Remove the duplicate SVG `"Change Shot"` pill in `CourtCanvas.tsx` and move the compact action cluster into the court stage's bottom edge with 360px-safe wrapping.
3. **Step 3 — Persistent Collapsible Media Dock:**
   - Create `useMediaDockController.ts` (main shell) and lazy `components/dock/PersistentMediaDockHost.tsx`.
   - Build `LiveCameraDock.tsx` (single `<video>` node morphing between expanded strip and 52px mini-player) and `VideoAnalysisDock.tsx` (auto-collapses to 52px shot stepper on shot selection).
   - Rewire `SettingsDrawer` and `DrillPlanModal` to open the dock instead of legacy modals, then delete `LiveCameraModal.tsx` and `VideoAnalysisModal.tsx` once tests are migrated.
4. **Step 4 — Visual Redesign & Multi-Viewport Verification:**
   - Apply the BWF Tournament Court visual overhaul (`CourtCanvas` + `CourtOverlay` incoming/return arrows + plain-language i18n) inside the now-guaranteed-unclipped `TacticalCourtStage`.
   - Verify bundle size (`<= 200 KB` gzip), unit tests (dock collapse preserves stream/timeline), and Playwright multi-viewport clipping checks (`360x640`, `390x844`, `428x926`).

---

## Sources

- Direct codebase audit:
  - [`frontend/src/App.tsx`](file:///Users/baizid_alhamid/Downloads/GSE%20Project/frontend/src/App.tsx)
  - [`frontend/src/hooks/useTacticalBoard.ts`](file:///Users/baizid_alhamid/Downloads/GSE%20Project/frontend/src/hooks/useTacticalBoard.ts)
  - [`frontend/src/hooks/useLivePerception.ts`](file:///Users/baizid_alhamid/Downloads/GSE%20Project/frontend/src/hooks/useLivePerception.ts)
  - [`frontend/src/components/LiveCameraModal.tsx`](file:///Users/baizid_alhamid/Downloads/GSE%20Project/frontend/src/components/LiveCameraModal.tsx)
  - [`frontend/src/components/VideoAnalysisModal.tsx`](file:///Users/baizid_alhamid/Downloads/GSE%20Project/frontend/src/components/VideoAnalysisModal.tsx)
  - [`frontend/src/components/CourtCanvas.tsx`](file:///Users/baizid_alhamid/Downloads/GSE%20Project/frontend/src/components/CourtCanvas.tsx)
  - [`frontend/src/components/TopCornerControls.tsx`](file:///Users/baizid_alhamid/Downloads/GSE%20Project/frontend/src/components/TopCornerControls.tsx)
  - [`frontend/src/components/CoachingPeekBar.tsx`](file:///Users/baizid_alhamid/Downloads/GSE%20Project/frontend/src/components/CoachingPeekBar.tsx)
  - [`frontend/src/components/AudioCueBanner.tsx`](file:///Users/baizid_alhamid/Downloads/GSE%20Project/frontend/src/components/AudioCueBanner.tsx)
  - [`frontend/src/perception/poseTracker.ts`](file:///Users/baizid_alhamid/Downloads/GSE%20Project/frontend/src/perception/poseTracker.ts)
- Project constraints & baseline metrics: [`.planning/PROJECT.md`](file:///Users/baizid_alhamid/Downloads/GSE%20Project/.planning/PROJECT.md)

---
*Architecture research for: ShuttleCoach SEA v2.1 Mobile UX Overhaul, Persistent Media Dock & Reliability*
*Researched: 2026-11-20*
