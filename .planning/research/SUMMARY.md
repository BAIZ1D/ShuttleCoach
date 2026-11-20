# Project Research Summary

**Project:** ShuttleCoach SEA — v2.1 Mobile UX Overhaul, Visual Redesign & Reliability
**Domain:** Offline-First Mobile Tactical Coaching PWA (BWF Badminton Court UI, Persistent Camera/Video Dock, Multi-Viewport Reliability)
**Researched:** 2026-11-20
**Confidence:** HIGH

## Executive Summary

ShuttleCoach SEA v2.0 shipped a strong technical core (`99.2 KB` gzipped main shell, `< 50 ms` ONNX Web Worker inference, 100% offline Workbox precaching), but real-phone testing exposed severe mobile usability, visual clarity, and media-lifecycle failures. Direct line-by-line audit of `frontend/src/` traced these issues to four root causes: (1) four competing `position: fixed` overlays lacking `env(safe-area-inset-*)` padding and hardcoded widths (`RadialStrokeWheel` at `392px`) that clip on `360px–390px` phones; (2) full-screen blocking modals (`LiveCameraModal`, `VideoAnalysisModal`) that conditionally unmount on close, immediately killing `getUserMedia` tracks and wiping extracted video timelines; (3) unlabeled return arrows with no incoming-shot trajectory and pervasive leaked engineering jargon (`AUDIO-01`, `DLT homography`, `TTS`, `Tier-2`, `PII`, `Acting Score`); and (4) `jsdom` layout blindness where 100% passing Vitest tests failed to catch mobile overflow and overlap.

The recommended v2.1 approach adds **zero (`0`) new production dependencies** and **one (`1`) new devDependency** (`@playwright/test@^1.65.1`). Every runtime fix — a 4-row `h-[100dvh]` flex-column shell with safe-area insets, an authentic BWF tournament green/teal SVG court with 9 clearly divided tactical zones, distinct incoming + numbered (`#1`/`#2`/`#3`) Win % return arrows, a zero-dependency `EN`/`ID`/`MS`/`TH` plain-language dictionary (`< 4 KB`), and a lazy-loaded persistent collapsible split/mini-player media dock — is built with native CSS, Tailwind 3.4, SVG 2, and React 19 state lifting. This keeps the main shell well below the `<= 200 KB` gzipped budget and 100% offline-capable for rural Southeast Asian smartphones.

The highest technical risks are **iOS/Android `<video>` stream teardown** during dock collapse/expand, **360px viewport clipping** under `overflow: hidden`, **iOS Safari `<select>` auto-zoom**, and **60Hz drag/drill state spam** hitting `localStorage` and ONNX inference. All four are mitigated structurally by keeping a single persistent `<video playsInline muted>` DOM node morphed purely via CSS classes inside a lazy-mounted `PersistentMediaDockHost`, moving primary chrome into an in-flow 4-row flex shell, enforcing `text-base` (`16px`) on inputs/selects, throttling/debouncing continuous updates, and gating completion on real-browser Playwright viewport tests (`360px–428px`) plus a physical-device QA protocol.

---

## Key Findings

### Recommended Stack

See [STACK.md](./STACK.md) for full rationale, version compatibility, and installation commands.

No new runtime libraries are warranted. Adding animation (`framer-motion`), canvas (`konva`/`d3`), UI kit (`radix`/`vaul`), or external i18n (`i18next`) packages would erode the `99.2 KB` gzipped shell budget without addressing the underlying CSS layout and React lifecycle defects.

