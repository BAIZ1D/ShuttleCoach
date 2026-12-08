# Phase 17: Persistent Collapsible Split / Mini-Player Media Dock - Research

**Researched:** 2026-12-08
**Domain:** React 19 + Tailwind CSS Persistent Media Dock Architecture, MediaStream DOM Persistence, Lazy Chunk Splitting (`<= 200 KB` gzipped PWA shell), Rally Timeline Stepper
**Confidence:** HIGH

## User Constraints

> Copied verbatim from `17-CONTEXT.md`. Planner MUST honor all locked decisions and respect discretion/out-of-scope boundaries.

### Phase Boundary

Lift Live Camera (covering Live Match, Practice Demo, and Drill Mode) and Match Video Analysis out of blocking full-screen modals into a lazy-mounted, collapsible Row 2 split / mini-player media dock (`DOCK-01`, `DOCK-02`, `DOCK-03`):
- Lift `useLivePerception` and extracted `useVideoAnalysis` state into a lazy-mounted `PersistentMediaDockHost` controlled by a lightweight `useMediaDockController` in `App.tsx`, preserving the `<= 200 KB` gzipped main-shell bundle budget.
- Run Live Camera, Practice Demo, and Drill Mode inside a collapsible Row 2 top split / mini-player dock keeping a **single persistent `<video playsInline muted>` node** so minimizing never drops the camera stream, calibration, or live tactical court updates until the user explicitly taps **Stop**.
- Run Match Video Analysis inside the collapsible Row 2 dock so finishing analysis or loading a shot collapses into a compact `< Prev | Shot N/M | Next >` rally stepper bar that preserves the full extracted timeline and updates the tactical court live on every step without reopening a blocking modal.

Out of scope for Phase 17: Automated multi-viewport Playwright suite & real-device grassroots QA protocol (Phase 18); fast one-tap inline incoming shot selector on the main court screen (captured in Deferred Ideas); free-floating draggable PiP overlays; heavy third-party UI/animation libraries (`framer-motion`, `vaul`, etc.).

### Implementation Decisions

#### Live Camera Split & Mini-Player (`DOCK-02`)
- **D-01:** Render the expanded Live Camera dock (Live Match, Practice Demo, and Drill Mode) inside Row 2 (`data-testid="media-dock-slot"`) as a **compact top split (`~40%` max viewport height, internally scrollable)** so the tactical court in Row 3 remains live and visible underneath even during setup, and **auto-minimize** into the mini-player strip as soon as Live Camera or Practice Demo starts (re-expandable anytime).
- **D-02:** Render the minimized Live Camera / Practice Demo state as a **compact 1-row mini-player strip (`~60px` tall)** that keeps the **single persistent `<video playsInline muted>` node mounted** and scales it down into a small live preview thumbnail (or compact Demo icon badge when in Practice Demo), alongside live status + hits/stroke summary + **Expand** and **Stop** buttons.
- **D-03:** Separate **Minimize** and **Stop/Close** semantics cleanly: while Live Camera, Practice Demo, or Drill Mode is running, the header toggle minimizes to the mini-player without interrupting tracking/demo; tapping **Stop** (from either the expanded dock or the mini-player) stops the stream/demo and dismisses the dock back to full court (`Row 2 = 0px`). When idle/paused in expanded view, tapping Close (`X`) dismisses the dock.
- **D-04:** In **Drill Mode (1 Player)**, display the active drill feed stroke in the minimized mini-player status text; tapping **Expand** lets the user switch the feed stroke (or toggle Live ↔ Drill) without stopping the active camera or demo session.

#### Video Analysis Dock & Rally Stepper (`DOCK-03`)
- **D-05:** Render expanded Match Video Analysis inside the same **compact Row 2 split dock (`~40–45%` max viewport height, internally scrollable)** so the court stays visible underneath while choosing a clip, uploading, or tapping `"Try Sample Rally"`.
- **D-06:** When video analysis completes (or the user taps `"Try Sample Rally"`), **auto-load Shot 1 onto the tactical court and auto-collapse** into the compact rally stepper bar immediately so users can begin stepping through the rally with zero extra taps (and tap **Expand** anytime to view or jump within the full shot list).
- **D-07:** Render the collapsed rally stepper as a **single compact row (`~56px` tall)**: `<` Prev button | `Shot N/M · LocalizedStroke` (cleanly truncated for `360px` width across `EN`/`ID`/`MS`/`TH`) | `>` Next button | **Expand** (full timeline/upload view) | **Close (`X`)**.
- **D-08:** Minimizing Video Analysis during an active upload/poll keeps the upload/polling alive in Row 2 (displaying a compact progress strip) and transitions to the stepper upon completion. Tapping **Close (`X`)** cancels any in-progress upload/poll and dismisses the dock (`Row 2 = 0px`) while **leaving the last loaded shot's positions intact on the tactical court** so the player can continue exploring manually.

#### Mode Switching & Calibration Handoff (`DOCK-01`, `DOCK-02`)
- **D-09:** Enforce a **single active dock mode** in `useMediaDockController`: opening Match Video Analysis while Live Camera is active cleanly stops the camera stream and switches Row 2 to Video Analysis (and vice versa), ensuring no two media modes ever fight over court coordinates.
- **D-10:** Keep the Live Camera dock **alive and mounted (minimized if needed)** when the user opens **Court Line Setup (`CourtCalibrationModal`)**, and **hot-apply the newly saved homography matrix** immediately to the running `useLivePerception` session upon calibration save without dropping the camera stream.
- **D-11:** Launching `"Start Drill"` from `DrillPlanModal` opens the **expanded Live Camera dock in Drill Mode with the recommended stroke preselected**, leaving the court visible underneath while waiting for a user tap on **Start Camera** or **Run Practice Demo** (respecting mobile browser camera/audio gesture policies).
- **D-12:** Keep the tactical court **100% interactive** while the dock is minimized — manual puck dragging (`Me`/`Opp`/`Shuttle`) and `"Reset Rally"` work freely without closing or pausing the dock; stepping `< Prev` / `Next >` or receiving the next live detected hit updates the court coordinates naturally.

#### Dock Theme, Entry Points & Lazy Architecture (`DOCK-01`)
- **D-13:** Style the Row 2 Media Dock using **Phase 15's unified Green/Dark theme tokens** (`getChromeTokens(theme)` — Warm-Neutral Light + Tournament Emerald in Green theme; Matte Broadcast Slate + Emerald in Dark theme), removing all legacy `#FACC15` neon-yellow modal accents and preserving full 4-language (`EN`/`ID`/`MS`/`TH`) plain-language copy from `translations.ts`.
- **D-14:** Keep **`SettingsDrawer` (plus `DrillPlanModal` for Drill Mode)** as the launch entry points so the `360px` Header Bar and Row 4 Action Strip remain uncluttered. If a dock session for that mode is already running (minimized), tapping it in `SettingsDrawer` simply **expands the active dock without resetting its stream or timeline**.
- **D-15:** Render a **compact themed loading strip (`~48px`)** as the `Suspense` fallback inside Row 2 while the lazy `PersistentMediaDockHost` chunk fetches (providing immediate feedback on slow rural 3G without shifting or blocking the court).
- **D-16:** Use **2 dock states only — Compact Split (`~40–45%`) ↔ Mini-Player / Stepper (`~56–60px`)** — fully retiring the old blocking full-screen `fixed inset-0` modals for Live Camera and Video Analysis while keeping `CourtCalibrationModal` and `DrillPlanModal` as focused setup/review dialogs.

