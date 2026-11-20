# Pitfalls Research & Codebase Conflict Audit

**Domain:** Mobile-First Badminton Tactical Coaching PWA — v2.1 Mobile UX Overhaul, Visual Redesign, Persistent Camera/Video Dock & Reliability
**Researched:** 2026-11-20
**Confidence:** HIGH (grounded in direct line-by-line audit of `frontend/index.html` and all UI components/hooks in `frontend/src/`)

---

## Existing Codebase Conflict Inventory

Every concrete bug and layout/lifecycle conflict verified in the current `v2.0` codebase before `v2.1` work begins:

| # | Severity | File & Lines | Concrete Defect / Conflict | Real-Phone Symptom |
|---|----------|--------------|----------------------------|--------------------|
| **C-01** | **CRITICAL** | `frontend/index.html:7`, `TopCornerControls.tsx:26`, `CoachingPeekBar.tsx:45,85`, `SettingsDrawer.tsx:143` | `viewport-fit=cover` is set in `<meta name="viewport">`, but **zero** `env(safe-area-inset-*)` rules exist anywhere in `frontend/src/`. | In standalone PWA mode on iPhone (Dynamic Island/notch + Home Indicator) and gesture-nav Android, `TopCornerControls` (`top-3`) renders behind the status bar/notch and `CoachingPeekBar` (`bottom-0`) collides with the home indicator. |
| **C-02** | **CRITICAL** | `RadialStrokeWheel.tsx:48-50,62-66,89-133`, `index.css:13`, `App.tsx:72` | Hardcoded `wheelSize = 328` + card `p-4` (32px) + backdrop `p-4` (32px) = **392px minimum width**; no `max-h` or `overflow-y-auto` on the card. | On 360px–375px phones (Galaxy A-series, Redmi, iPhone SE), left/right stroke buttons clip off-screen with no scroll because `html/body/#root/main` all set `overflow: hidden`. Clips vertically in landscape. |
| **C-03** | **CRITICAL** | `App.tsx:210-259`, `LiveCameraModal.tsx:94-114`, `useLivePerception.ts:185-189`, `VideoAnalysisModal.tsx:74-87,254-261,431-434` | `LiveCameraModal` and `VideoAnalysisModal` are conditionally mounted (`{isOpen && <Modal />}`), render `fixed inset-0 z-50` blocking backdrops, and explicitly call `stop()` / `cleanupResources()` / `cancelledRef.current = true` on close/unmount. | Users cannot see the court updating while Live Camera is running; closing the modal immediately kills `getUserMedia` tracks, `PoseTracker`, demo timer, and destroys the uploaded/extracted video timeline (even clicking "Load onto Court" wipes the timeline). |
| **C-04** | **CRITICAL** | `App.tsx:85,107-126`, `CourtCanvas.tsx:336-379`, `TopCornerControls.tsx:26` | Duplicate "Change Shot" buttons (fixed HTML cluster at `bottom-20 right-3`, ~328px wide, AND in-SVG pill `court-stroke-trigger` at `metersToSvg(0.9, -0.55)`). `App.tsx:85` reserves `pb-16` but **0px top padding** (`TopCornerControls` floats over far baseline) and 0px extra clearance for the floating cluster. | On 360px phones, the floating `Change Shot` + `Reset Rally` cluster spans ~91% of screen width, overlapping the in-SVG `Change Shot` pill and covering the near-court baseline/player puck. `TopCornerControls` obscures far-court Zones 7–9. |
| **C-05** | **HIGH** | `CoachingPeekBar.tsx:72-84,127` | Uses `max-h-[60vh]` (not `dvh`) for the expanded drawer, and binds `onPointerDown`/`onPointerUp` swipe-to-collapse on the entire `<section>` without `onPointerCancel` or scroll-position guards. | Scrolling inside the expanded drawer triggers `deltaY > 28` on `pointerUp` and accidentally collapses the drawer; `60vh` overflows visible viewport when mobile browser URL bar is shown. |
| **C-06** | **HIGH** | `SettingsDrawer.tsx:304-316`, `LiveCameraModal.tsx:230-242` | Native `<select>` elements use `text-sm` (`14px`, below iOS Safari's `16px` threshold). | Focusing either `<select>` on iOS Safari triggers automatic page zoom, permanently shifting the `overflow: hidden` layout off-center until reload. |
| **C-07** | **HIGH** | `AudioCueBanner.tsx:21-26` | Fixed at `top-16 z-40` with `whitespace-nowrap` and no `max-w`. | Hidden *behind* `LiveCameraModal` (`z-50`) during Drill/Live mode; long ID/MS/TH phrases overflow horizontally on 360px screens; collides with `TopCornerControls` once safe-area top inset is applied. |
| **C-08** | **HIGH** | `CourtCalibrationModal.tsx:350-378` | Inner button group (`Undo Last`, `Clear Taps`, `Reset Calibration`) uses `flex items-center gap-2` **without `flex-wrap`** (~340px wide inside a ~296px modal body on 360px phones). | Buttons overflow right edge of calibration modal on 360px–390px phones; calibration canvas uses `onClick` without `touch-action: none`. |
| **C-09** | **HIGH** | `SettingsDrawer.tsx:193-251` | Two-column score stepper (`grid-cols-2 gap-3`) packs two `min-w-[48px]` buttons + `text-2xl` digits into ~130px inner width on 360px phones. | Score digits cram against `+/-` buttons and clip/wrap on 360px screens or with OS dynamic font scaling. |
| **C-10** | **HIGH** | `useTacticalBoard.ts:180-193` | `recordWeakness()` runs inside the `predict()` effect on every `query` update (including 60Hz `pointermove` frames during puck drags) and synchronously writes `localStorage`. | Dragging a player puck across the backcourt for 1 second logs 20–40 duplicate weakness events and stalls main-thread drag frames on budget Android phones. |
| **C-11** | **MEDIUM** | `DrillPlanModal.tsx:170`, `SettingsDrawer.tsx:196,302,394,441-556`, `LiveCameraModal.tsx:319`, `VideoAnalysisModal.tsx:280`, `CourtCalibrationModal.tsx:170`, `TopCornerControls.tsx:15` | Internal IDs (`AUDIO-01`), eng jargon (`TTS`, `DLT homography matrix`, `Tier-2`, `PII`, `Acting Score`, `Accessible Selector`, `(v2 Preview)`, `Test v2 Staging Handshake`), and unexplained acronyms (`INA`/`MAS`/`THA`) exposed in user UI. | Feels developer-built / generic "AI-made" and confuses grassroots players and school coaches. |
| **C-12** | **MEDIUM** | `CourtOverlay.tsx:131-194`, `App.tsx:225-227` | No incoming-shot arrow rendered on court; recommended return arrows lack rank badges (`#1`, `#2`, `#3`) and win/confidence `%` labels; `onRadarUpdate` overwrites `shuttlePosition` with `playerPosition` unconditionally. | Players cannot tell at a glance which shot is incoming vs recommended returns, or compare Top-3 options without opening the bottom drawer. |
| **C-13** | **MEDIUM** | `frontend/index.html:7` | `<meta name="viewport">` sets `maximum-scale=1.0, user-scalable=no`. | Fails WCAG 2.1 AA / Lighthouse accessibility audits; blocks pinch-zoom on Android while iOS Safari ignores it anyway. |
| **C-14** | **MEDIUM** | `LiveCameraModal.tsx:69-72` | `storedHomography` is memoized only on `[isOpen]`. | Once Live Camera becomes a persistent dock in v2.1, calibrating the court in `CourtCalibrationModal` will leave the running dock using a stale `null` or old homography matrix unless homography state is shared/lifted. |

---

## Critical Pitfalls

### Pitfall 1: `viewport-fit=cover` Without Safe-Area Insets Clips Top & Bottom Chrome

**What goes wrong:**
On notched iPhones (Dynamic Island / notch + 34px Home Indicator) and Android gesture-navigation phones, `fixed top-3` (`TopCornerControls.tsx:26`) renders directly behind the OS clock/Dynamic Island, and `fixed bottom-0` (`CoachingPeekBar.tsx:45,85`) sits under the OS home swipe bar. Tapping the bottom coaching bar accidentally triggers the OS app-switcher gesture.

**Why it happens:**
`frontend/index.html:7` opts into edge-to-edge rendering with `viewport-fit=cover` (required for full-bleed standalone PWAs), but desktop DevTools mobile emulation renders `env(safe-area-inset-*)` as `0px`. Without explicit safe-area CSS utilities, every edge-pinned element breaks on real phones.

**How to avoid:**
- Define safe-area utility classes or CSS custom properties in `frontend/src/index.css`:
  ```css
  :root {
    --sat: env(safe-area-inset-top, 0px);
    --sab: env(safe-area-inset-bottom, 0px);
    --sal: env(safe-area-inset-left, 0px);
    --sar: env(safe-area-inset-right, 0px);
  }
  ```
- Move top chrome, collapsible dock, and bottom coaching bar into a **single flex-column shell** (`min-h-[100dvh] h-[100dvh] flex flex-col`) where:
  - Top header applies `pt-[max(0.5rem,env(safe-area-inset-top))]` and `px-[max(0.75rem,env(safe-area-inset-left))]`.
  - Bottom coaching bar applies `pb-[env(safe-area-inset-bottom)]`.
  - Drawers and modals apply safe-area top/bottom padding to their scroll containers.
- Reserve `fixed` positioning strictly for full-screen modals/drawers and toasts — never float primary controls over the court canvas.

**Warning signs:**
- Any `fixed top-*` or `fixed bottom-*` class without `env(safe-area-inset-*)`.
- Court SVG rendering underneath floating top/bottom pills instead of occupying a dedicated `flex-1 min-h-0` viewport slot.

**Phase to address:**
Phase 1 (Codebase Audit & Zero-Clipping Mobile Shell Architecture).

---

### Pitfall 2: Unmounting or Reparenting `<video>` Destroys `getUserMedia` & Breaks iOS/Android Camera Streams

**What goes wrong:**
Converting `LiveCameraModal` and `VideoAnalysisModal` into a collapsible split / mini-player dock will still break on real phones if:
1. Closing/minimizing unmounts the hook (`useLivePerception` or video upload/timeline state), calling `track.stop()` and wiping timeline state (current bug in `App.tsx:210-259`, `LiveCameraModal.tsx:94-114`, `VideoAnalysisModal.tsx:74-87`).
2. Switching between "Expanded Dock" and "Minimized Mini-Player" renders two different `<video>` JSX branches (`{expanded ? <video ref={...} /> : <video ref={...} />}`). React unmounts the first `<video>` and mounts a new one, leaving `useLivePerception`'s `requestAnimationFrame` loop (`useLivePerception.ts:321,441`) reading from a detached `<video>` with `videoWidth === 0` — or causing iOS Safari to pause the new `<video>` because `play()` was not triggered cleanly.
3. Hiding `<video>` with `display: none` (`hidden` in Tailwind) on iOS Safari causes WebKit to suspend hardware video decoding, freezing `ctx.drawImage(videoEl, ...)` and `PoseTracker.detectForVideo()` on the last frame!

**Why it happens:**
Developers treat camera/video UI as a modal view rather than a **persistent media session + view-mode state** (`'closed' | 'mini' | 'expanded'`).

**How to avoid:**
- Lift `useLivePerception` and a new `useVideoAnalysis` session hook into a persistent controller above the dock (e.g., in `App.tsx` or a dedicated `MediaDockContext`), with explicit **Minimize** (keeps stream/timer/upload/timeline alive) vs **Stop & Close** (releases camera tracks and resets session) actions.
- Keep a **single stable `<video playsInline muted autoPlay>` element** mounted for the entire active camera session, and transition its container dimensions via CSS layout classes (`h-20 w-32` in mini-player vs `aspect-video w-full` in expanded mode) rather than conditional JSX branches.
- Store `videoElRef.current` in a ref read dynamically inside `tick()` instead of capturing a stale `videoEl` parameter in `startCamera`'s closure (`useLivePerception.ts:321,441`).
- Never apply `display: none` to an actively-sampled `<video>`; in mini-player mode, show the live compact thumbnail preview (which also gives the coach instant framing feedback!).
- Lift `homography` state into `App.tsx` (or pass a revision counter) so calibrating in `CourtCalibrationModal` immediately updates the live dock's `homographyRef.current` without restarting the camera.

**Warning signs:**
- `if (!isOpen) return null;` inside a component that owns `useLivePerception` or `useState` for video timeline/upload progress.
- `useEffect(() => () => stop(), [])` inside a collapsible view component.
- Two `<video>` elements rendered conditionally by dock state.

**Phase to address:**
Phase 4 (Persistent Collapsible Split / Mini-Player Dock for Live Camera & Video).

---

### Pitfall 3: Hardcoded Pixel Widths & `overflow-hidden` Clipping on 360px–390px Phones

**What goes wrong:**
Budget Android phones widely used in rural Indonesia, Malaysia, and Thailand have `360px` CSS viewport width (e.g., Samsung Galaxy A05/A14, Xiaomi Redmi A-series, Oppo A18). Fixed-pixel widgets (`RadialStrokeWheel` at `328px + 64px = 392px`), unwrapping button rows (`CourtCalibrationModal.tsx:351`), tight 2-column steppers (`SettingsDrawer.tsx:193`), `whitespace-nowrap` banners (`AudioCueBanner.tsx:26`), and wide floating clusters (`App.tsx:107`, ~328px) silently clip off-screen because `index.css:13` and `App.tsx:72` set `overflow: hidden`.

**Why it happens:**
Designing on a 1440px desktop or 430px iPhone Pro Max viewport hides 360px overflows. Combined with `overflow-hidden`, horizontal overflow never produces a visible scrollbar — elements simply vanish past the edge.

**How to avoid:**
- Ban hardcoded pixel widths `> 280px` on interactive containers; size `RadialStrokeWheel` (or replace/adapt it with a responsive grid/compact radial wheel using `min(calc(100vw - 2rem), 320px)` and scaled radius, or a 2-column / 3-column mobile shot sheet with clear icons + plain names).
- Enforce `min-w-0` on flex children, `flex-wrap` on all multi-button action rows, and `max-w-[calc(100vw-1.5rem)]` on floating toasts/banners.
- Remove the duplicate in-SVG `Change Shot` pill (`CourtCanvas.tsx:336-379`) and place primary rally controls (`Incoming Shot` + `Reset`) in a dedicated non-overlapping toolbar strip above or below the court.
- Run automated Playwright layout assertions at **360×640**, **375×667**, **390×844**, **412×915**, **428×926**, and **768×1024** checking `document.documentElement.scrollWidth <= window.innerWidth` AND bounding-box containment/non-overlap for every interactive element.

**Warning signs:**
- Any inline `style={{ width: '328px' }}` or `whitespace-nowrap` without `truncate` + `min-w-0`.
- `grid-cols-2` containing `min-w-[48px]` buttons without checking `360px - padding` math.
- Any `flex items-center gap-2` with 3+ labeled buttons missing `flex-wrap`.

**Phase to address:**
Phase 1 (Zero-Clipping Mobile Shell) & Phase 5 (Automated Multi-Viewport Validation).

---

### Pitfall 4: iOS Safari `<select>` Auto-Zoom, `100vh` vs `100dvh` Mismatch, and `user-scalable=no`

**What goes wrong:**
1. Tapping a `<select>` with `font-size: 14px` (`text-sm` in `SettingsDrawer.tsx:309`, `LiveCameraModal.tsx:235`) causes iOS Safari to zoom the entire page to 16px equivalent. Because `html/body/#root` are `overflow: hidden`, the user is stuck zoomed-in and cannot easily pan back.
2. `CoachingPeekBar.tsx:127` uses `max-h-[60vh]` while `App.tsx:72` uses `h-[100dvh]`. On mobile browsers with a visible address bar, `60vh` is computed against the *large* viewport height, causing the expanded drawer to exceed 60% of the actual visible screen and collide with top controls.
3. `frontend/index.html:7` sets `maximum-scale=1.0, user-scalable=no`, breaking WCAG 2.1 AA accessibility without actually preventing iOS zoom.

**Why it happens:**
Tailwind's `text-sm` looks crisp on desktop, and `vh` is muscle memory even when `dvh` is used elsewhere in the same app.

**How to avoid:**
- Set `text-base` (`16px`) on all `<input>`, `<select>`, and `<textarea>` elements (or use custom accessible button sheets).
- Standardize strictly on `dvh` (`h-[100dvh]`, `max-h-[55dvh]`, `max-h-[88dvh]`) with a `100vh` fallback only in CSS (`height: 100vh; height: 100dvh;`).
- Update `frontend/index.html:7` to `content="width=device-width, initial-scale=1.0, viewport-fit=cover"` and rely on `touch-action: none` specifically on `<CourtCanvas>` and `<CourtCalibrationModal>` canvases so court dragging never scrolls/zooms the page while text remains accessible.

**Warning signs:**
- Any `text-xs` or `text-sm` on `<select>` or `<input>`.
- Any `vh` utility class (`h-screen`, `max-h-[60vh]`) instead of `dvh`.

**Phase to address:**
Phase 1 (Zero-Clipping Mobile Shell).

---

### Pitfall 5: Pointer, Swipe & Scroll Gesture Collisions + Ad-Hoc Z-Index Layering

**What goes wrong:**
1. `CoachingPeekBar.tsx:72-84` attaches `onPointerDown`/`onPointerUp` swipe detection to the entire `<section>`, including the scrollable `coaching-drawer-content`. Scrolling up/down inside the drawer triggers `deltaY > 28` and unexpectedly collapses it; cancelled touches leave `dragStartY.current` stale.
2. `AudioCueBanner.tsx:21` is `z-40`, so it renders *behind* `LiveCameraModal` (`z-50`) — visual coaching cues are completely invisible in Live Camera / Drill mode!
3. Ad-hoc `z-20`, `z-30`, `z-40`, `z-50`, `z-[60]` scattered across 9 files makes adding a collapsible dock error-prone (e.g., dock accidentally covering `SettingsDrawer` or `RadialStrokeWheel`).

**Why it happens:**
Each component picked its own `z-*` number locally without a shared layering contract, and swipe gestures were added to the outer container instead of a dedicated drag handle.

**How to avoid:**
- Establish a single documented z-index scale in `frontend/src/index.css` or `tailwind.config.js`:
  - `z-0`: Court canvas & in-flow flex chrome (Top bar, Media Dock, Bottom peek bar)
  - `z-20`: Expanded bottom coaching sheet backdrop + sheet
  - `z-30`: Slide-over `SettingsDrawer` & `RadialStrokeWheel` / Shot Picker
  - `z-40`: Full modals (`CourtCalibrationModal`, `DrillPlanModal`)
  - `z-50`: Transient `AudioCueBanner` / toast notifications (ALWAYS above dock and modals!)
- Restrict `CoachingPeekBar` swipe-to-expand/collapse strictly to the **drag handle / collapsed header bar**, add `touch-action: none` on that handle only, and reset `dragStartY.current = null` in `onPointerCancel`.
- Keep the collapsible Live Camera / Video Dock **in normal flex flow** (top slot between header and court) so when it expands or minimizes, the court SVG smoothly resizes to fit the remaining height via `flex-1 min-h-0` with zero overlap!

**Warning signs:**
- `onPointerDown`/`onPointerUp` swipe handlers wrapping an `overflow-y-auto` container.
- Any `z-[60]` or ad-hoc `z-*` value outside the centralized scale.
- Toasts (`AudioCueBanner`) having a lower z-index than drawers/modals.

**Phase to address:**
Phase 1 (Mobile Shell & Z-Index Contract) & Phase 4 (Collapsible Dock).

---

### Pitfall 6: Cryptic Acronyms, Developer Jargon & Visual Clutter During Redesign

**What goes wrong:**
In v2.0, internal engineering terminology leaked directly into user-facing screens (`AUDIO-01`, `TTS`, `DLT homography matrix`, `Tier-2`, `PII`, `Acting Score`, `(v2 Preview)`, `Test v2 Staging Handshake`, `INA`/`MAS`/`THA`). Meanwhile, the court SVG shows 3 unlabeled Bezier curves with no incoming shot arrow, so players cannot distinguish incoming vs predicted returns or compare `#1`/`#2`/`#3` directly on the court.

**Why it happens:**
Engineering labels from specs/code (`acting_score`, `AUDIO-01`, `Tier-2`) get copied straight into JSX during fast feature sprints, and Tailwind's default `slate-900` + `#FACC15` card template creates a generic "AI dashboard" look.

**How to avoid:**
- Create a single user-facing copy/i18n dictionary for UI chrome across `EN`/`ID`/`MS`/`TH` so zero internal acronyms or requirement IDs appear in JSX.
- On the court SVG:
  - Render a **distinct Incoming Shot arrow** (e.g., clean white/slate dashed arc from opponent position → incoming shuttle landing point with a subtle shuttlecock/dot marker) clearly separated visually from the return arrows.
  - Render **numbered (`#1`, `#2`, `#3`) return arrows** with compact pill badges showing `#1 · 68%` (or `#1` + win% pill) positioned cleanly along/near each landing target, with active rank highlighted and alternatives clearly tappable without overlapping puck labels.
  - Upgrade the court surface to an **authentic BWF tournament mat** (rich deep emerald/teal tournament court with subtle court-grain/border contrast, crisp regulation white lines, subtle net mesh texture, and clearly divided + plainly named far-court tactical zones like `Front Left`, `Mid Center`, `Back Right` or clean zone dividers).
- Remove the leftover v1.0 `"Test v2 Staging Handshake"` debug button from `SettingsDrawer.tsx:547-586`.

**Warning signs:**
- Any regex match in `frontend/src/components/` for `AUDIO-`, `CAM-`, `CV-`, `DRILL-`, `Tier-2`, `DLT`, `homography`, `TTS`, `PII`, `(v2`, `Acting Score`.
- Return arrows on the court without rank numbers or percentage indicators.

**Phase to address:**
Phase 2 (Authentic BWF Tournament Court & Visual Redesign) & Phase 3 (Intuitive Shot Visualization & Plain-Language UX).

---

### Pitfall 7: 60Hz Drag Loops Spamming `localStorage` & Inference During Touch Drags

**What goes wrong:**
In `useTacticalBoard.ts:180-193`, every `query` change triggers `predictor.predict(query)` and — whenever `win_prob < 0.45` or `is_defensive_recovery` — immediately calls `recordWeakness()` which serializes and writes JSON to `localStorage`. While dragging a puck on a phone, `onPointerMove` fires at 60Hz, causing dozens of duplicate weakness logs per second and main-thread jank on budget Android devices.

**Why it happens:**
`recordWeakness` was placed directly in the continuous prediction `useEffect` without debouncing or gating on pointer-release (`pointerUp`) / stroke-commit events.

**How to avoid:**
- Log weaknesses only on **settled states** (e.g., debounced 600–800ms after the last position/stroke change, or explicitly on `pointerUp` / live hit detection / timeline load), and deduplicate identical `(strokeCode, zone)` logs within a short cooldown window.
- Throttle/coalesce `onPointerMove` court state updates via `requestAnimationFrame` if needed so ONNX Web Worker requests don't queue up behind 60Hz touch events.

**Warning signs:**
- Dragging a player puck for 2 seconds jumps the Settings `"X logged"` weakness badge by +30.
- Frame drops when dragging pucks on mid/low-tier Android devices.

**Phase to address:**
Phase 1 (Codebase Audit & State Conflict Fixes).

---

### Pitfall 8: `jsdom` Layout Blindness ("All Unit Tests Pass, Still Clips on Real Phone")

**What goes wrong:**
`v2.0` had 100% passing Vitest tests, yet clipped severely on a real phone. `jsdom` does not compute CSS layout, flexbox wrapping, `dvh`, `safe-area-inset`, `z-index` occlusion, or `overflow: hidden` clipping — `getBoundingClientRect()` returns `{0, 0, 0, 0}` unless mocked.

**Why it happens:**
Relying solely on unit tests (`vitest` + `@testing-library/react`) for mobile UI verification.

**How to avoid:**
- Add a lightweight **Playwright mobile viewport test suite** (Chromium mobile emulation + WebKit/iOS viewport profiles at `360×640`, `375×667`, `390×844`, `428×926`) that verifies:
  1. Zero horizontal overflow (`scrollWidth <= innerWidth`) across every screen, drawer, modal, and dock state.
  2. Every visible interactive button/pill lies within viewport bounds (`left >= 0`, `right <= innerWidth`, `top >= 0`, `bottom <= innerHeight`) and meets `>= 44×44px` touch targets.
  3. Zero bounding-box overlap between top bar, collapsible dock, court canvas, and bottom coaching bar.
  4. Persistent dock E2E test: start Live Demo / load Sample Video Timeline → minimize dock → verify court updates live and timeline remains intact when re-expanded.
- Pair automated Playwright checks with a structured **Real-Device Validation Checklist** (iOS Safari standalone PWA + Android Chrome standalone PWA, portrait + landscape, real camera permission + minimize/expand).

**Warning signs:**
- Mobile layout changes merged with only `vitest run` verification and no real browser layout check.

**Phase to address:**
Phase 5 (Automated Multi-Viewport & Real-Device Validation).

---

## Technical Debt Patterns

| Shortcut | Immediate Benefit | Long-term Cost | When Acceptable |
|----------|-------------------|----------------|-----------------|
| Floating `fixed` controls over the court SVG | Quick positioning without refactoring flex shell | Guaranteed overlap with court lines, pucks, and safe areas across phone aspect ratios | **Never** for primary controls; only for transient toasts and full-screen modals |
| Keeping media/upload state inside modal components | Less prop drilling in `App.tsx` | Closing/minimizing modal kills camera tracks, MediaPipe worker, and video timeline | **Never** for long-running sessions (Camera, Video Upload/Timeline) |
| Hardcoded `px` sizes (`wheelSize = 328`) | Easy trigonometry for radial menus | Guaranteed clipping on 360px budget SEA smartphones | **Never** — always derive from container width (`ResizeObserver` or CSS `min()`) |
| `backdrop-blur` on stacked full-screen layers over live `<video>` | Polished glass look on desktop/M1 | Severe GPU/battery throttling (<15 fps) on budget Android WebView/Chrome while camera is running | Only on static modals when camera is paused; use clean solid/translucent surfaces (`bg-slate-900/95`) over live video |
| Leaving dev/staging buttons (`Test v2 Staging Handshake`) in user Settings | Convenient manual smoke test | Confuses end users and undermines trust | **Never** in production UI — gate behind `import.meta.env.DEV` or remove |

---

## Integration Gotchas

| Integration | Common Mistake | Correct Approach |
|-------------|----------------|------------------|
| **`getUserMedia` + Collapsible Dock** | Unmounting `<video>` or toggling `display: none` when minimizing dock | Keep one mounted `<video playsInline muted autoPlay>` inside the persistent dock, resize its container between expanded and compact mini-player strip, and read `videoElRef.current` dynamically in the `rAF` loop |
| **iOS Safari Web Speech API (`voiceCoach.ts`)** | Calling `voiceCoach.unlockVoice()` inside a `useEffect` or after an `await` | Keep `voiceCoach.unlockVoice()` synchronous inside the user's `onClick` handler (preserving v2.0's working pattern when moving voice controls into the dock) |
| **Court Calibration → Live Dock Homography** | Caching `loadStoredHomography()` in `useMemo(..., [isOpen])` inside the camera component | Lift `homography` state into `App.tsx` (or a shared hook) and pass it as a prop so saving/resetting calibration updates the running dock immediately |
| **Tier-2 Chunked Video Upload (`VideoAnalysisModal`)** | Cancelling upload/poll loop on modal close (`cancelledRef.current = true`) | Lift upload/polling state into `useVideoAnalysis` hook so minimizing the dock continues chunk upload & polling in the background and shows a live progress pill in the mini-player |
| **Workbox PWA Service Worker (`vite-plugin-pwa`)** | Testing CSS/layout fixes on a real phone while an old SW cache serves stale JS/CSS | Verify `updateAvailable` banner / hard-refresh or clear site data during real-device QA, and ensure new fonts/icons/assets are matched by `globPatterns` in `vite.config.ts:42` |