**Core additions & native primitives:**
- **`@playwright/test` (`^1.65.1`, `devDependency`) + Chromium:** Real-browser layout engine testing against `vite preview` across `360×640`/`360×800`, `375×667`, `390×844`, and `428×926` viewports (with simulated safe-area CSS vars and Chromium fake camera streams). Exclude `e2e/**` from `vite.config.ts` `test.exclude` so Vitest ignores Playwright specs.
- **Native 4-Row Flex Shell (`h-[100dvh]`) + `env(safe-area-inset-*)`:** CSS custom properties (`--sat`, `--sab`, `--sal`, `--sar`) exposed as Tailwind `pt-safe`/`pb-safe` utilities eliminate notch/home-indicator collisions at `0 KB` JS cost.
- **Native SVG 2 (`<defs>`, `<linearGradient>`, `<marker>`, `vectorEffect="non-scaling-stroke"`):** Delivers Retina-crisp BWF tournament court gradients, regulation white lines, incoming arrow, and numbered `#1`/`#2`/`#3` return badges without canvas blur or library bloat.
- **Zero-Dependency Typed i18n Dictionary (`uiCopy.ts`):** Bundled synchronously (`< 4 KB` gzip) for guaranteed offline rendering in `EN`/`ID`/`MS`/`TH` (no external Google Fonts CDN or async JSON fetches).

### Expected Features

See [FEATURES.md](./FEATURES.md) for the complete feature landscape, jargon replacement table, and competitor comparison.

**Must have (table stakes):**
- **Codebase Audit & Conflict Fixes** — Fix `drillGenerator.ts` stroke-code mismatch (`0=smash` vs `0="Tight net shot"`), remove duplicate `"Change Shot"` button, remove leaked `AUDIO-01` ID and dev `"Test v2 Staging Handshake"` button, debounce 60Hz `recordWeakness()`.
- **Zero-Clipping Mobile Viewport Architecture (`360px–428px+`)** — Safe-area inset support, responsive shot picker (`<= 320px` / grid sheet), proper top/bottom court flex clearance, `16px` selects, and zero horizontal overflow.
- **Authentic BWF Tournament Court & 9 Tactical Zones** — Rich emerald/teal tournament mat, crisp white regulation lines, subtle doubles alley dimming, realistic net band, and high-contrast labeled 3×3 tactical zones readable outdoors.
- **Incoming Shot Arrow + Numbered/Percentage Return Arrows** — Distinct Opponent→Shuttle incoming trajectory plus Top-3 return arrows with arrowheads on all 3 and non-overlapping `#1 68%`, `#2 54%`, `#3 47%` pill badges directly on the court.
- **Plain-Language Localized UI (`EN`/`ID`/`MS`/`TH`)** — Eliminate all internal acronyms and ML jargon (`DLT homography`, `TTS`, `Tier-2`, `PII`, `Acting Score`, raw `INA`/`MAS`/`THA` codes, `(v2)`) across every screen and modal.
- **Non-Blocking, State-Preserving Live Camera & Video Dock** — Collapsible top split / 52px mini-player dock keeping Live Camera perception and Video Analysis timelines active and updating the court in real time.
- **Automated Multi-Viewport Playwright Validation** — Mathematical assertions for zero overflow, control containment, non-overlap, and E2E dock-to-court state sync.

**Should have (competitive differentiators):**
- **One-Tap On-Court Return Comparison** — 44–48px touch targets on `#1`/`#2`/`#3` arrow pills to switch active recommendation and trigger voice cue instantly.
- **Dock-Integrated Rally Stepper** — `< Prev` / `Next >` shot controls in the collapsed Video mini-dock (`Shot 2 of 6`) animating the court below without reopening a modal.
- **Outdoor High-Glare Contrast & BWF Broadcast Chrome** — Cohesive slate/emerald coaching surface replacing generic neon-dark glassmorphism.
- **Contextual Plain-Language Playstyle Badges** — `Balanced`, `Indonesia · Net Play`, `Malaysia · Attack`, `Thailand · Rally Control` localized in all 4 languages.
- **Real-Device Grassroots Validation Protocol** — Repeatable QA checklist for budget Android Chrome & iOS Safari standalone PWA.

**Defer (v2.2+):**
- Doubles 4-player tactical modeling (`DOUBLES-01`), landscape tablet split mode, and animated shuttle flight replay scrubbing.

### Architecture Approach

See [ARCHITECTURE.md](./ARCHITECTURE.md) for component boundaries, data-flow diagrams, and refactor build order.