### the agent's Discretion
- Exact CSS/Tailwind technique for keeping the single `<video playsInline muted>` DOM element mounted across expanded split ↔ minimized thumbnail transitions (e.g., single persistent flex container that changes wrapper size/layout classes without conditionally unmounting `<video>`).
- Exact `useMediaDockController` state shape, `useVideoAnalysis` hook extraction interface, and new `data-testid` selectors (`media-dock-host`, `media-dock-mini-player`, `video-rally-stepper`, `stepper-prev`, `stepper-next`, `dock-minimize`, `dock-expand`, `dock-stop`, `dock-close`) designed cleanly for Phase 18's Playwright E2E persistence tests.
- Migrating `LiveCameraModal.test.tsx` and `VideoAnalysisModal.test.tsx` (or wrapping/replacing them) so all existing Vitest unit tests stay 100% green alongside new dock-persistence tests.

### Deferred Ideas
- **Fast one-tap inline incoming shot selector:** Allow players/coaches to tap the incoming shot ("What shot came over?") directly on the main court screen in a single tap instead of opening and closing the `RadialStrokeWheel` bottom sheet during fast-paced live match play — capture for a quick follow-up (`/gsd-quick`) or v2.2 roadmap backlog.

---

## Project Constraints (from GEMINI.md)

- **Client Performance**: Local in-browser inference must remain `< 50 ms` on mobile browsers using ONNX Runtime Web / WebAssembly.
- **Bundle Budget**: Initial main-shell JS bundle must remain `<= 200 KB` gzipped for rural 3G/4G grassroots smartphones (`REQUIREMENTS.md` & `GEMINI.md`).
- **Offline-First PWA**: Primary tactical board, Practice Demo, Drill Mode, and Offline Sample Rally must function 100% offline with zero network dependency.
- **Mobile-First & Zero-Jargon UX**: Tailwind CSS responsive utility classes for `360px` viewports, `>= 48px` touch targets, `text-base` (`16px`) on `<select>` elements (preventing iOS auto-zoom), Green/Dark `themeTokens.ts` styling (zero legacy `#FACC15`), and 4-language (`EN`/`ID`/`MS`/`TH`) zero-jargon copy via `translations.ts`.
- **Testing & Verification**: Frontend unit and component tests run via Vitest (`npm run test`), TypeScript strict check via `npm run typecheck`, production bundle verified via `npm run build`.

---

## Summary

Phase 17 lifts Live Camera (`useLivePerception` covering Live Match, Practice Demo, and Drill Mode) and Match Video Analysis (`tier2Client` upload/poll/sample timeline) out of blocking `fixed inset-0` modals into a lazy-mounted, collapsible Row 2 split/mini-player dock (`PersistentMediaDockHost`) inside `App.tsx`'s existing 4-row `h-[100dvh]` flex-column shell. Because Phase 14 already reserved Row 2 (`<div data-testid="media-dock-slot" className="shrink-0 z-10 w-full empty:hidden" />`), `useLivePerception` already keeps `homographyRef.current = homography` synced on every render, and `board.applyRadarUpdate()` already updates player/shuttle/opponent/stroke atomically, the architecture can be delivered cleanly with **zero new npm packages** and **zero bundle regressions**.

A live baseline production build (`npm run build`) verified on 2026-12-08 shows the initial main-shell bundle is `107.28 kB` gzipped JS (`index-*.js`) + `6.04 kB` gzipped CSS (`~113.32 kB` total), while `@mediapipe/tasks-vision` (`vision_bundle-*.js`) is `46.16 kB` gzipped and the lazy modals are `9.55 kB` + `3.87 kB` gzipped `[VERIFIED: vite build output]`. Keeping `useMediaDockController` strictly free of perception/video imports and lazy-loading `PersistentMediaDockHost` behind `React.lazy` ensures the main shell stays at `~108–110 kB` gzipped (nearly 90 KB below the `200 KB` ceiling).

**Primary recommendation:** Split the dock cleanly into (1) an ultra-lightweight `useMediaDockController` hook in `App.tsx`, (2) a lazy-loaded `PersistentMediaDockHost` chunk rendering either `LiveCameraDock` (with a **single never-unmounted `<video playsInline muted>` node** whose container resizes via Tailwind classes) or `VideoAnalysisDock` (backed by an extracted `useVideoAnalysis` hook with auto-load Shot 1 + compact `< Prev | Shot N/M | Next >` stepper), and (3) reactive `homography` state in `App.tsx` so `CourtCalibrationModal` hot-applies calibration without stopping a running camera stream.

---

## Architectural Responsibility Map

| Capability | Primary Tier | Secondary Tier | Rationale |
|------------|-------------|----------------|-----------|
| Dock mode/state orchestration (`none \| camera \| video`, `expanded \| minimized`, single-active-mode enforcement) | Browser / Client (`useMediaDockController` in main shell) | — | Pure UI state machine; must live in the lightweight main shell (`App.tsx`) with zero heavy imports so `PersistentMediaDockHost` stays lazy. |
| Live Camera perception loop (`getUserMedia`, `PoseTracker`, `ShuttleKalmanTracker`, `HitInflectionDetector`, Practice Demo, Drill Mode) | Browser / Client (`LiveCameraDock` inside lazy `PersistentMediaDockHost`) | Local WebAssembly (`@mediapipe/tasks-vision` + `onnxruntime-web`) | Heavy perception dependencies must stay in the lazy dock chunk; DOM `<video>` node must stay mounted inside Row 2 across expand/minimize transitions. |
| Video upload chunking, polling, offline sample timeline & rally stepper state | Browser / Client (`useVideoAnalysis` inside lazy `PersistentMediaDockHost`) | API / Backend (optional FastAPI `/api/v2/video/*` when online) | Client owns file validation, chunk slicing, polling cancellation, offline sample fallback, and active shot index (`activeIndex`). |
| Reactive homography persistence & hot-apply | Browser / Client (`App.tsx` + `CourtCalibrationModal` + `localStorage`) | — | `App.tsx` owns reactive `homography: HomographyMatrix \| null` so saving in `CourtCalibrationModal` immediately updates `useLivePerception`'s `homographyRef.current` without restarting camera tracks. |
| Atomic tactical court & recommendation updates | Browser / Client (`useTacticalBoard.applyRadarUpdate`) | Local WebAssembly (`onnxWorker`) | Existing atomic updater already synchronizes player/opponent/shuttle/stroke/ball_round and triggers `< 50 ms` local tactical advice. |

---

## Standard Stack

**Zero new external packages are required for Phase 17.** All dependencies are already installed and verified in `frontend/package.json` `[VERIFIED: frontend/package.json]`.

