# Phase 17: Persistent Collapsible Split / Mini-Player Media Dock - Context

**Gathered:** 2026-12-04
**Status:** Ready for planning

<domain>
## Phase Boundary

Lift Live Camera (covering Live Match, Practice Demo, and Drill Mode) and Match Video Analysis out of blocking full-screen modals into a lazy-mounted, collapsible Row 2 split / mini-player media dock (`DOCK-01`, `DOCK-02`, `DOCK-03`):
- Lift `useLivePerception` and extracted `useVideoAnalysis` state into a lazy-mounted `PersistentMediaDockHost` controlled by a lightweight `useMediaDockController` in `App.tsx`, preserving the `<= 200 KB` gzipped main-shell bundle budget.
- Run Live Camera, Practice Demo, and Drill Mode inside a collapsible Row 2 top split / mini-player dock keeping a **single persistent `<video playsInline muted>` node** so minimizing never drops the camera stream, calibration, or live tactical court updates until the user explicitly taps **Stop**.
- Run Match Video Analysis inside the collapsible Row 2 dock so finishing analysis or loading a shot collapses into a compact `< Prev | Shot N/M | Next >` rally stepper bar that preserves the full extracted timeline and updates the tactical court live on every step without reopening a blocking modal.

Out of scope for Phase 17: Automated multi-viewport Playwright suite & real-device grassroots QA protocol (Phase 18); fast one-tap inline incoming shot selector on the main court screen (captured in Deferred Ideas); free-floating draggable PiP overlays; heavy third-party UI/animation libraries (`framer-motion`, `vaul`, etc.).

</domain>

<decisions>
## Implementation Decisions

### Live Camera Split & Mini-Player (`DOCK-02`)
- **D-01:** Render the expanded Live Camera dock (Live Match, Practice Demo, and Drill Mode) inside Row 2 (`data-testid="media-dock-slot"`) as a **compact top split (`~40%` max viewport height, internally scrollable)** so the tactical court in Row 3 remains live and visible underneath even during setup, and **auto-minimize** into the mini-player strip as soon as Live Camera or Practice Demo starts (re-expandable anytime).
- **D-02:** Render the minimized Live Camera / Practice Demo state as a **compact 1-row mini-player strip (`~60px` tall)** that keeps the **single persistent `<video playsInline muted>` node mounted** and scales it down into a small live preview thumbnail (or compact Demo icon badge when in Practice Demo), alongside live status + hits/stroke summary + **Expand** and **Stop** buttons.
- **D-03:** Separate **Minimize** and **Stop/Close** semantics cleanly: while Live Camera, Practice Demo, or Drill Mode is running, the header toggle minimizes to the mini-player without interrupting tracking/demo; tapping **Stop** (from either the expanded dock or the mini-player) stops the stream/demo and dismisses the dock back to full court (`Row 2 = 0px`). When idle/paused in expanded view, tapping Close (`X`) dismisses the dock.
- **D-04:** In **Drill Mode (1 Player)**, display the active drill feed stroke in the minimized mini-player status text; tapping **Expand** lets the user switch the feed stroke (or toggle Live ↔ Drill) without stopping the active camera or demo session.

### Video Analysis Dock & Rally Stepper (`DOCK-03`)
- **D-05:** Render expanded Match Video Analysis inside the same **compact Row 2 split dock (`~40–45%` max viewport height, internally scrollable)** so the court stays visible underneath while choosing a clip, uploading, or tapping `"Try Sample Rally"`.
- **D-06:** When video analysis completes (or the user taps `"Try Sample Rally"`), **auto-load Shot 1 onto the tactical court and auto-collapse** into the compact rally stepper bar immediately so users can begin stepping through the rally with zero extra taps (and tap **Expand** anytime to view or jump within the full shot list).
- **D-07:** Render the collapsed rally stepper as a **single compact row (`~56px` tall)**: `<` Prev button | `Shot N/M · LocalizedStroke` (cleanly truncated for `360px` width across `EN`/`ID`/`MS`/`TH`) | `>` Next button | **Expand** (full timeline/upload view) | **Close (`X`)**.
- **D-08:** Minimizing Video Analysis during an active upload/poll keeps the upload/polling alive in Row 2 (displaying a compact progress strip) and transitions to the stepper upon completion. Tapping **Close (`X`)** cancels any in-progress upload/poll and dismisses the dock (`Row 2 = 0px`) while **leaving the last loaded shot's positions intact on the tactical court** so the player can continue exploring manually.