---

## Performance Traps

| Trap | Symptoms | Prevention | When It Breaks |
|------|----------|------------|----------------|
| **60Hz `recordWeakness()` + `localStorage.setItem` during puck drag** (`useTacticalBoard.ts:180-193`) | Janky drag frames on budget Android; inflated weakness counts | Debounce weakness logging (≥600ms) or commit on `pointerUp` / discrete hit event | Immediately on first drag on any budget Android phone |
| **Heavy `backdrop-blur-sm` + CSS `animate-ping` over live `<video>` + MediaPipe** | Thermal throttling and frame drops (<10 fps) on 2–4GB RAM Android phones | Use crisp opaque/semi-opaque surfaces on the live dock; prefer GPU-composited `transform`/`opacity` animations and respect `prefers-reduced-motion` | Any sustained >30s Live Camera session on mid/low-tier SEA phones |
| **Re-rendering full `<CourtCanvas>` + `<CourtOverlay>` on every video frame (30fps)** | High CPU usage and battery drain even when player hasn't moved | Throttle `onRadarUpdate` emissions (e.g., ≥5cm movement delta or 10Hz cap) and memoize static court lines (`React.memo` on static SVG court base) | Live Camera mode at 20–30fps on mobile Safari/Chrome |
| **Bundle bloat from redesign assets/fonts/icons** | Initial PWA gzipped main shell exceeds `200 KB` budget (`99.2 KB` today) | Keep court graphics pure lightweight SVG, use system/variable font subsetting (or self-hosted tiny WOFF2), and keep `LiveCamera` / `VideoAnalysis` / `Calibration` / `DrillPlan` lazy-loaded | Adding large raster court textures or un-subsetted web fonts |