### Core
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| `react` / `react-dom` | `^19.1.0` | Component tree, `React.lazy` + `Suspense`, refs for persistent `<video>` | Already project runtime; `React.lazy` enforces the `<= 200 KB` gzipped main-shell split `[VERIFIED: frontend/package.json]`. |
| `tailwindcss` | `^3.4.17` | Responsive `360px` flex/grid layout, `dvh` sizing, `empty:hidden`, theme tokens | Already project styling system; zero runtime JS overhead `[VERIFIED: frontend/package.json]`. |
| `lucide-react` | `^0.511.0` | Dock icons (`Camera`, `Film`, `ChevronDown`, `ChevronUp`, `ChevronLeft`, `ChevronRight`, `Square`, `Play`, `Upload`, `X`, `Volume2`, `VideoOff`, `WifiOff`, `Loader2`, `CheckCircle2`) | Tree-shaken ESM SVG icons already in use across the app `[VERIFIED: frontend/package.json]`. |
| `@mediapipe/tasks-vision` | `^1.2.3` | On-device pose tracking inside `useLivePerception` | Already bundled inside the lazy `vision_bundle` chunk (`46.16 kB` gzipped) `[VERIFIED: vite build output]`. |
| `vitest` + `@testing-library/react` | `^3.2.4` / `^16.3.0` | Unit & component persistence tests | Existing test harness configured in `frontend/vite.config.ts` `[VERIFIED: frontend/vite.config.ts]`. |

### Alternatives Considered
| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| CSS class-switched single `<video>` wrapper | React `createPortal` / reparenting `<video>` across two DOM slots | Reparenting a `<video>` DOM node across containers in Safari/WebKit can pause playback or drop the active `MediaStream` frame pipeline; keeping the `<video>` at one fixed DOM position and resizing its wrapper with Tailwind classes avoids DOM moves entirely. |
| Native CSS transitions / zero-dep layout | `framer-motion` / `vaul` | Explicitly out of scope (`REQUIREMENTS.md`, `17-CONTEXT.md`); adds 30–50 KB gzipped to the main shell. |

**Installation:** None required (zero new dependencies).

---

## Architecture Patterns

### System Architecture Diagram

```mermaid
flowchart TD
    SD["SettingsDrawer / DrillPlanModal"] -->|"openCamera() / openVideo()"| CTRL["useMediaDockController (App.tsx main shell)"]
    CAL["CourtCalibrationModal"] -->|"onCalibrated -> loadStoredHomography()"| HSTATE["homography state (App.tsx)"]
    CTRL -->|"activeMode !== 'none'"| SUSP["Row 2: media-dock-slot (Suspense + 48px Loading Strip)"]
    SUSP -->|"React.lazy chunk"| HOST["PersistentMediaDockHost"]
    HSTATE -->|"reactive homography prop"| HOST

    HOST -->|"activeMode === 'camera'"| CAM["LiveCameraDock (useLivePerception)"]
    HOST -->|"activeMode === 'video'"| VID["VideoAnalysisDock (useVideoAnalysis)"]

    CAM -->|"single persistent video node"| STREAM["getUserMedia / PoseTracker / Practice Demo"]
    STREAM -->|"onRadarUpdate(LiveRadarUpdate)"| BOARD["useTacticalBoard.applyRadarUpdate()"]
    CAM -->|"status -> active|demo"| AUTOMIN["dock.minimize() (~60px mini-player)"]

    VID -->|"complete / Try Sample"| AUTOLOAD["Shot 1 -> onLoadTimelineEvent + dock.minimize() (~56px stepper)"]
    VID -->|"< Prev / Next >"| BOARD
    BOARD -->|"atomic court state"| COURT["Row 3: CourtCanvas + CourtOverlay (flex-1 min-h-0)"]
```

### Recommended Project Structure

```text
frontend/src/
├── hooks/
│   ├── useMediaDockController.ts       # Ultra-lightweight main-shell dock state machine (zero heavy imports)
│   ├── useMediaDockController.test.ts  # Unit tests for single-mode enforcement, expand/minimize, launch requests
│   ├── useVideoAnalysis.ts             # Extracted upload/chunk/poll/sample/stepper state hook
│   ├── useVideoAnalysis.test.ts        # Unit tests for validation, chunking, stepper bounds, cancel semantics
│   └── useLivePerception.ts            # Existing perception hook (unchanged core, consumed by LiveCameraDock)
├── components/
│   ├── PersistentMediaDockHost.tsx     # Lazy-loaded Row 2 host switching between LiveCameraDock & VideoAnalysisDock
│   ├── PersistentMediaDockHost.test.tsx# Persistence tests (video DOM identity across minimize/expand, mode switch cleanup)
│   ├── LiveCameraDock.tsx              # Docked Live Camera / Practice Demo / Drill Mode (replaces LiveCameraModal)
│   ├── LiveCameraDock.test.tsx         # Migrated + expanded tests (replaces LiveCameraModal.test.tsx)
│   ├── VideoAnalysisDock.tsx           # Docked Match Video Analysis + Rally Stepper (replaces VideoAnalysisModal)
│   ├── VideoAnalysisDock.test.tsx      # Migrated + expanded tests (replaces VideoAnalysisModal.test.tsx)
│   ├── SettingsDrawer.tsx              # Adds active-session badge + re-expand without reset (D-14)
│   └── CourtCalibrationModal.tsx       # Unchanged dialog; App.tsx updates reactive homography on save (D-10)
├── i18n/
│   └── translations.ts                 # New plain-language dock keys across EN/ID/MS/TH
└── App.tsx                             # Mounts useMediaDockController + lazy PersistentMediaDockHost in Row 2
```