### Mode Switching & Calibration Handoff (`DOCK-01`, `DOCK-02`)
- **D-09:** Enforce a **single active dock mode** in `useMediaDockController`: opening Match Video Analysis while Live Camera is active cleanly stops the camera stream and switches Row 2 to Video Analysis (and vice versa), ensuring no two media modes ever fight over court coordinates.
- **D-10:** Keep the Live Camera dock **alive and mounted (minimized if needed)** when the user opens **Court Line Setup (`CourtCalibrationModal`)**, and **hot-apply the newly saved homography matrix** immediately to the running `useLivePerception` session upon calibration save without dropping the camera stream.
- **D-11:** Launching `"Start Drill"` from `DrillPlanModal` opens the **expanded Live Camera dock in Drill Mode with the recommended stroke preselected**, leaving the court visible underneath while waiting for a user tap on **Start Camera** or **Run Practice Demo** (respecting mobile browser camera/audio gesture policies).
- **D-12:** Keep the tactical court **100% interactive** while the dock is minimized — manual puck dragging (`Me`/`Opp`/`Shuttle`) and `"Reset Rally"` work freely without closing or pausing the dock; stepping `< Prev` / `Next >` or receiving the next live detected hit updates the court coordinates naturally.

### Dock Theme, Entry Points & Lazy Architecture (`DOCK-01`)
- **D-13:** Style the Row 2 Media Dock using **Phase 15's unified Green/Dark theme tokens** (`getChromeTokens(theme)` — Warm-Neutral Light + Tournament Emerald in Green theme; Matte Broadcast Slate + Emerald in Dark theme), removing all legacy `#FACC15` neon-yellow modal accents and preserving full 4-language (`EN`/`ID`/`MS`/`TH`) plain-language copy from `translations.ts`.
- **D-14:** Keep **`SettingsDrawer` (plus `DrillPlanModal` for Drill Mode)** as the launch entry points so the `360px` Header Bar and Row 4 Action Strip remain uncluttered. If a dock session for that mode is already running (minimized), tapping it in `SettingsDrawer` simply **expands the active dock without resetting its stream or timeline**.
- **D-15:** Render a **compact themed loading strip (`~48px`)** as the `Suspense` fallback inside Row 2 while the lazy `PersistentMediaDockHost` chunk fetches (providing immediate feedback on slow rural 3G without shifting or blocking the court).
- **D-16:** Use **2 dock states only — Compact Split (`~40–45%`) ↔ Mini-Player / Stepper (`~56–60px`)** — fully retiring the old blocking full-screen `fixed inset-0` modals for Live Camera and Video Analysis while keeping `CourtCalibrationModal` and `DrillPlanModal` as focused setup/review dialogs.

### the agent's Discretion
- Exact CSS/Tailwind technique for keeping the single `<video playsInline muted>` DOM element mounted across expanded split ↔ minimized thumbnail transitions (e.g., single persistent flex container that changes wrapper size/layout classes without conditionally unmounting `<video>`).
- Exact `useMediaDockController` state shape, `useVideoAnalysis` hook extraction interface, and new `data-testid` selectors (`media-dock-host`, `media-dock-mini-player`, `video-rally-stepper`, `stepper-prev`, `stepper-next`, `dock-minimize`, `dock-expand`, `dock-stop`, `dock-close`) designed cleanly for Phase 18's Playwright E2E persistence tests.
- Migrating `LiveCameraModal.test.tsx` and `VideoAnalysisModal.test.tsx` (or wrapping/replacing them) so all existing Vitest unit tests stay 100% green alongside new dock-persistence tests.

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Milestone & Phase Requirements
- `.planning/ROADMAP.md` — Phase 17 goal, dependencies (Phase 14 & Phase 16), and 3 success criteria
- `.planning/REQUIREMENTS.md` — `DOCK-01`, `DOCK-02`, `DOCK-03`, and out-of-scope guardrails (`<= 200 KB` gzipped main shell, no free-floating draggable PiP, no heavy UI/animation libraries)
- `.planning/PROJECT.md` — Offline-first PWA constraint, budget rural Southeast Asian smartphones, `< 50 ms` local inference
- `.planning/phases/14-codebase-reliability-fixes-zero-clipping-mobile-shell/14-CONTEXT.md` — Locked 4-row `h-[100dvh]` shell with reserved Row 2 (`media-dock-slot`), `AudioCueBanner` at `z-[70]`, `48px` touch targets, `360px` zero-overflow rules
- `.planning/phases/15-authentic-bwf-tournament-court-visual-redesign/15-CONTEXT.md` — Unified Green (Warm-Neutral Light + Tournament Emerald) and Dark (Matte Broadcast Slate) theme tokens (`themeTokens.ts`)
- `.planning/phases/16-intuitive-shot-visualization-plain-language-localized-ux/16-CONTEXT.md` — 4-language (`EN`/`ID`/`MS`/`TH`) zero-dependency localization dictionary (`translations.ts`) and zero-jargon rules