Replace the flat fixed-overlay layout and blocking modals with a **4-Row Flex-Column Viewport Shell** (`h-[100dvh] flex flex-col overflow-hidden`) and a **Lazy-Mounted Persistent Media Dock Host**. Lightweight session orchestration (`activeSource: 'none' | 'camera' | 'video'`, `displayMode: 'expanded' | 'mini'`, `calibrationVersion`) lives in `App.tsx` (`~1 KB`), while heavy CV/upload hooks stay inside the lazy `media-dock` chunk so the initial shell stays `<= 200 KB` gzipped.

**Major components:**
1. **`App.tsx` + `useMediaDockController` (~1 KB, main shell)** — Composes the 4 in-flow rows (`TopHeaderBar`, `PersistentMediaDockHost`, `TacticalCourtStage`, `CoachingPeekBar`) and controls dock source/display mode without pulling MediaPipe or video code into the main bundle.
2. **`useTacticalBoard` (updated, main shell)** — Adds atomic `applyRadarUpdate()` and `applyTimelineEvent()` actions (preserving distinct `player` vs `shuttle` coordinates) and debounces `recordWeakness()` to stop 60Hz `localStorage` thrashing.
3. **`PersistentMediaDockHost` + `LiveCameraDock` + `VideoAnalysisDock` (new, lazy chunk)** — Mounted while `activeSource !== 'none'`; never unmounts on minimize/expand. `LiveCameraDock` morphs a **single persistent `<video>` DOM node** via CSS classes, throttles continuous `drill` emissions (`150 ms` / `0.12 m`), and reacts to `calibrationVersion` bumps. `VideoAnalysisDock` (`useVideoAnalysis` hook) retains upload/polling and `timeline[]` across auto-collapse and rally stepping.
4. **`CourtCanvas` + `CourtOverlay` (redesigned, main shell)** — Occupies `flex-1 min-h-0` (auto-resizing cleanly when the dock expands/collapses), removes the duplicate in-SVG `"Change Shot"` pill, and renders the BWF tournament court, 9 zones, incoming arrow, and numbered return badges.

### Critical Pitfalls

See [PITFALLS.md](./PITFALLS.md) for the full 14-item codebase conflict inventory (`C-01`–`C-14`), recovery strategies, and "Looks Done But Isn't" checklist.

1. **`viewport-fit=cover` Without Safe-Area Insets (`C-01`)** — `TopCornerControls` and `CoachingPeekBar` collide with iOS Dynamic Island and Home Indicator. **Avoid:** Move primary chrome into the 4-row flex shell with `pt-safe`/`pb-safe` (`env(safe-area-inset-*)`).
2. **Unmounting, Reparenting, or `display: none` on `<video>` (`C-03`, `C-14`)** — Conditional `<video>` JSX or Tailwind `hidden` severs `getUserMedia` or causes iOS WebKit to freeze hardware video decoding; stale `useMemo(..., [isOpen])` ignores recalibration. **Avoid:** Keep one stable `<video playsInline muted>` rendered in a visible compact thumbnail in mini-mode, read `videoElRef.current` dynamically in `tick()`, and propagate `calibrationVersion`.
3. **Hardcoded Widths & `overflow: hidden` Clipping on 360px Phones (`C-02`, `C-04`, `C-08`, `C-09`)** — `RadialStrokeWheel` (`392px`), unwrapping calibration buttons (`~340px`), tight 2-column score steppers, and `whitespace-nowrap` banners vanish off-screen. **Avoid:** Cap interactive widths at `min(calc(100vw - 2rem), 320px)` (or responsive 2/3-col shot grid), add `flex-wrap` + `min-w-0`, and remove duplicate `"Change Shot"` triggers.
4. **iOS `<select>` Auto-Zoom, `vh`/`dvh` Mismatch & Gesture/Z-Index Collisions (`C-05`, `C-06`, `C-07`, `C-13`)** — `text-sm` (`14px`) selects zoom iOS Safari permanently; `CoachingPeekBar` `onPointerDown` collapses on inner scroll; `AudioCueBanner` (`z-40`) hides behind `z-50` modals. **Avoid:** Use `text-base` (`16px`) on inputs/selects, standardize on `dvh`, remove `user-scalable=no`, restrict swipe gestures to the drag handle (`onPointerCancel` safe), and enforce a single centralized z-index scale (`z-50` for toasts).
5. **60Hz Drag/Drill Spam & `jsdom` Layout Blindness (`C-10`, Pitfall 8)** — Continuous drags/drill ticks spam `recordWeakness()` + `localStorage` and queue ONNX calls; Vitest `jsdom` cannot detect CSS clipping. **Avoid:** Debounce weakness logging (`>= 600 ms`), throttle drill emissions (`150 ms` / `0.12 m`), and run Playwright mobile viewport assertions against `vite preview`.