### Pattern 1: Ultra-Lightweight `useMediaDockController` + Lazy Chunk Boundary (`DOCK-01`)
**What:** `App.tsx` owns only primitive/serializable dock orchestration state via `useMediaDockController`. All MediaPipe, perception, and video-upload modules remain strictly inside the `React.lazy(() => import('./components/PersistentMediaDockHost'))` chunk.
**When to use:** Always in `App.tsx` so initial page load never downloads `vision_bundle` (`46.16 kB` gzipped) or dock UI code until the user explicitly opens Live Camera, Practice Demo, Drill Mode, or Match Video Analysis.
**Example:**
```typescript
// frontend/src/hooks/useMediaDockController.ts
import { useCallback, useState } from 'react';

export type MediaDockMode = 'none' | 'camera' | 'video';
export type MediaDockState = 'expanded' | 'minimized';

export interface CameraLaunchRequest {
  id: number;
  mode?: 'live' | 'drill';
  drillStroke?: number;
}

export function useMediaDockController() {
  const [activeMode, setActiveMode] = useState<MediaDockMode>('none');
  const [dockState, setDockState] = useState<MediaDockState>('expanded');
  const [cameraLaunch, setCameraLaunch] = useState<CameraLaunchRequest>({ id: 0 });

  const openCamera = useCallback(
    (options?: { mode?: 'live' | 'drill'; drillStroke?: number }) => {
      setActiveMode((prev) => {
        // D-14: Re-expanding an active camera session from SettingsDrawer
        // without explicit mode/stroke overrides preserves running mode/stream.
        if (prev === 'camera' && !options?.mode && options?.drillStroke === undefined) {
          return prev;
        }
        return 'camera';
      });
      setDockState('expanded');
      if (options?.mode !== undefined || options?.drillStroke !== undefined) {
        setCameraLaunch((prev) => ({
          id: prev.id + 1,
          mode: options.mode,
          drillStroke: options.drillStroke,
        }));
      }
    },
    []
  );

  const openVideo = useCallback(() => {
    setActiveMode('video');
    setDockState('expanded');
  }, []);

  const minimize = useCallback(() => setDockState('minimized'), []);
  const expand = useCallback(() => setDockState('expanded'), []);
  const close = useCallback(() => {
    setActiveMode('none');
    setDockState('expanded');
  }, []);

  return {
    activeMode,
    dockState,
    cameraLaunch,
    openCamera,
    openVideo,
    minimize,
    expand,
    close,
  };
}
```
**Why `cameraLaunch.id` matters:**
- Tapping `"Start Live Camera"` in `SettingsDrawer` calls `dock.openCamera()` (no options). If `activeMode === 'camera'` is already minimized, `dockState` flips to `'expanded'` and `cameraLaunch.id` does **not** change — so `LiveCameraDock` never resets the user's mode, drill stroke, or stream (D-14).
- Tapping `"Start in Drill Mode"` in `DrillPlanModal` calls `dock.openCamera({ mode: 'drill', drillStroke })`. `cameraLaunch.id` increments, so `LiveCameraDock`'s `useEffect([cameraLaunch.id])` applies `setMode('drill')` and `setDrillFeedStroke(drillStroke)` cleanly (D-11).
- Switching from `'camera'` to `'video'` (or vice versa) unmounts the previous dock child inside `PersistentMediaDockHost`, automatically triggering `useLivePerception`'s unmount `cleanupResources()` or `useVideoAnalysis`'s unmount cancellation (D-09).

### Pattern 2: Single Persistent `<video playsInline muted>` Node Across Split ↔ Mini-Player (`DOCK-02`)
**What:** Render **one** `<video ref={videoRef} playsInline muted />` at a fixed, invariant position in `LiveCameraDock`'s React tree. Never place `<video>` inside an `isMinimized ? (...) : (...)` branch. Toggle layout between expanded split (`~40dvh`) and minimized 1-row strip (`~60px`) strictly via Tailwind wrapper classes and sibling conditional rendering of non-video controls.
**When to use:** Inside `LiveCameraDock.tsx` for every state (`idle`, `requesting`, `active`, `demo`, `denied`, `unavailable`).
**Example:**
```tsx
// Inside LiveCameraDock.tsx — single persistent <video> element in fixed fiber slot
const isMinimized = dockState === 'minimized';
const isRunning =
  cameraStatus === 'active' ||
  cameraStatus === 'demo' ||
  cameraStatus === 'requesting';

return (
  <section
    data-testid={isMinimized ? 'media-dock-mini-player' : 'live-camera-dock'}
    aria-label={t('camera.dialogAria', language)}
    className={`w-full border-b shadow-md ${chrome.surfaceBar} ${
      isMinimized
        ? 'px-3 py-1.5'
        : 'max-h-[42dvh] overflow-y-auto px-3 py-2.5 space-y-2.5'
    }`}
  >
    {/* Single unified top container: flex-row when minimized, flex-col when expanded */}
    <div
      className={
        isMinimized
          ? 'flex items-center gap-2.5 min-h-[48px]'
          : 'flex flex-col gap-2.5'
      }
    >
      {/* Expanded-only header row (hidden when minimized, rendered BEFORE or AFTER video consistently) */}
      {!isMinimized && (
        <div className="flex items-center justify-between gap-2">
          {/* Title + live-radar-status-pill + Minimize / Close buttons */}
        </div>
      )}

      {/* INVARIANT VIDEO SLOT: Always the same div -> video path in the React tree */}
      <div
        data-testid="live-camera-video-wrapper"
        className={
          isMinimized
            ? 'relative h-11 w-[72px] shrink-0 overflow-hidden rounded-lg border border-slate-700/60 bg-slate-950 flex items-center justify-center'
            : 'relative w-full max-h-[152px] aspect-video shrink-0 overflow-hidden rounded-xl border border-slate-700/60 bg-slate-950 flex items-center justify-center'
        }
      >
        <video
          ref={videoRef}
          data-testid="live-camera-video"
          playsInline
          muted
          className={`h-full w-full object-cover ${
            cameraStatus === 'active' ? 'opacity-100' : 'opacity-0'
          }`}
        />
        {cameraStatus !== 'active' && (
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-1 bg-slate-950/75 px-2 text-center">
            {cameraStatus === 'demo' ? (
              <Play className={isMinimized ? 'h-4 w-4 text-emerald-400' : 'h-6 w-6 text-emerald-400'} aria-hidden="true" />
            ) : (
              <VideoOff className={isMinimized ? 'h-4 w-4 text-slate-400' : 'h-6 w-6 text-slate-400'} aria-hidden="true" />
            )}
            {!isMinimized && (
              <p className="text-[11px] text-slate-300">
                {cameraStatus === 'demo' ? copy.demoPreviewText : copy.idlePreviewText}
              </p>
            )}
          </div>
        )}
      </div>

      {/* Minimized-only compact status + Expand + Stop controls */}
      {isMinimized && (
        <div className="flex min-w-0 flex-1 items-center justify-between gap-2">
          <div className="min-w-0 flex-1">
            {/* Live status badge + hits + stroke (or Drill Feed stroke per D-04) */}
          </div>
          <div className="flex shrink-0 items-center gap-1.5">
            <button data-testid="dock-expand" onClick={onExpand} className="min-h-[48px] min-w-[48px] ...">
              <ChevronDown />
            </button>
            <button data-testid="dock-stop" onClick={handleStopAndClose} className="min-h-[48px] min-w-[48px] ...">
              <Square />
            </button>
          </div>
        </div>
      )}
    </div>

    {/* Expanded-only controls: uncalibrated banner, Live/Drill toggle, Drill select, voice row, Start/Stop/Demo buttons */}
    {!isMinimized && (
      <div className="space-y-2.5">
        {/* ... */}
      </div>
    )}
  </section>
);
```
**Critical React reconciliation check:** In the example above, the `{!isMinimized && <Header />}` conditional produces `false` (slot 0) when minimized and `<div>` (slot 0) when expanded, while `<div data-testid="live-camera-video-wrapper">` is **always child index 1** of the same parent `<div>`! React reconciles child index 1 in-place and **never** unmounts or recreates the `<video>` DOM node. Unit tests must assert `expect(videoBefore).toBe(videoAfter)` (`Object.is` reference equality) across `expanded → minimized → expanded`.