---

## Security & Privacy Mistakes

| Mistake | Risk | Prevention |
|---------|------|------------|
| **Camera `MediaStream` tracks left active when user expects camera to be off** | Privacy violation & battery drain if "Minimize" vs "Stop Camera" is ambiguous | Make the minimized dock show a unmistakable pulsing **LIVE** camera indicator + thumbnail + 1-tap **Stop** button, and auto-pause/stop tracks on `document.visibilitychange` (`hidden`) if desired or clearly indicate active capture |
| **Unrevoked `URL.createObjectURL(file)` for local video preview in dock** | Memory leak (up to 50MB per selected clip) crashing 8GB M1 or 3GB Android browsers | Always pair `URL.createObjectURL` with `URL.revokeObjectURL` in `useEffect` cleanup and when replacing/clearing `selectedFile` |
| **Keeping `user-scalable=no` in `index.html`** | Accessibility regression (blocks zoom for visually impaired coaches/students) | Remove `maximum-scale=1.0, user-scalable=no`; use `touch-action: none` strictly on interactive court/calibration SVGs |

---

## UX Pitfalls

| Pitfall | Current Codebase Location | User Impact | Better Approach |
|---------|---------------------------|-------------|-----------------|
| **Internal IDs & ML jargon in UI** | `DrillPlanModal.tsx:170` (`AUDIO-01`), `SettingsDrawer.tsx:196,302,394,446,467,481,534,555` (`Acting Score`, `TTS`, `PII`, `DLT homography matrix`, `Tier-2`, `v2 Preview`, `Staging Handshake`) | Confuses grassroots players/coaches; looks like an unfinished engineering prototype | Replace with plain coaching language: `My Score`, `Voice Coaching`, `Court Setup (4 Corners)`, `Match Video Analysis`, `Private & Anonymous`, `Voice Cue: "..."`, and remove staging debug button |
| **Unexplained 3-letter country codes** | `TopCornerControls.tsx:15` (`Neutral`, `INA`, `MAS`, `THA`) | Non-BWF-familiar students don't know what `INA`/`MAS`/`THA` change | Label clearly as playstyle presets (`Balanced`, `Indonesia`, `Malaysia`, `Thailand` with compact flags/labels that fit 360px cleanly) |
| **Ambiguous arrows & missing incoming shot** | `CourtOverlay.tsx:131-194` | Users see 3 unlabeled colored curves and can't tell where the incoming shot came from or which return is `#1` vs `#2` vs `#3` | Add a distinct **Incoming Shot** arrow (opponent → shuttle) + numbered return badges (`#1`, `#2`, `#3`) with win% pills directly on the court |
| **Duplicate controls competing for space** | `App.tsx:107-126` AND `CourtCanvas.tsx:336-379` (two `Change Shot` buttons) | Visual clutter and overlap on small screens | Single clear **Incoming Shot** trigger pill + **Reset** button in a dedicated non-overlapping control bar |
| **Cryptic "Zone 7" without court zone meaning** | `CourtCanvas.tsx:184-201`, `CoachingPeekBar.tsx:108` | Players have to squint at faint `28%` opacity numbers to decode "Zone 7" | Clearly divide the 3×3 tactical grid on the BWF court with subtle, legible zone labels (e.g., `Back Left`, `Front Right` + zone number) and show plain-language zone names in coaching cards |