---

## Implications for Roadmap

Based on strict dependency ordering discovered across the four research tracks, v2.1 should execute as **5 sequential phases**:

### Phase 1: Codebase Audit, State Fixes & Zero-Clipping Mobile Shell
**Rationale:** Every downstream visual and dock change depends on removing broken fixed-position overlays, duplicate controls, and state bugs first so new UI isn't built atop a clipping DOM shell.
**Delivers:**
- 4-row `h-[100dvh] flex flex-col` shell in `App.tsx` with `env(safe-area-inset-*)` tokens (`pt-safe`/`pb-safe`) and centralized z-index scale (`AudioCueBanner` at `z-50`, max-width clamped).
- In-flow `TopHeaderBar` and `CoachingPeekBar` (using `dvh`, swipe restricted to drag handle with `onPointerCancel`), single non-overlapping rally action bar (removing duplicate in-SVG `"Change Shot"`), 360px-safe shot picker, `flex-wrap` calibration actions, `text-base` (`16px`) selects, and removal of `maximum-scale=1.0, user-scalable=no`.
- Bug fixes: `drillGenerator.ts` stroke-code mapping, atomic `applyRadarUpdate()`/`applyTimelineEvent()` in `useTacticalBoard.ts`, debounced `recordWeakness()`, and separate `player` vs `shuttle` coordinates + `150 ms`/`0.12 m` drill throttle in `useLivePerception.ts`.
**Addresses:** Zero-clipping mobile layout (`360px–428px+`), codebase conflict cleanup (`C-01, C-02, C-04, C-05, C-06, C-07, C-08, C-09, C-10, C-13`).
**Avoids:** Pitfalls 1, 3, 4, 5, 7.

### Phase 2: Authentic BWF Tournament Court & Visual Redesign
**Rationale:** Arrow contrast, stroke colors, and `#1`/`#2`/`#3` badge legibility depend on the finalized tournament mat palette and 9-zone divider styling inside the now-unclipped `TacticalCourtStage`.
**Delivers:**
- Authentic BWF tournament green/teal court mat SVG (`CourtCanvas.tsx`) with subtle arena apron, crisp 40mm white regulation lines, subtle doubles alley dimming, and realistic net tape/posts.
- Clearly divided, high-contrast 3×3 (9-zone) tactical grid with legible outdoor-friendly zone guides and active-zone highlighting.
- Cohesive BWF broadcast-inspired coaching chrome (high-contrast neutral/slate surfaces, `tabular-nums`, WCAG AA/AAA legibility) across Green and Dark themes.
**Uses:** Native SVG 2 (`<defs>`, `<linearGradient>`, `vectorEffect="non-scaling-stroke"`), Tailwind 3.4 custom tokens.
**Implements:** Redesigned `TacticalCourtStage` / `CourtCanvas`.