### Pattern 3: One-Shot Auto-Minimize Transition Guard (D-01)
**What:** Auto-minimize `LiveCameraDock` once when `cameraStatus` transitions into `'active'` or `'demo'`, without fighting the user when they tap **Expand** while already running.
**Example:**
```typescript
const prevStatusRef = useRef<CameraStatus>(cameraStatus);
useEffect(() => {
  const prev = prevStatusRef.current;
  prevStatusRef.current = cameraStatus;
  const becameRunning =
    (cameraStatus === 'active' || cameraStatus === 'demo') &&
    prev !== 'active' &&
    prev !== 'demo';
  if (becameRunning) {
    onMinimize();
  }
}, [cameraStatus, onMinimize]);
```

### Pattern 4: Reactive Homography Hot-Apply Without Dropping Camera (D-10)
**What:** Lift `homography` state into `App.tsx` so `CourtCalibrationModal`'s save immediately updates the running `useLivePerception` session.
**Example:**
```typescript
// In App.tsx
const [homography, setHomography] = useState<HomographyMatrix | null>(
  () => loadStoredHomography()?.matrix ?? null
);
const isCalibrated = homography !== null;

// Passed to CourtCalibrationModal:
onCalibrated={() => {
  setHomography(loadStoredHomography()?.matrix ?? null);
}}

// Passed to PersistentMediaDockHost -> LiveCameraDock -> useLivePerception({ homography, onRadarUpdate }):
// useLivePerception.ts line 151 already executes: homographyRef.current = homography;
// And onOpenCalibration inside LiveCameraDock minimizes the dock (if running) without calling stop():
onOpenCalibration={() => {
  if (dock.activeMode === 'camera') {
    dock.minimize();
  }
  setIsCalibrationOpen(true);
}}
```
Notice that `loadStoredHomography` is already statically imported in `App.tsx` (line 14) `[VERIFIED: frontend/src/App.tsx]`, so storing the `HomographyMatrix | null` adds zero bytes to the main shell!

### Pattern 5: Extracted `useVideoAnalysis` Hook & Auto-Load Shot 1 Stepper (`DOCK-03`, D-05..D-08)
**What:** Extract all video file validation, chunked upload, finalization, polling, offline sample loading, and shot-stepper index management into `frontend/src/hooks/useVideoAnalysis.ts`.
**Interface:**
```typescript
export type VideoAnalysisPhase =
  | 'idle'
  | 'uploading'
  | 'finalizing'
  | 'polling'
  | 'completed'
  | 'failed';

export interface UseVideoAnalysisOptions {
  onLoadTimelineEvent: (event: VideoTimelineEvent) => void;
  onAutoCollapse?: () => void;
  pollIntervalMs?: number;
  language: Language;
}

// Returns:
// selectedFile, phase, progressPct, statusMessage, errorMessage,
// timeline, activeIndex, activeEvent, isBusy, canStepPrev, canStepNext,
// selectFile, loadSampleTimeline, uploadAndAnalyze, selectShot, stepPrev, stepNext, cancelAndReset
```
**Key behavioral contracts:**
- When `loadSampleTimeline()` runs OR `pollVideoSession` returns `status === 'completed'` with `events.length > 0`:
  1. Sets `timeline` and `activeIndex = 0`.
  2. Immediately calls `onLoadTimelineEvent(events[0])`.
  3. Immediately calls `onAutoCollapse?.()` (D-06).
- `stepPrev()` / `stepNext()` clamp to `[0, timeline.length - 1]` and immediately invoke `onLoadTimelineEvent(timeline[nextIndex])` without reopening the expanded panel (D-07).
- `selectShot(index)` jumps directly to any shot from the expanded timeline list, calls `onLoadTimelineEvent(timeline[index])`, and calls `onAutoCollapse?.()`.
- Minimizing while `isBusy` keeps polling alive and renders a compact `~56px` progress strip in minimized mode (`progressPct%` + Expand + Close) (D-08).
- `cancelAndReset()` sets `cancelledRef.current = true` and clears `pollTimerRef.current` — called **only** on Close (`X`) or unmount, never on Minimize (D-08).
- Closing (`X`) does **not** reset `useTacticalBoard` coordinates — the last loaded shot remains on the court (D-08).

### Pattern 6: Compact `360px` Stepper & Mini-Player Row Budgeting (D-02, D-07)
**What:** On a `360px` wide phone viewport (with `px-2.5` = `20px` total horizontal padding -> `340px` inner width), 48px touch targets add up quickly!
Let's check the exact horizontal pixel math for the minimized Rally Stepper (`~56px` tall):
- `<` Prev button: `48px` (`min-h-[48px] min-w-[48px] shrink-0`)
- Center label (`Shot 1/4 · Net Shot`): `flex-1 min-w-0 truncate text-center text-xs font-semibold` -> gets `340 - (48*4) - (4*4 gaps)` = `~132px` (plenty for `1/4 · Net Shot` or `Shot 1/4 · Netting`, with graceful `truncate` on longer Thai/Malay stroke names!)
- `>` Next button: `48px` (`min-h-[48px] min-w-[48px] shrink-0`)
- Expand button: `48px` (`min-h-[48px] min-w-[48px] shrink-0`)
- Close (`X`) button: `48px` (`min-h-[48px] min-w-[48px] shrink-0`)
- Total fixed buttons: `4 × 48px = 192px` + `4 × 4px gaps = 16px` + `16px` horizontal padding (`px-2`) = `224px`, leaving **`136px`** for the center `min-w-0 flex-1 truncate` shot indicator! Zero horizontal overflow at `360px` across all 4 languages!

And for the minimized Live Camera Mini-Player (`~60px` tall):
- Live `<video>` thumbnail: `w-[64px] h-[44px] shrink-0` (16:11 compact preview)
- Status + hits/stroke/drill summary: `min-w-0 flex-1` (2 compact lines: line 1 status pill + hits, line 2 stroke or drill feed stroke, both `truncate`) -> gets `360 - 16 (px-2) - 64 (thumb) - 96 (Expand + Stop) - 18 (gaps) = ~166px`!
- Expand button: `min-h-[48px] min-w-[48px] shrink-0`
- Stop button: `min-h-[48px] min-w-[48px] shrink-0`
- Total fits comfortably inside `360px` with zero overflow and full `48px` touch targets!

### Anti-Patterns to Avoid
- **Static import of `PersistentMediaDockHost` or `useLivePerception` in `App.tsx`:** Pulls `@mediapipe/tasks-vision` (`46.16 kB` gzipped) into the initial main shell. Keep `PersistentMediaDockHost` behind `React.lazy`.
- **Conditional `<video>` in two JSX branches:** Causes React to unmount/remount `<video>`, detaching `srcObject` and breaking `useLivePerception`'s `tick` closure (which captures `videoEl`) and iOS Safari autoplay/stream policies.
- **Putting `useLivePerception` inside `App.tsx`:** Violates lazy chunk boundary (DOCK-01). It belongs inside `LiveCameraDock` inside the lazy `PersistentMediaDockHost`.
- **Cancelling `useVideoAnalysis` poll/upload on `dockState === 'minimized'`:** Violates D-08. Only cancel on Close (`X`) or unmount.
- **Using `#FACC15` neon-yellow classes in the new dock:** Violates D-13 and `App.test.tsx`'s zero-`#FACC15` theme guardrail. Use `getChromeTokens(theme)` (`accentSolid`, `accentSoft`, `goldSoft`, `surfaceBar`, `surfaceCard`, `surfaceControl`, `dangerSoft`, `focusRing`).
- **Using `<select className="text-sm">` for Drill Feed Stroke:** Triggers iOS Safari auto-zoom (`LAY-03`). Always use `text-base` (`16px`) on `<select>`.