### Primary Source Files Affected
- `frontend/src/App.tsx` — Replace `isLiveCameraOpen` / `isVideoAnalysisOpen` modal state with `useMediaDockController`, mount lazy `PersistentMediaDockHost` inside Row 2 (`data-testid="media-dock-slot"`), pass reactive `homography` / `calibrationVersion` so `CourtCalibrationModal` hot-updates the live dock
- `frontend/src/hooks/useLivePerception.ts` — Already supports reactive `homographyRef.current = homography` and atomic `onRadarUpdate` — consumed inside `PersistentMediaDockHost` without unmounting on minimize
- `frontend/src/components/LiveCameraModal.tsx` — Refactor/extract docked Live Camera split & mini-player view (preserving single `<video playsInline muted>` node, `themeTokens`, 4-language copy)
- `frontend/src/components/VideoAnalysisModal.tsx` — Extract `useVideoAnalysis` hook and refactor into docked Video Analysis split & `< Prev | Shot N/M | Next >` rally stepper bar
- `frontend/src/components/SettingsDrawer.tsx` — Show active-session indicator on Live Camera / Match Video Analysis buttons when minimized and re-expand active dock without resetting
- `frontend/src/utils/themeTokens.ts` — Shared Green/Dark chrome surface, border, emerald accent, and focus-ring tokens
- `frontend/src/i18n/translations.ts` — Add any new dock-specific plain-language keys (Minimize, Expand, Loading dock, Shot N/M, Prev, Next) across all 4 languages (`EN`/`ID`/`MS`/`TH`)

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- `frontend/src/App.tsx` (lines 96–100): Row 2 (`<div data-testid="media-dock-slot" className="shrink-0 z-10 w-full empty:hidden" />`) is already reserved in the 4-row `h-[100dvh]` flex-column shell from Phase 14, and `board.applyRadarUpdate(update)` already handles atomic player + shuttle + opponent + incomingStrokeCode + ballRound updates.
- `frontend/src/hooks/useLivePerception.ts`: Already keeps `homographyRef.current = homography` synced on every render (line 151), so passing updated `homography` from `App.tsx` after `CourtCalibrationModal` saves automatically hot-updates projection without restarting `getUserMedia` or `PoseTracker`.
- `frontend/src/api/tier2Client.ts`: Exports `SAMPLE_MATCH_TIMELINE`, `MAX_VIDEO_SIZE_BYTES`, `canAttemptNetwork`, `requestVideoUploadSession`, `uploadVideoChunk`, `finalizeVideoUpload`, `pollVideoSession`, and `VideoTimelineEvent` — ready to move cleanly into a new `frontend/src/hooks/useVideoAnalysis.ts` hook.
- `frontend/src/utils/themeTokens.ts` & `frontend/src/i18n/translations.ts`: Ready to style and localize the new dock across Green/Dark themes and `EN`/`ID`/`MS`/`TH` languages with zero third-party dependencies.

### Established Patterns
- Lazy loading via `React.lazy` + `Suspense` keeps MediaPipe/perception and video upload modules out of the initial main-shell bundle (`<= 200 KB` gzipped guardrail, verified in Phase 18).
- `useMediaDockController` must remain ultra-lightweight in the main bundle (only holding `activeMode: 'none' | 'camera' | 'video'`, `dockState: 'expanded' | 'minimized'`, initial drill launch params, and open/minimize/expand/close handlers) while `PersistentMediaDockHost` is lazy-loaded only when `activeMode !== 'none'`.
- `AudioCueBanner` sits at `z-[70]` above Row 1/Row 2 chrome, and `CoachingPeekBar` expands as a `z-30` overlay over Row 3 — Row 2 dock at `z-20` (or `z-10`) cleanly participates in normal flex flow so Row 3 (`flex-1 min-h-0`) auto-resizes smoothly.

### Integration Points
- `App.tsx` currently passes `onStartDrillMode` to `DrillPlanModal` and `onOpenLiveCamera` / `onOpenVideoAnalysis` to `SettingsDrawer` — all 3 cleanly delegate to `useMediaDockController` (`openCamera({ mode: 'live' | 'drill', drillStroke })` and `openVideo()`).
- `CourtCalibrationModal`'s `onCalibrated` callback in `App.tsx` can store the freshly loaded `HomographyMatrix | null` (or increment a `calibrationVersion` state) and pass it into `PersistentMediaDockHost` so `useLivePerception` receives the updated matrix immediately without closing the camera.

</code_context>

<specifics>
## Specific Ideas

- User explicitly highlighted that **Practice Demo and Drill Mode** currently take up the entire screen inside the old `LiveCameraModal`, hiding the tactical court and stopping when closed — lifting `useLivePerception` into the Row 2 split/mini-player dock directly resolves this for Live Match, Practice Demo, and Drill Mode alike.
- Keeping a **single persistent `<video playsInline muted>` node** whose wrapper resizes between the compact ~40% split preview and the ~60px mini-player thumbnail guarantees iOS Safari and Android Chrome never drop the `MediaStream` track when minimizing/expanding.
- Auto-loading Shot 1 and collapsing to `< | Shot 1/M · Stroke | >` right after Video Analysis completes (or `"Try Sample Rally"` is tapped) makes reviewing an entire rally on the live tactical court effortless with one thumb.

</specifics>

<deferred>
## Deferred Ideas

- **Fast one-tap inline incoming shot selector:** Allow players/coaches to tap the incoming shot ("What shot came over?") directly on the main court screen in a single tap instead of opening and closing the `RadialStrokeWheel` bottom sheet during fast-paced live match play — capture for a quick follow-up (`/gsd-quick`) or v2.2 roadmap backlog.

</deferred>

---

*Phase: 17-persistent-collapsible-split-mini-player-media-dock*
*Context gathered: 2026-12-04*