---

## "Looks Done But Isn't" Checklist

- [ ] **Safe-Area Insets:** Works in Chrome DevTools — verify on real iPhone standalone PWA (Add to Home Screen) with notch/Dynamic Island and Home Indicator, plus Android gesture bar.
- [ ] **360px Portrait & Landscape:** Works on iPhone 14 Pro (393px) — verify zero clipping at **360×640** AND **667×375 (landscape)** across Main Court, Expanded Coaching Drawer, Shot Picker, Settings Drawer, Calibration, Drill Plan, and Expanded/Minimized Dock.
- [ ] **Persistent Camera Dock:** Minimizing doesn't unmount — verify `videoEl.videoWidth > 0`, `fps > 0`, and court pucks keep moving on the main board while minimized, AND clicking **Stop** actually extinguishes the OS camera indicator LED (`track.stop()`).
- [ ] **Persistent Video Dock:** Loading Shot #1 onto the court keeps the dock open/minimized with the full timeline intact — verify user can tap Shot #2, #3, #4 in sequence without re-uploading or reloading the sample.
- [ ] **iOS `<select>` Focus:** Opening any dropdown on iOS Safari does NOT zoom or shift the viewport (`font-size >= 16px`).
- [ ] **Expanded Coaching Drawer Scroll:** Swiping down inside the expanded drawer scrolls the list smoothly without collapsing the drawer; only dragging the top handle collapses it.
- [ ] **Audio Cue Banner Layering:** Triggering a voice/visual cue while the dock is active or Drill Mode is running displays `AudioCueBanner` visibly *above* all chrome without overflowing 360px width.
- [ ] **Plain-Language Audit:** `rg` scan of `frontend/src/components/` returns **0** occurrences of `AUDIO-`, `Tier-2`, `DLT`, `homography`, `TTS`, `PII`, `Acting Score`, `v2 Preview`, or `Staging Handshake`.
- [ ] **Weakness Profiler Debounce:** Dragging a player puck continuously for 3 seconds logs at most 1 settled weakness entry, not 30+.
- [ ] **Bundle & Offline Parity:** `npm run build` keeps gzipped main shell `<= 200 KB`, all Workbox precache entries resolve offline, and inference stays `< 50 ms`.