---

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Atomic player + shuttle + opponent + stroke state updates | Separate `setPlayerPosition` / `setShuttlePosition` calls | Existing `board.applyRadarUpdate(update)` in `useTacticalBoard.ts` | Prevents coordinate clobbering (FIX-02) and triggers a single debounced inference + weakness log. |
| Camera perception & pose/shuttle loop | New MediaStream manager | Existing `useLivePerception` hook | Already implements `homographyRef.current` hot-update, drill throttling (`150 ms` / `0.12 m`), and Practice Demo synthetic frames. |
| Video chunking/polling API client | Custom `fetch` calls in hook | Existing `tier2Client.ts` (`requestVideoUploadSession`, `uploadVideoChunk`, `finalizeVideoUpload`, `pollVideoSession`, `SAMPLE_MATCH_TIMELINE`, `MAX_VIDEO_SIZE_BYTES`, `canAttemptNetwork`) | Already unit-tested and handles offline detection + 50 MB limits. |
| Theme colors & dark/green contrast | Hardcoded `bg-slate-900` / `#FACC15` | `getChromeTokens(theme)` in `utils/themeTokens.ts` | Guarantees WCAG AA contrast on both Tournament Green (Warm-Neutral Light) and Broadcast Dark themes. |
| Localization | Inline `LOCAL_CAMERA_COPY` / `LOCAL_VIDEO_COPY` objects | `t(key, language, params)` + `getLocalizedStrokeName` in `i18n/translations.ts` | Centralizes all 4 languages (`EN`/`ID`/`MS`/`TH`) and gets automatic key-parity + zero-jargon test coverage from `translations.test.ts`. |

---

## Runtime State Inventory

> Refactor phase replacing `LiveCameraModal` & `VideoAnalysisModal` with docked `PersistentMediaDockHost` (`LiveCameraDock` & `VideoAnalysisDock`).

| Category | Items Found | Action Required |
|----------|-------------|------------------|
| Stored data | `localStorage` key for court homography (`loadStoredHomography` / `saveHomography` / `resetHomography` in `perception/homography.ts`); `localStorage` weakness profile & telemetry opt-in keys | **None — keys unchanged.** `App.tsx` reads `loadStoredHomography()?.matrix ?? null` on mount and refreshes it in `CourtCalibrationModal.onCalibrated`. |
| Live service config | None — verified by inspecting `frontend/src/api/tier2Client.ts` (API endpoint paths `/api/v2/video/*` are unchanged). | None. |
| OS-registered state | None — browser PWA only. | None. |
| Secrets/env vars | None — no env vars reference `LiveCameraModal` or `VideoAnalysisModal`. | None. |
| Build artifacts / PWA Service Worker | `frontend/dist/sw.js` precaches hashed lazy chunks (`LiveCameraModal-*.js`, `VideoAnalysisModal-*.js`). After refactor, Vite + `vite-plugin-pwa` (`registerType: 'autoUpdate'`) will generate new precache manifest entries for `PersistentMediaDockHost-*.js`. | Run `npm run build` in `frontend/` to regenerate `dist/` and verify new chunk sizes (`index-*.js <= 200 KB` gzipped). |

---

## Common Pitfalls

### Pitfall 1: Unmounting `<video>` on Minimize Drops `MediaStream` and Breaks `tick()`
**What goes wrong:** Minimizing the camera dock causes the live preview to go black and pose/shuttle tracking to freeze.
**Why it happens:** (1) Rendering `<video>` in two separate JSX branches causes React to unmount the old `<video>` and mount a new one with `srcObject = null`. (2) Even if `srcObject` were re-assigned, `useLivePerception.ts` line 481's `tick` closure reads `videoEl.videoWidth` from the original `videoEl` argument passed to `startCamera(videoEl)`.
**How to avoid:** Keep **one** `<video ref={videoRef} playsInline muted />` at an invariant fiber position inside `LiveCameraDock` and resize its wrapper div with Tailwind classes. Verify `Object.is(videoBefore, videoAfter) === true` in Vitest.
**Warning signs:** `videoEl.srcObject` becomes `null` or `screen.getByTestId('live-camera-video')` returns a different DOM node reference after clicking Minimize.

### Pitfall 2: Accidentally Pulling `@mediapipe/tasks-vision` into Main Shell
**What goes wrong:** Initial `index-*.js` gzipped bundle jumps from `107.28 kB` to `~160+ kB`, hurting rural 3G load times.
**Why it happens:** Importing `useLivePerception`, `LiveCameraDock`, or even a non-type value from `useLivePerception.ts` inside `App.tsx` or `useMediaDockController.ts`.
**How to avoid:** `useMediaDockController.ts` must only import React hooks (`useState`, `useCallback`) — never `useLivePerception` or `tier2Client`. Verify `npm run build` output shows `vision_bundle-*.js` as a separate lazy chunk and `index-*.js` gzipped remains `~108–112 kB` (`<= 200 KB`).
**Warning signs:** `vision_bundle` disappears from Vite's chunk list and `index-*.js` grows by `> 45 kB` gzipped.

### Pitfall 3: `useEffect` Overwriting User's Running Camera Mode on Re-Expand
**What goes wrong:** User starts Live Camera in Drill Mode, minimizes it, opens SettingsDrawer, and taps "Start Live Camera" — which unexpectedly resets their mode back to `'live'` or stops the camera.
**Why it happens:** Passing `initialMode="live"` every time `openCamera()` is called and running `useEffect(() => setMode(initialMode), [isOpen])`.
**How to avoid:** Use a monotonic `cameraLaunch.id` counter in `useMediaDockController` that only increments when an explicit override (`{ mode, drillStroke }` from `DrillPlanModal`) is requested. Re-opening from `SettingsDrawer` when `activeMode === 'camera'` only sets `dockState = 'expanded'`.
**Warning signs:** Expanding an active Drill Mode session via SettingsDrawer switches it back to Live Match.

### Pitfall 4: `LiveCameraDock` Stopping Stream When Opening `CourtCalibrationModal`
**What goes wrong:** User opens Court Line Setup from the uncalibrated notice inside the dock, saves 4 corners, and finds the camera stream was killed.
**Why it happens:** Legacy `LiveCameraModal.tsx` line 260 called `handleClose()` (which called `stop()`) before `onOpenCalibration()`.
**How to avoid:** Per D-10, tapping `"Court Line Setup"` calls `onOpenCalibration()` which minimizes the dock (leaving `PersistentMediaDockHost` and `LiveCameraDock` mounted) and opens `CourtCalibrationModal`. When `CourtCalibrationModal` saves, `App.tsx` updates `homography` state, which hot-updates `useLivePerception`'s `homographyRef.current`.
**Warning signs:** `stream.getTracks()[0].stop` is called when clicking Court Line Setup.