### Phase 3: Intuitive Shot Visualization & Plain-Language Localized UX
**Rationale:** Pairs on-court tactical legibility (incoming vs numbered return arrows) with the zero-dependency 4-language `uiCopy.ts` dictionary so zone names, shot labels, and percentages are rendered in plain language everywhere in one cohesive pass.
**Delivers:**
- Distinct **Incoming Shot arrow** (Opponent → Shuttle) with localized incoming shot label in `CourtOverlay.tsx`.
- **Numbered (`#1`, `#2`, `#3`) return arrows** with arrowheads on all 3, visual rank hierarchy, and compact tappable (`44–48px`) Win % pill badges directly on the court.
- Zero-dependency `frontend/src/i18n/uiCopy.ts` (`EN`/`ID`/`MS`/`TH`) replacing 100% of cryptic acronyms and internal IDs (`AUDIO-01`, `DLT homography`, `TTS`, `Tier-2`, `PII`, `Acting Score`, `INA`/`MAS`/`THA` raw codes, `(v2)`) and removing `"Test v2 Staging Handshake"` from user UI.
**Addresses:** `C-11`, `C-12`, one-tap return comparison, contextual SEA playstyle badges.
**Avoids:** Pitfall 6.

### Phase 4: Persistent Collapsible Split / Mini-Player Media Dock
**Rationale:** With the 4-row flex shell, atomic board sync, and plain-language UI in place, lifting Live Camera and Video Analysis into the persistent Row 2 dock cleanly resizes the court beneath it without overlap or bundle bloat.
**Delivers:**
- `useMediaDockController.ts` (~1 KB in main shell) and lazy-loaded `components/dock/PersistentMediaDockHost.tsx`.
- `LiveCameraDock.tsx` with a single persistent `<video playsInline muted>` DOM node morphing between expanded split (`<= 34dvh`) and 52px mini-player (visible live thumbnail + pulsing LIVE indicator + 1-tap Stop), plus reactive `calibrationVersion` homography refresh.
- `useVideoAnalysis.ts` + `VideoAnalysisDock.tsx` persisting upload/polling and extracted `timeline[]`, auto-collapsing to a 52px mini-player with `< Prev` / `Next >` rally stepper (`Shot X of Y`) synced live to the court.
- Rewiring `TopHeaderBar`, `SettingsDrawer`, and `DrillPlanModal` to the dock controller and removing legacy `LiveCameraModal.tsx` & `VideoAnalysisModal.tsx`.
**Uses:** React 19 `React.lazy`, CSS transitions (`prefers-reduced-motion`), single-node `<video>` morphing.
**Implements:** `PersistentMediaDockHost` architecture; fixes `C-03` & `C-14`.
**Avoids:** Pitfall 2.

### Phase 5: Automated Multi-Viewport Playwright Suite & Real-Device Validation
**Rationale:** Runs against the completed v2.1 production bundle (`vite preview`) to mathematically verify zero clipping across localized string lengths (`ID`/`TH`), dock state transitions, bundle budget, and real-phone behavior.
**Delivers:**
- `@playwright/test@^1.65.1` setup (`frontend/playwright.config.ts`, `frontend/e2e/`, `vite.config.ts` `test.exclude` update).
- Automated viewport matrix tests (`360×640`, `360×800`, `375×667`, `390×844`, `428×926` + simulated iOS safe-area vars) asserting `scrollWidth <= innerWidth`, viewport containment, `>= 44px` touch targets, and zero bounding-box overlap across all screens, drawers, and dock states.
- E2E dock persistence tests (Live Demo & Sample Video Timeline → minimize → verify live court updates & rally stepper → Stop releases tracks) + zero-jargon regression scan + `<= 200 KB` gzip shell guardrail.
- Structured **Real-Device Grassroots Validation Protocol** for physical iOS Safari & Android Chrome standalone PWA sign-off.
**Addresses:** Automated multi-viewport validation & real-device QA.
**Avoids:** Pitfall 8 (`jsdom` layout blindness).

### Phase Ordering Rationale

- **Shell & State before Visuals & Dock:** Fixing `C-01`–`C-10` in Phase 1 establishes the `flex-1 min-h-0` court stage and atomic board reducers so Phases 2–4 never fight `position: fixed` collisions or race conditions.
- **Court Surface before Shot Arrows & Copy:** Phase 2 locks in the tournament mat greens and 9-zone geometry before Phase 3 tunes arrow/badge contrast and localized labels against those exact surfaces.
- **Dock after Core Court & Copy:** Phase 4 plugs directly into the finalized Row 2 flex slot using plain-language `uiCopy` strings and atomic board sync, avoiding double-rewriting modal copy before deleting legacy modals.
- **Playwright Gate Last (with Continuous Reuse):** Phase 5 validates the finished bundle, all 4 languages, and live dock transitions together, leaving a permanent CI guardrail against future mobile regressions.