---

## Recovery Strategies

| Pitfall | Recovery Cost | Recovery Steps |
|---------|---------------|----------------|
| **iOS Safari freezes `<video>` in minimized dock** | LOW | Replace any conditional `<video>` or `hidden` class with a single persistent `<video>` inside a compact visible thumbnail strip (`w-24 h-14`) in the mini-player bar; re-call `videoEl.play().catch(() => {})` on state transition |
| **Court SVG shrinks too small when dock is expanded on 640px-tall phones** | LOW | Cap expanded dock height at `max-h-[34dvh]` (or provide a 1-tap Split ↔ Mini toggle) so the court canvas always retains at least `45–50dvh` of playable vertical space |
| **Playwright catches overflow in `RadialStrokeWheel` on 360px** | LOW | Switch mobile shot picker below `420px` (or universally) to a compact 2-row / 3-column bottom sheet grid with 48px touch targets and clear shot icons, eliminating radial overflow completely |
| **Calibration saved while Live Dock is running doesn't take effect** | LOW | Lift `homography` to `App.tsx` state passed into the dock's `useLivePerception({ homography })`; since `homographyRef.current = homography` already updates synchronously on render (`useLivePerception.ts:129`), tracking updates on the very next frame |

---

## Pitfall-to-Phase Mapping