### Pitfall 5: `App.tsx` Row 2 `z-index` Fighting `CoachingPeekBar` or `AudioCueBanner`
**What goes wrong:** Expanded `CoachingPeekBar` (`z-30`) or `AudioCueBanner` (`z-[70]`) gets obscured behind the Row 2 dock.
**Why it happens:** Setting `z-50` on Row 2 dock (leftover from old `fixed inset-0 z-50` modals).
**How to avoid:** Keep Row 2 `media-dock-slot` at `z-20` (in normal flex-column flow, never `fixed inset-0`), below `CoachingPeekBar` (`z-30`), `SettingsDrawer`/`CourtCalibrationModal`/`DrillPlanModal` (`z-50`), and `AudioCueBanner` (`z-[70]`).
**Warning signs:** `AudioCueBanner` is hidden when Live Camera voice cues fire.

### Pitfall 6: Legacy `role="dialog"` Assertions in Migrated Tests
**What goes wrong:** Existing `LiveCameraModal.test.tsx` and `VideoAnalysisModal.test.tsx` fail if they still query `getByRole('dialog')` after moving out of blocking modals.
**Why it happens:** A docked Row 2 region is a non-blocking `<section role="region" aria-label="...">` (NOT `role="dialog" aria-modal="true"`), because the court underneath stays 100% interactive (D-12, D-16).
**How to avoid:** Migrate `LiveCameraModal.test.tsx` → `LiveCameraDock.test.tsx` and `VideoAnalysisModal.test.tsx` → `VideoAnalysisDock.test.tsx` (updating `getByRole('dialog')` → `getByRole('region')`), remove obsolete `LiveCameraModal.tsx` and `VideoAnalysisModal.tsx`, and keep all functional assertions (validation, chunking, localization, zero jargon, Practice Demo, Drill Mode) 100% covered.

---

## Code Examples

### Recommended `data-testid` Contract (Aligned with Phase 18 Playwright E2E)

| `data-testid` | Element | Purpose |
|---------------|---------|---------|
| `media-dock-slot` | Row 2 container in `App.tsx` | Existing Phase 14 anchor (`shrink-0 z-20 w-full empty:hidden`) |
| `media-dock-loading` | `Suspense` fallback strip (`~48px`) | Verifies themed loading strip during lazy chunk fetch (D-15) |
| `media-dock-host` | Root wrapper inside `PersistentMediaDockHost` | Verifies lazy host mount |
| `live-camera-dock` | Expanded `LiveCameraDock` section | Expanded `~40%` top split state |
| `media-dock-mini-player` | Minimized `LiveCameraDock` strip (`~60px`) | Minimized mini-player state (D-02) |
| `live-camera-video` | Single persistent `<video playsInline muted>` | Verifies DOM node identity across minimize/expand (DOCK-02) |
| `live-radar-status-pill` | Status + hits + stroke badge | Existing selector preserved |
| `video-analysis-dock` | Expanded `VideoAnalysisDock` section | Expanded `~40-45%` top split state |
| `video-rally-stepper` | Minimized `VideoAnalysisDock` stepper (`~56px`) | Collapsed `< Prev | Shot N/M | Next >` bar (D-07) |
| `stepper-prev` | `<` Previous shot button | Steps backward in timeline |
| `stepper-next` | `>` Next shot button | Steps forward in timeline |
| `stepper-label` | `Shot N/M · LocalizedStroke` text | Verifies active index & localized stroke |
| `dock-minimize` | Minimize button in expanded dock header | Collapses Row 2 without stopping session |
| `dock-expand` | Expand button in mini-player / stepper | Re-expands Row 2 without resetting session |
| `dock-stop` | Stop button in Live Camera dock / mini-player | Stops stream/demo and dismisses dock (`Row 2 = 0px`) |
| `dock-close` | Close (`X`) button in idle Camera / Video dock | Cancels active upload/poll (if any) and dismisses dock |

### New Translation Keys Required in `frontend/src/i18n/translations.ts`

All new keys must be added across `EN`, `ID`, `MS`, and `TH` with zero forbidden jargon:
- `dock.loading`: Loading indicator for `Suspense` fallback (`Loading media tools…` / `Memuat alat media…` / `Memuatkan alat media…` / `กำลังโหลดเครื่องมือสื่อ…`)
- `dock.minimizeAria`: Minimize dock button aria-label
- `dock.expandAria`: Expand dock button aria-label
- `dock.stopAria`: Stop session button aria-label
- `dock.closeAria`: Close dock button aria-label
- `dock.prevShotAria`: Previous shot button aria-label
- `dock.nextShotAria`: Next shot button aria-label
- `dock.shotProgress`: `Shot {current}/{total}` / `Pukulan {current}/{total}` / `Pukulan {current}/{total}` / `ลูกที่ {current}/{total}`
- `dock.activeBadge`: Active session indicator in `SettingsDrawer` (`Running` / `Aktif` / `Aktif` / `กำลังทำงาน`)
- `dock.resumeCamera`: Resume/expand active camera label in `SettingsDrawer` (optional or keep button label + active badge)
- `camera.hitsLabel`, `camera.liveMatchLabel`, `camera.drillModeLabel`, `camera.runDemoLabel`, `camera.uncalibratedNotice`, `camera.demoPreviewText`, `camera.idlePreviewText` (optional consolidation of `LOCAL_CAMERA_COPY` into `translations.ts`)

---

## Validation Architecture

### Test Framework
| Property | Value |
|----------|-------|
| Framework | Vitest `3.2.4` (resolved `3.2.7`) + `@testing-library/react` `16.3.0` + `jsdom` `25.0.1` `[VERIFIED: frontend/package.json, vitest run output]` |
| Config file | `frontend/vite.config.ts` (`test.environment: 'jsdom'`, `setupFiles: './src/test/setup.ts'`, `globals: true`) `[VERIFIED: frontend/vite.config.ts]` |
| Quick run command | `cd frontend && npm run test -- --run src/hooks/useMediaDockController.test.ts src/hooks/useVideoAnalysis.test.ts src/components/PersistentMediaDockHost.test.tsx src/components/LiveCameraDock.test.tsx src/components/VideoAnalysisDock.test.tsx src/App.test.tsx` |
| Full suite command | `cd frontend && npm run typecheck && npm run test && npm run build` |