### Research Flags

Phases likely needing targeted technical checks during planning:
- **Phase 4 (Persistent Media Dock):** Verify iOS Safari `<video playsInline muted>` playback behavior when CSS container dimensions morph between expanded and mini-thumbnail, and confirm `document.visibilitychange` cleanly pauses/resumes `rAF` without leaving orphaned `MediaStreamTrack`s.
- **Phase 5 (Playwright Multi-Viewport Suite):** Confirm Chromium fake-media-stream flags (`--use-fake-ui-for-media-stream`, `--use-fake-device-for-media-stream`) interact cleanly with `useLivePerception` in headless CI on Apple Silicon M1 (`8GB RAM`).

Phases with standard, well-understood patterns (skip extra research-phase):
- **Phase 1 (Mobile Shell & Bug Fixes):** Exact file/line defects (`C-01`–`C-13`) and CSS `100dvh` / `env(safe-area-inset-*)` fixes are already fully mapped.
- **Phase 2 (BWF Court Redesign):** Pure SVG 2 + Tailwind 3.4 tokens with exact BWF court geometry already in `courtGeometry.ts`.
- **Phase 3 (Shot Arrows & Plain-Language i18n):** Exact jargon inventory and `bezierPath.ts` / `policy_config.json` contracts are already verified.

---

## Confidence Assessment

| Area | Confidence | Notes |
|------|------------|-------|
| Stack | HIGH | Verified against `frontend/package.json`, `dist/assets` bundle size (`99.2 KB` gzip), Node `v20.20.2`, and live npm registry (`@playwright/test@1.65.1`). |
| Features | HIGH | Grounded in direct line-by-line audit of all components in `frontend/src/` and `models/onnx/policy_config.json`. |
| Architecture | HIGH | Root-cause lifecycle and sync bugs verified directly in `App.tsx`, `useTacticalBoard.ts`, `useLivePerception.ts`, `LiveCameraModal.tsx`, and `VideoAnalysisModal.tsx`. |
| Pitfalls | HIGH | All 14 codebase conflicts (`C-01`–`C-14`) verified with exact file/line references and documented iOS WebKit / Android Chrome constraints. |

**Overall confidence:** HIGH

### Gaps to Address

- **Real-Device iOS WebKit Quirks:** Headless Chromium emulates viewports and CSS safe-area variables accurately, but cannot fully replicate physical iOS Safari standalone PWA quirks (Dynamic Island insets, `<video>` hardware decode suspension, Web Speech API unlock). Handle via optional local Playwright WebKit spot-checks plus the Phase 5 Real-Device Grassroots Validation Protocol.
- **Thai & Indonesian String Length Overflow:** Translated `ID`/`MS`/`TH` strings can be 20–40% longer than English labels. Handle by running Phase 5 Playwright overflow assertions across all 4 language selections (`EN`, `ID`, `MS`, `TH`) on `360px` viewports.

---

## Sources

### Primary (HIGH confidence)
- [STACK.md](./STACK.md) — v2.1 stack additions, native CSS/SVG primitives, and `@playwright/test@1.65.1` registry verification.
- [FEATURES.md](./FEATURES.md) — Table stakes, differentiators, anti-features, and line-by-line jargon/bug audit of `frontend/src/`.
- [ARCHITECTURE.md](./ARCHITECTURE.md) — 4-row flex-column viewport shell, lazy `PersistentMediaDockHost`, single-node `<video>` morphing, and atomic board sync.
- [PITFALLS.md](./PITFALLS.md) — 14 verified codebase conflicts (`C-01`–`C-14`), 8 critical mobile/PWA pitfalls, recovery strategies, and verification checklist.

---
*Research completed: 2026-11-20*
*Ready for roadmap: yes*