| Pitfall / Conflict | Prevention Phase | Verification |
|--------------------|------------------|--------------|
| **C-01, C-02, C-04, C-05, C-06, C-07, C-08, C-09, C-10, C-13** (Safe areas, 360px clipping, `dvh`, iOS `<select>` zoom, swipe/scroll conflict, z-index contract, 60Hz weakness spam) | **Phase 1: Codebase Audit & Zero-Clipping Mobile Shell** | Playwright viewport overflow/overlap tests at 360×640, 375×667, 390×844, 428×926 + Vitest unit tests for debounced weakness logging |
| **Generic AI styling & flat court surface** (BWF tournament mat, regulation lines, clearly divided tactical zones, cohesive slate/neutral chrome) | **Phase 2: Authentic BWF Tournament Court & Visual Redesign** | Visual snapshot review across Green & Dark themes + contrast check (`>= 4.5:1` WCAG AA) |
| **C-11, C-12** (Missing incoming arrow, unlabeled return arrows, cryptic acronyms & internal IDs across `EN`/`ID`/`MS`/`TH`) | **Phase 3: Intuitive Shot Visualization & Plain-Language UX** | Component tests verifying incoming arrow + `#1/#2/#3` + `%` badges + `rg` zero-jargon check across `frontend/src/components/` |
| **C-03, C-14** (Modal teardown killing camera/video, blocking backdrop, `<video>` reparenting, stale homography) | **Phase 4: Persistent Collapsible Split / Mini-Player Dock** | E2E test starting Live Demo & Sample Video Timeline → minimizing dock → asserting live court updates & preserved timeline + Stop releases tracks |
| **Pitfall 8** (`jsdom` layout blindness, real iOS/Android standalone PWA quirks) | **Phase 5: Automated Multi-Viewport & Real-Device Validation** | Automated Playwright mobile suite in CI/local + completed Real-Phone QA checklist on iOS Safari & Android Chrome |