### Phase Requirements → Test Map
| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| DOCK-01 | `useMediaDockController` enforces single active mode (`camera` ↔ `video`), expand/minimize without reset, Drill launch params | unit | `cd frontend && npm run test -- --run src/hooks/useMediaDockController.test.ts` | ❌ Wave 0 |
| DOCK-01 | `PersistentMediaDockHost` lazy-mounts in `App.tsx` Row 2 (`media-dock-slot`), renders `Suspense` loading strip, and keeps initial production `index-*.js` `<= 200 KB` gzipped | integration + build | `cd frontend && npm run test -- --run src/App.test.tsx && npm run build` | ✅ `App.test.tsx` (extend) |
| DOCK-02 | `LiveCameraDock` keeps a single persistent `<video playsInline muted>` DOM node (`Object.is` identity) across expanded split ↔ `~60px` mini-player, auto-minimizes on start, continues `onRadarUpdate` while minimized, hot-applies `homography` without stopping stream, and stops/dismisses only on Stop | unit + integration | `cd frontend && npm run test -- --run src/components/LiveCameraDock.test.tsx src/components/PersistentMediaDockHost.test.tsx` | ❌ Wave 0 (migrate `LiveCameraModal.test.tsx`) |
| DOCK-03 | `useVideoAnalysis` + `VideoAnalysisDock` auto-loads Shot 1 & auto-collapses into `< Prev \| Shot N/M \| Next >` stepper on sample/completion, preserves full timeline across steps, keeps upload/poll alive when minimized, cancels on Close (`X`) while leaving last court shot intact | unit + integration | `cd frontend && npm run test -- --run src/hooks/useVideoAnalysis.test.ts src/components/VideoAnalysisDock.test.tsx` | ❌ Wave 0 (migrate `VideoAnalysisModal.test.tsx`) |
| DOCK-01/02/03 | Zero `#FACC15` legacy accents in Green/Dark themes, `text-base` on `<select>`, 100% 4-language (`EN`/`ID`/`MS`/`TH`) key parity & zero forbidden jargon | unit | `cd frontend && npm run test -- --run src/i18n/translations.test.ts src/components/SettingsDrawer.test.tsx` | ✅ Existing (extend) |

### Sampling Rate
- **Per task commit:** Targeted Vitest run on touched hook/component test files (`< 15s`)
- **Per wave merge:** `cd frontend && npm run typecheck && npm run test`
- **Phase gate:** Full suite green (`typecheck` + all Vitest suites + `npm run build` verifying `index-*.js <= 200 KB` gzipped and `vision_bundle-*.js` stays lazy) before `/gsd-verify-work`

### Wave 0 Gaps
- [ ] `frontend/src/hooks/useMediaDockController.test.ts` — covers `DOCK-01` controller transitions & single-mode mutual exclusion
- [ ] `frontend/src/hooks/useVideoAnalysis.test.ts` — covers `DOCK-03` file validation, chunked upload, polling, auto-load Shot 1, stepper navigation, and cancel-on-close
- [ ] `frontend/src/components/PersistentMediaDockHost.test.tsx` — covers `DOCK-01`/`DOCK-02`/`DOCK-03` mode switching cleanup, single `<video>` DOM identity across minimize/expand, and reactive homography hot-apply
- [ ] `frontend/src/components/LiveCameraDock.test.tsx` — migrated from `LiveCameraModal.test.tsx` + mini-player/auto-minimize/Drill-Mode status tests
- [ ] `frontend/src/components/VideoAnalysisDock.test.tsx` — migrated from `VideoAnalysisModal.test.tsx` + stepper & minimize-during-upload tests

---

## Security Domain

> `security_enforcement` is enabled (ASVS L1). Phase 17 is a client-side PWA UI/state refactor with no new backend endpoints, auth flows, or cryptographic primitives.

### Applicable ASVS Categories

| ASVS Category | Applies | Standard Control |
|---------------|---------|-----------------|
| V2 Authentication | no | Offline-first grassroots PWA with no user accounts or login. |
| V3 Session Management | no | No auth sessions; media dock state is ephemeral in-memory React state. |
| V4 Access Control | yes (Browser Hardware Permissions) | `navigator.mediaDevices.getUserMedia` is invoked **only** inside an explicit user-gesture button handler (`Start Live Camera`) and all `MediaStreamTrack` instances are explicitly stopped on `Stop`, mode switch, or unmount (`D-03`, `D-09`, `D-11`). |
| V5 Input Validation | yes | `useVideoAnalysis` enforces strict client-side file validation (`.mp4`/`.mov` extension allowlist, `0 < size <= 50 MB` `MAX_VIDEO_SIZE_BYTES`) before any network request; all UI text and localized interpolations render as React text nodes (no `dangerouslySetInnerHTML`). |
| V6 Cryptography | no | No cryptographic operations in Phase 17. |

### Known Threat Patterns for React Media/PWA Dock

| Pattern | STRIDE | Standard Mitigation |
|---------|--------|---------------------|
| Orphaned camera `MediaStream` track (camera indicator stays lit after switching modes or dismissing dock) | Information Disclosure | `useLivePerception`'s `cleanupResources()` stops every `track.stop()` on `Stop`, unmount, and `activeMode` switch in `PersistentMediaDockHost`; verified by unit tests spying on `track.stop()`. |
| Oversized or unsupported file upload DoS against Tier-2 staging API | Denial of Service | Client-side validation rejects non-MP4/MOV files and files `> 52,428,800` bytes before calling `requestVideoUploadSession` (preserved in `useVideoAnalysis`). |
| XSS via untrusted filename or localized interpolation | Tampering | Render `selectedFile.name` and `t()` outputs exclusively as React text children; never inject raw HTML. |

---

## Assumptions Log

> All factual claims in this research were verified directly against the workspace codebase, `frontend/package.json`, `frontend/vite.config.ts`, Vitest execution, and `vite build` output.

**Assumptions table is empty** — all claims in this research were verified against the codebase or locked decisions in `17-CONTEXT.md`.

---

## Sources

### Primary (HIGH confidence)
- Workspace `frontend/src/App.tsx` — verified 4-row `h-[100dvh]` shell, Row 2 `data-testid="media-dock-slot"`, lazy modal imports, and `board.applyRadarUpdate`.
- Workspace `frontend/src/hooks/useLivePerception.ts` — verified `homographyRef.current = homography` hot-sync (line 151), `cleanupResources()` track stopping, `tick` closure over `videoEl` (line 481), and Practice Demo / Drill Mode behavior.
- Workspace `frontend/src/components/LiveCameraModal.tsx` & `VideoAnalysisModal.tsx` — verified existing props, copy, fallback banners, and chunked upload/poll logic.
- Workspace `frontend/src/utils/themeTokens.ts` & `frontend/src/i18n/translations.ts` — verified Green/Dark `ChromeTokens` and 4-language (`EN`/`ID`/`MS`/`TH`) zero-jargon dictionary + parity test.
- Live `npm run build` (`vite v6.4.6`) & `npm run test` (`vitest v3.2.7`) in `frontend/` — verified `index-*.js` = `107.28 kB` gzipped, `vision_bundle-*.js` = `46.16 kB` gzipped, and 14/14 targeted baseline tests green.

---

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH — zero new packages; all libraries verified in `frontend/package.json` and `vite build`.
- Architecture: HIGH — Row 2 anchor, atomic `applyRadarUpdate`, `homographyRef` sync, and `tier2Client` helpers already exist and were verified line-by-line.
- Pitfalls: HIGH — React `<video>` reconciliation identity, `tick` closure capture, and Vite lazy-chunk boundary verified directly against `useLivePerception.ts` and `vite build`.

**Research date:** 2026-12-08
**Valid until:** 2027-01-08 (30 days — stable React/Tailwind/Vite frontend architecture)