---

## Sources

- Direct source audit of `frontend/index.html`, `frontend/src/index.css`, `frontend/src/App.tsx`, `frontend/src/components/{TopCornerControls,CoachingPeekBar,RadialStrokeWheel,SettingsDrawer,CourtCanvas,CourtOverlay,AudioCueBanner,LiveCameraModal,VideoAnalysisModal,CourtCalibrationModal,DrillPlanModal}.tsx`, `frontend/src/hooks/{useCourtPointers,useLivePerception,useTacticalBoard,useOfflineStatus}.ts`, `frontend/src/audio/voiceCoach.ts`, and `frontend/vite.config.ts`.
- WebKit / iOS Safari documented behaviors: `viewport-fit=cover` + `env(safe-area-inset-*)`, 16px input/select auto-zoom threshold, `100dvh` dynamic viewport units, and `<video playsInline>` suspension under `display: none`.
- MDN Web Docs: Pointer Events (`touch-action`, `setPointerCapture`, `pointercancel`), `MediaDevices.getUserMedia` track lifecycle, and WCAG 2.1 AA touch target & zoom guidelines.

---
*Pitfalls research for: ShuttleCoach SEA v2.1 Mobile UX Overhaul, Visual Redesign & Reliability*
*Researched: 2026-11-20*
