# Phase 14: Codebase Reliability Fixes & Zero-Clipping Mobile Shell - Research

**Researched:** 2026-11-20
**Domain:** React 19 + Tailwind CSS 3.4 Mobile PWA Viewport Shell, Pointer/Touch Gesture Isolation, Offline State Reliability (`localStorage` debouncing, atomic coordinate sync, canonical stroke ID mapping)
**Confidence:** HIGH

## User Constraints

> Verbatim from `14-CONTEXT.md`. Planner MUST honor all locked decisions and respect deferred/out-of-scope boundaries.

### Locked Decisions

#### Shot & Reset Action Placement
- **D-01:** Remove both the duplicate SVG `court-stroke-trigger` inside `CourtCanvas.tsx` and the floating `fixed bottom-20 right-3` action cluster in `App.tsx`.
- **D-02:** Place the single surviving `"Change Shot"` and `"Reset Rally"` controls in a compact, single-row action strip docked directly above the Coaching Bar in normal flex flow (Row 4 header / dock-above-coaching strip), keeping them within thumb reach without ever overlapping the SVG court or player pucks.
- **D-03:** Format the action strip for guaranteed single-row fit at `360px` across all 4 languages: active Incoming Shot pill (showing the current stroke name) on the left + a compact icon/short Reset button (`aria-label="Reset Rally"`) on the right.

#### Mobile Shot Selector Layout
- **D-04:** Replace the hardcoded `328px` radial ring in `RadialStrokeWheel.tsx` with a compact, safe-area-padded responsive bottom-sheet grid on **all** viewports (`max-h-[85dvh] overflow-y-auto`, zero horizontal clipping at `360px`).
- **D-05:** Arrange the 10 core BWF strokes (`0..9`) in a **2-column grid (5 rows)** of `min-h-[48px]` tiles (~155px wide at `360px` so multi-word and future `ID`/`MS`/`TH` stroke labels never wrap awkwardly or truncate), paired with a full-width `"Serve Start"` (`code = 10`) button. Preserve existing `data-testid="stroke-option-{code}"` attributes.

#### Expanded Coaching Bar Behavior
- **D-06:** Keep the collapsed `CoachingPeekBar` in Row 4 normal flex flow with `env(safe-area-inset-bottom)` padding, and restrict pointer swipe-to-expand/collapse gestures strictly to its dedicated drag handle so scrolling the Top-3 candidate list never collapses the sheet.
- **D-07:** When expanded, render the Top-3 coaching drawer as an **overlay sheet rising over the lower court** with a tap-outside scrim to collapse — keeping the SVG Court Stage dimensions completely stable without vertical layout jumps on `360×640` screens.
- **D-08:** Tapping a `#1`/`#2`/`#3` candidate card inside the expanded sheet updates `activeRank` and keeps the sheet open so players can compare all 3 tactical cues before dismissing via the chevron, handle swipe, or scrim tap.

#### Narrow 360px Chrome & Score Steppers
- **D-09:** Stack the `SettingsDrawer` score steppers vertically on narrow screens (`grid-cols-1 sm:grid-cols-2`) to preserve full `48px` touch targets and generous spacing on `360px` phones while remaining side-by-side on wider viewports.
- **D-10:** Render `AudioCueBanner` as a responsive bounded toast (`max-w-[calc(100vw-24px)]`, wrapping cleanly up to 2 lines, `pointer-events-none`) positioned safely below the top safe-area inset and layered at the highest chrome z-index above the dock, header, and coaching bar.

### the agent's Discretion
- Exact z-index numeric tokens (e.g., Header/Dock/Court `z-10`, Coaching overlay scrim/sheet `z-30`, Settings/Shot Sheet/Calibration modals `z-50`, `AudioCueBanner` `z-[70]`) as long as `AudioCueBanner` is always visible above dock/chrome and modals never collide.
- Exact `CourtCalibrationModal` button wrapping/stacking and `TopCornerControls` Row 1 horizontal spacing at `360px` to guarantee zero horizontal overflow and `>= 44–48px` touch targets.
- Internal helper structure for atomic player+shuttle coordinate updates in `useTacticalBoard.ts` / `useLivePerception.ts` and `>= 600 ms` debouncing for `recordWeakness()`.

### Deferred Ideas
None — discussion stayed within phase scope. Out-of-scope guardrails: BWF Tournament Court visual redesign (Phase 15), incoming/numbered return arrows and 4-language plain-language localization dictionary (Phase 16), Live Camera/Video Analysis persistent dock internals (Phase 17), and Playwright multi-viewport QA suite (Phase 18).

## Project Constraints (from GEMINI.md)

- **Compute / Hardware**: Runs smoothly on Apple Silicon M1 (8GB RAM).
- **Client Performance**: In-browser ONNX inference `< 50 ms`; main-shell gzipped bundle budget `<= 200 KB` (zero new runtime UI/animation libraries).
- **Connectivity**: Primary tactical board and coaching advice must function 100% offline via Service Worker and local model assets.
- **Stack**: React 19 + TypeScript 5 + Vite 6 + Tailwind CSS 3.4 + Lucide React + Vitest 3.2.
- **Approved UI Contract (`14-UI-SPEC.md`)**:
  - Strictly 4 font sizes (`12px`/`text-xs`, `14px`/`text-sm`, `16px`/`text-base`, `20px`/`text-xl`) and 2 weights (`400`/`font-normal`, `600`/`font-semibold`) in all modified components.
  - Minimum `48px` (`min-h-[48px]`, `min-w-[48px]`) touch targets on all primary interactive controls.
  - Z-index hierarchy: `z-10` (Rows 1–3), `z-20` (Row 4 Action Strip & collapsed `CoachingPeekBar`), `z-30` (Expanded `CoachingPeekBar` scrim + sheet), `z-50` (all modals/drawers), `z-[70]` (`AudioCueBanner`).
  - Non-blocking UI checker note: declare explicit primary focal point and icon-only `aria-label` fallbacks in plans.

## Summary

All 7 Phase 14 requirements (`FIX-01`–`FIX-04`, `LAY-01`–`LAY-03`) map directly to verified defects in the existing React 19 + Tailwind CSS 3.4 frontend (`frontend/src/`). No new npm dependencies are required; the existing 24-file / 105-test Vitest suite and `tsc --noEmit` currently pass cleanly `[VERIFIED: codebase test run]`.

Direct code inspection surfaced every exact root cause and two subtle cross-file findings that would have caused silent regressions if missed:
1. **`FIX-01` (`drillGenerator.ts`)**: `AUDIO_CALLOUTS_BY_STROKE` has a 3-way permutation bug against `models/onnx/policy_config.json` (`0=smash`, `3=drive`, `4=net shot` were mapped as `0=net shot`, `3=smash`, `4=drive`). Moreover, `DrillPlanModal.test.tsx:99` hardcodes the buggy assertion `expect(onStartDrillMode).toHaveBeenCalledWith(3, 'Explosive smash')` and must be updated alongside the fix `[VERIFIED: codebase grep]`.
2. **`FIX-02` & `FIX-03` (`useLivePerception.ts`, `useTacticalBoard.ts`, `App.tsx`)**: `LiveRadarUpdate` lacks `shuttleX`/`shuttleY`, `emitClassifiedHit` passes shuttle landing coordinates as `playerX`/`playerY`, `App.tsx` issues 4 sequential `setQuery` calls overwriting shuttle with player coordinates, `useLivePerception.ts:529-535` emits unthrottled 60Hz `onRadarUpdate` calls in drill mode, and `useTacticalBoard.ts:184` calls synchronous `recordWeakness()` (`localStorage.setItem`) on every 60Hz pointer move `[VERIFIED: codebase read]`.
3. **`FIX-04` & `LAY-01`–`LAY-03`**: `AUDIO-01` leaks in `DrillPlanModal.tsx:170`; `Test v2 Staging Handshake` lives in `SettingsDrawer.tsx:547-586`; `<select>` with `text-sm` (14px iOS zoom trap) exists in **two** files (`SettingsDrawer.tsx:309` AND `LiveCameraModal.tsx:235`); `CourtCalibrationModal.tsx:160` uses `z-[60]` (must align to `z-50`) and its footer button group lacks `flex-wrap` at 360px `[VERIFIED: codebase grep]`.

**Primary recommendation:** Execute Phase 14 in two cleanly separated tracks — (1) Core State & Reliability Fixes (`FIX-01`–`FIX-04`) with new unit tests for `useTacticalBoard` and `drillGenerator`, and (2) 4-Row `100dvh` Mobile Shell & 360px Responsive Chrome (`LAY-01`–`LAY-03`) — verifying every change against Vitest, `tsc --noEmit`, and `vite build` gzipped bundle budget.

## Architectural Responsibility Map

| Capability | Primary Tier | Secondary Tier | Rationale |
|------------|-------------|----------------|-----------|
| Canonical stroke ID mapping (`FIX-01`) | Browser / Client (`src/config/policyConfig.ts`, `src/drills/drillGenerator.ts`) | Static Asset (`models/onnx/policy_config.json`) | Static JSON is the single source of truth shared by ML export and offline PWA. |
| Atomic coordinate state & debounced `localStorage` (`FIX-02`, `FIX-03`) | Browser / Client (`src/hooks/useTacticalBoard.ts`, `src/hooks/useLivePerception.ts`) | Local Storage (`window.localStorage`) | All court interactions and weakness logging run 100% offline in browser state. |
| 4-row `100dvh` flex shell, safe-area insets & z-index layering (`LAY-01`–`LAY-03`) | Browser / Client (`index.html`, `src/index.css`, `src/App.tsx`, `src/components/*`) | — | Pure client layout, viewport meta, and touch-gesture isolation. |
| Automated reliability & layout contract tests | Local Dev / CI (`vitest` + `@testing-library/react` + `jsdom`) | — | Fast (< 30s) regression suite before Phase 18 Playwright multi-viewport QA. |

## Standard Stack

Zero external packages are added in Phase 14. All work uses the verified installed stack in `frontend/package.json` `[VERIFIED: frontend/package.json]`:

### Core
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| `react` / `react-dom` | `^19.1.0` | UI components & hooks | Existing app runtime `[VERIFIED: frontend/package.json]` |
| `tailwindcss` | `^3.4.17` | Mobile-first responsive utilities, `100dvh`, safe-area arbitrary values | Zero runtime JS overhead; keeps bundle `<= 200 KB` gzipped `[VERIFIED: frontend/package.json]` |
| `lucide-react` | `^0.511.0` | Accessible SVG icons (`Crosshair`, `RotateCcw`, `SlidersHorizontal`, etc.) | Tree-shaken icon set already in bundle `[VERIFIED: frontend/package.json]` |
| `typescript` | `^5.7.3` | Strict static typing for atomic coordinate payloads & stroke codes | Catches prop/contract drift via `tsc --noEmit` `[VERIFIED: frontend/package.json]` |

### Supporting (Test & Build)
| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| `vitest` | `^3.2.4` | Unit & hook testing (`vi.useFakeTimers()` for 600ms debounce & 150ms throttle) | All Phase 14 automated checks `[VERIFIED: frontend/package.json]` |
| `@testing-library/react` | `^16.3.0` | Component DOM & pointer-event interaction tests | Component & shell regression tests `[VERIFIED: frontend/package.json]` |
| `@testing-library/jest-dom` | `^6.6.3` | DOM assertions (`toBeInTheDocument`, `toHaveAttribute`) | Configured in `src/test/setup.ts` `[VERIFIED: frontend/package.json]` |
| `vite` | `^6.4.1` | Production bundle & gzipped size verification | Phase gate build check `[VERIFIED: frontend/package.json]` |

### Alternatives Considered
| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| Native CSS flex + `100dvh` + `env(safe-area-inset-*)` | `vaul` / `framer-motion` bottom sheet | Explicitly out of scope in `REQUIREMENTS.md` — violates `<= 200 KB` gzipped offline budget. |
| Custom `useRef` timer debounce in `useTacticalBoard.ts` | `lodash.debounce` | Adding a package for a 10-line `setTimeout`/`clearTimeout` ref is unnecessary overhead. |

## Architecture Patterns

### System Architecture Diagram

```mermaid
flowchart TD
    UserTouch["Touch / Pointer Events (60Hz)"] --> CourtPointers["useCourtPointers"]
    CameraRAF["Live Camera / Drill RAF Loop"] --> LivePerc["useLivePerception (150ms / 0.12m Drill Throttle)"]
    VideoClick["Video Timeline Event"] --> BoardHook["useTacticalBoard"]
    CourtPointers --> BoardHook
    LivePerc -->|"LiveRadarUpdate {playerX/Y, shuttleX/Y, opponentX/Y, strokeCode}"| BoardHook

    BoardHook -->|"Single Atomic setQuery()"| QueryState["TacticalQuery State"]
    QueryState --> Predictor["onnxPredictor.predict()"]
    Predictor -->|"Primary win_prob < 0.45 or recovery"| Debouncer["600ms Debounce Timer"]
    Debouncer -->|"Settled >= 600ms"| WeaknessLS["recordWeakness() -> localStorage"]
    WeaknessLS --> DrillGen["drillGenerator.ts (Aligned to policy_config.json)"]

    QueryState --> Shell["App.tsx 4-Row h-[100dvh] Flex Shell"]
    Shell --> R1["Row 1: TopCornerControls (z-10, safe-top)"]
    Shell --> R2["Row 2: Media Dock Slot (z-10, empty in P14)"]
    Shell --> R3["Row 3: Court Stage flex-1 min-h-0 (z-10)"]
    Shell --> R4["Row 4: Action Strip + Collapsed CoachingPeekBar (z-20, safe-bottom)"]
    Shell --> Overlay["Expanded CoachingPeekBar Scrim + Sheet (z-30)"]
    Shell --> Modals["RadialStrokeWheel Grid / SettingsDrawer / CourtCalibrationModal (z-50)"]
    Shell --> Toast["AudioCueBanner Bounded Toast (z-[70])"]
```

### Pattern 1: Canonical Stroke ID Alignment (`FIX-01`)
**What:** Align `AUDIO_CALLOUTS_BY_STROKE` in `frontend/src/drills/drillGenerator.ts` 1-to-1 with `models/onnx/policy_config.json` (`CORE_CLASSES`).
**Exact verified mapping table:**

| Code | `policy_config.json` (`CORE_CLASSES`) | Current (Buggy) `drillGenerator.ts` | Fixed `drillGenerator.ts` (`en` / `id` / `ms` / `th`) |
|------|---------------------------------------|-------------------------------------|-------------------------------------------------------|
| `0` | `smash` | `Tight net shot` (WRONG) | `Explosive smash` / `Smash cepat` / `Smes padu` / `ตบหนัก` |
| `1` | `drop` | `Sharp drop zone` | `Sharp drop zone` / `Drop tajam` / `Drop tajam` / `ตบหยอดคม` |
| `2` | `clear` | `Deep rear clear` | `Deep rear clear` / `Lob dalam belakang` / `Clear dalam belakang` / `โยนลึกหลัง` |
| `3` | `drive` | `Explosive smash` (WRONG) | `Flat drive rally` / `Drive cepat datar` / `Drive laju` / `ดาดเร็ว` |
| `4` | `net shot` | `Flat drive rally` (WRONG) | `Tight net shot` / `Netting tipis` / `Jaring rapat` / `หยอดหน้าเน็ต` |
| `5` | `lob` | `High defensive lift` | `High defensive lift` / `Angkat bola tinggi` / `Angkat tinggi` / `งัดโด่งลึก` |
| `6` | `push/rush` | `Fast net push` | `Fast net push` / `Dorong net cepat` / `Tolak jaring laju` / `ดันหน้าเน็ต` |
| `7` | `defensive shot` | `Block to net` | `Block to net` / `Blok ke net` / `Sekat ke jaring` / `รับบล็อกเน็ต` |
| `8` | `short service` | `Low short serve` | `Low short serve` / `Servis pendek rendah` / `Servis pendek rendah` / `เสิร์ฟสั้นต่ำ` |
| `9` | `long service` | `Deep flick serve` | `Deep flick serve` / `Servis flick dalam` / `Servis flick jauh` / `เสิร์ฟฟลิกลึก` |

*Note:* `voiceCoach.ts` (`CALLOUT_DICTIONARY`) already matches `policy_config.json` `0..9` accurately `[VERIFIED: frontend/src/audio/voiceCoach.ts:37-86]`.

### Pattern 2: Atomic Radar & Timeline Coordinate Update (`FIX-02`)
**What:** Expose `applyRadarUpdate(update)` in `useTacticalBoard.ts` performing a single `setQuery((prev) => ...)` update so `player_x_m/y_m`, `incoming_landing_x_m/y_m`, `opponent_x_m/y_m`, `incoming_core_type_code`, and optional `ball_round` update atomically.
**Why:** In `useLivePerception.ts:518-525`, `emitClassifiedHit` previously passed projected shuttle landing (`landingX`, `landingY`) into `pX`/`pY`, overwriting `playerPos` with the shuttle landing. And `App.tsx:226-227` called `setPlayerPosition(update.playerX, update.playerY)` followed by `setShuttlePosition(update.playerX, update.playerY)`, clobbering distinct shuttle coordinates.
**Contract:**
- Extend `LiveRadarUpdate` with `shuttleX?: number; shuttleY?: number; ballRound?: number;`.
- In `useLivePerception.ts`: `emitClassifiedHit` takes `(token, playerX, playerY, shuttleX, shuttleY, opponentX, opponentY, hitHeight)` so `playerPos` stays at `playerPosRef.current` while `shuttleX`/`shuttleY` carries the homography-projected landing point.
- In `useLivePerception.ts` drill mode (`modeRef.current === 'drill' && nearPlayer`): gate `onRadarUpdateRef.current(...)` with both time (`nowMs - lastDrillEmitMs >= 150`) and displacement (`Math.hypot(dx, dy) >= 0.12`), allowing the very first pose after entering drill mode to emit immediately.

### Pattern 3: Trailing 600ms Debounce for `recordWeakness()` (`FIX-03`)
**What:** In `useTacticalBoard.ts`, replace the immediate `recordWeakness(...)` call inside the prediction `useEffect` with a `useRef`-managed `600 ms` trailing debounce timer.
**Critical edge cases:**
- If the user drags *out* of a weak zone before 600ms elapses, cancel the pending timer so transient drag-through positions are not logged.
- Clear the pending timer on unmount AND inside `resetProfile()` so a queued write never resurrects a reset profile.

### Pattern 4: Four-Row `100dvh` Flex Shell + Non-Shifting Overlay Expansion (`LAY-01`–`LAY-03`)
**What:** Replace all competing `position: fixed` HUD chrome (`TopCornerControls`, floating `Change Shot`/`Reset Rally` cluster, `CoachingPeekBar` collapsed state) with a 4-row `h-[100dvh] w-full overflow-hidden flex flex-col select-none` layout in `App.tsx`:
1. **Row 1 (`TopCornerControls`)**: `<header className="shrink-0 z-10 ...">` with safe-area top/left/right padding.
2. **Row 2 (Media Dock Slot)**: `<div data-testid="media-dock-slot" className="shrink-0 z-10 w-full empty:hidden" />` — zero height in Phase 14, drop-in anchor for Phase 17.
3. **Row 3 (Court Stage)**: `<div data-testid="court-stage" className="relative z-10 flex-1 min-h-0 w-full px-2 flex items-center justify-center">` — no `pb-16` hack!
4. **Row 4 (Action Strip + Collapsed `CoachingPeekBar`)**:
   - Action Strip (`data-testid="court-action-strip"`, `shrink-0 z-20`): Left `Change Shot · {activeStrokeLabel}` pill (`min-h-[48px] min-w-0 flex-1 truncate`), Right compact `Reset Rally` button (`min-h-[48px] min-w-[48px] shrink-0`, `aria-label="Reset Rally"`).
   - Collapsed `CoachingPeekBar` (`shrink-0 z-20`, normal flex flow, `pb-[env(safe-area-inset-bottom)]`) stays mounted at constant height even when expanded so Row 3 SVG dimensions never shift (`D-07`).
   - Expanded `CoachingPeekBar`: Renders a `fixed inset-0 z-30 bg-slate-950/60` tap-outside scrim (`data-testid="coaching-drawer-scrim"`) + `fixed inset-x-0 bottom-0 z-30` overlay sheet (`pb-[env(safe-area-inset-bottom)]`).
   - Pointer swipe listeners (`onPointerDown` / `onPointerUp`) are attached **exclusively** to `<div data-testid="coaching-drag-handle" className="touch-none ...">` — NEVER to `<section>` or `coaching-drawer-content`.

### Anti-Patterns to Avoid
- **Putting swipe listeners on the outer `<section>` of `CoachingPeekBar`**: Scrolling the Top-3 candidate list triggers `onPointerDown`/`onPointerUp` with `deltaY > 28` and accidentally collapses the sheet (`LAY-03`).
- **Unmounting the Row 4 collapsed `CoachingPeekBar` when switching to the `fixed` expanded sheet**: Causes Row 3 `CourtCanvas` to suddenly grow by `64px` and jump vertically (`D-07`). Keep the collapsed Row 4 bar in flow underneath the `z-30` overlay sheet.
- **Using `text-sm` (14px) on any `<select>`**: Triggers iOS Safari automatic viewport zoom on focus (`LAY-03`). Both `SettingsDrawer.tsx:309` AND `LiveCameraModal.tsx:235` must use `text-base` (16px).

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Safe-area viewport math | JS `window.innerHeight` resize listeners | Native CSS `h-[100dvh]` + `env(safe-area-inset-*)` + `viewport-fit=cover` | Zero layout thrash, native iOS/Android address bar and Dynamic Island tracking. |
| Stroke name list in Shot Sheet | Hardcoded array in `RadialStrokeWheel.tsx` | `STROKE_OPTIONS` from `src/config/policyConfig.ts` | Guarantees 100% alignment with ONNX model class indices `0..10`. |
| Modal bottom-sheet library | Adding `vaul` or `framer-motion` | Plain Tailwind `fixed inset-0 z-50 flex items-end justify-center` + `max-h-[85dvh] overflow-y-auto` | Preserves `<= 200 KB` gzipped budget and zero external dependencies. |

## Runtime State Inventory

> Phase 14 refactors `localStorage` weakness recording timing and removes a developer staging button and SVG trigger.

| Category | Items Found | Action Required |
|----------|-------------|------------------|
| Stored data | `localStorage` keys: `shuttlecoach_weakness_profile_v2` (WeaknessProfile), `shuttlecoach_telemetry_opt_in`, `shuttlecoach_homography_v2` | None — key names and JSON schemas are unchanged; only write frequency to `shuttlecoach_weakness_profile_v2` is debounced (`>= 600 ms`). |
| Live service config | None — app is offline-first PWA; `tier2Client.ts` exports remain intact | None. |
| OS-registered state | None — verified by codebase audit | None. |
| Secrets/env vars | None — no env vars renamed or removed | None. |
| Build artifacts | `frontend/dist/` (generated by `vite build` / `vite-plugin-pwa`) | Rebuild via `npm run build` at phase verification to confirm clean Service Worker precache and `<= 200 KB` gzipped main shell. |

## Common Pitfalls

### Pitfall 1: Missing Whitespace Around `+` / `-` in CSS `calc()` Inside Tailwind Arbitrary Values
**What goes wrong:** Writing `max-w-[calc(100vw-24px)]` or `top-[calc(env(safe-area-inset-top)+0.75rem)]` can emit invalid CSS `calc(100vw-24px)` if Tailwind does not insert spaces around the operator, causing browsers to drop the entire declaration.
**Why it happens:** CSS `calc()` specification strictly requires whitespace on both sides of `+` and `-` operators. In Tailwind JIT arbitrary values, spaces are encoded as underscores `_`.
**How to avoid:** Use underscores around `+`/`-` in Tailwind arbitrary classes (`max-w-[calc(100vw_-_24px)]`, `top-[calc(env(safe-area-inset-top)_+_0.75rem)]`) OR define helper utilities in `frontend/src/index.css` (e.g., `.top-safe-toast { top: calc(env(safe-area-inset-top) + 0.75rem); }`), and inspect the built CSS.
**Warning signs:** `AudioCueBanner` renders at `top: 0` or overflows past `360px` width in DevTools.

### Pitfall 2: Stale Bug Assertion in `DrillPlanModal.test.tsx`
**What goes wrong:** After fixing `FIX-01` in `drillGenerator.ts`, `DrillPlanModal.test.tsx:99` will fail because it asserts `expect(onStartDrillMode).toHaveBeenCalledWith(3, 'Explosive smash')` — which was asserting the *old buggy* mapping (`3` = `drive`, NOT `smash`).
**How to avoid:** Update `DrillPlanModal.test.tsx:99` to expect `(3, 'Flat drive rally')` and add an exhaustive `0..9` stroke-code alignment test in `drillGenerator.test.ts`.

### Pitfall 3: Missed Second `<select>` in `LiveCameraModal.tsx`
**What goes wrong:** Only updating `<select id="incoming-stroke-select">` in `SettingsDrawer.tsx` leaves `<select id="drill-feed-stroke-select">` in `LiveCameraModal.tsx:235` at `text-sm` (14px), which still triggers iOS Safari auto-zoom in Drill Mode.
**How to avoid:** Update both `<select>` elements to `text-base` (`16px`) and add a test/grep check asserting zero `<select>` elements use `text-xs` or `text-sm`.

### Pitfall 4: `RadialStrokeWheel.test.tsx` Checks `min-w-[48px]` on Every Stroke Tile
**What goes wrong:** Replacing the radial buttons with `w-full` grid tiles without keeping `min-w-[48px]` in `className` breaks `RadialStrokeWheel.test.tsx:38` (`expect(btn.className).toContain('min-w-[48px]')`).
**How to avoid:** Keep both `min-w-[48px] min-h-[48px]` on all 10 grid tiles and the full-width `Serve Start` button.

### Pitfall 5: `CourtCalibrationModal.tsx` `z-[60]` and Non-Wrapping Footer Row
**What goes wrong:** `CourtCalibrationModal.tsx:160` currently uses `z-[60]` (inconsistent with `z-50` modal tier) and line 351 `<div className="flex items-center gap-2">` puts 3 wide buttons (`Undo Last`, `Clear Taps`, `Reset Calibration`) on a non-wrapping flex row that overflows `360px`.
**How to avoid:** Standardize backdrop to `z-50`, change inner button group to `flex flex-wrap items-center gap-2 w-full sm:w-auto`, and make `Save Calibration` `w-full sm:w-auto min-h-[48px]`.

### Pitfall 6: `CoachingPeekBar` Empty State (`recommendation === null`) Also Uses `fixed bottom-0`
**What goes wrong:** `CoachingPeekBar.tsx:40-56` has an early-return branch for `!recommendation` that ALSO has `fixed bottom-0 inset-x-0 z-30`. Updating only the main return leaves the loading/empty state floating with `fixed`.
**How to avoid:** Update both return branches of `CoachingPeekBar.tsx` to use normal Row 4 flex flow (`shrink-0 z-20 pb-[env(safe-area-inset-bottom)]`).

## Code Examples

### 1. Atomic Coordinate Sync in `useTacticalBoard.ts` (`FIX-02`)
```ts
// frontend/src/hooks/useTacticalBoard.ts
export interface AtomicBoardUpdate {
  playerX: number;
  playerY: number;
  shuttleX?: number;
  shuttleY?: number;
  opponentX?: number;
  opponentY?: number;
  incomingStrokeCode?: number;
  ballRound?: number;
}

const applyRadarUpdate = useCallback(
  (update: AtomicBoardUpdate) => {
    const clampedPlayer = clampToHalfCourt(update.playerX, update.playerY, 'near');
    const clampedShuttle =
      update.shuttleX !== undefined && update.shuttleY !== undefined
        ? clampToHalfCourt(update.shuttleX, update.shuttleY, 'near')
        : null;
    const clampedOpponent =
      update.opponentX !== undefined && update.opponentY !== undefined
        ? clampToHalfCourt(update.opponentX, update.opponentY, 'far')
        : null;

    setQuery((prev) => {
      const nextShuttleX = clampedShuttle
        ? clampedShuttle.xM
        : independentShuttle
          ? prev.incoming_landing_x_m
          : clampedPlayer.xM;
      const nextShuttleY = clampedShuttle
        ? clampedShuttle.yM
        : independentShuttle
          ? prev.incoming_landing_y_m
          : clampedPlayer.yM;

      const nextRound =
        update.ballRound !== undefined
          ? clampRound(update.ballRound)
          : update.incomingStrokeCode === 10
            ? 1
            : update.incomingStrokeCode !== undefined && prev.ball_round === 1
              ? DEFAULT_BALL_ROUND
              : prev.ball_round;

      const nextStroke =
        update.incomingStrokeCode !== undefined &&
        Number.isFinite(update.incomingStrokeCode)
          ? Math.min(Math.max(Math.round(update.incomingStrokeCode), 0), 10)
          : prev.incoming_core_type_code;

      return {
        ...prev,
        player_x_m: clampedPlayer.xM,
        player_y_m: clampedPlayer.yM,
        incoming_landing_x_m: nextShuttleX,
        incoming_landing_y_m: nextShuttleY,
        incoming_landing_zone: discretizeZone(nextShuttleX, nextShuttleY),
        ...(clampedOpponent
          ? {
              opponent_x_m: clampedOpponent.xM,
              opponent_y_m: clampedOpponent.yM,
            }
          : {}),
        incoming_core_type_code: nextStroke,
        ball_round: nextRound,
      };
    });
  },
  [independentShuttle]
);
```

### 2. Debounced `recordWeakness()` in `useTacticalBoard.ts` (`FIX-03`)
```ts
const WEAKNESS_DEBOUNCE_MS = 600;
const weaknessTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

const clearPendingWeakness = useCallback(() => {
  if (weaknessTimerRef.current !== null) {
    clearTimeout(weaknessTimerRef.current);
    weaknessTimerRef.current = null;
  }
}, []);

// Inside prediction effect .then((rec) => ...):
clearPendingWeakness();
if (
  rec?.primary &&
  (rec.primary.win_prob < 0.45 || rec.primary.is_defensive_recovery)
) {
  const strokeCode = query.incoming_core_type_code;
  const landingZone = query.incoming_landing_zone;
  const reason = rec.primary.is_defensive_recovery
    ? 'defensive_recovery'
    : 'low_win_prob';
  weaknessTimerRef.current = setTimeout(() => {
    weaknessTimerRef.current = null;
    setWeaknessProfile(recordWeakness(strokeCode, landingZone, reason));
  }, WEAKNESS_DEBOUNCE_MS);
}

// Cleanup on unmount and inside resetProfile():
useEffect(() => clearPendingWeakness, [clearPendingWeakness]);
```

### 3. Drill-Mode Pose Throttle in `useLivePerception.ts` (`FIX-02`)
```ts
const DRILL_EMIT_MIN_INTERVAL_MS = 150;
const DRILL_EMIT_MIN_DISTANCE_M = 0.12;

// Inside RAF tick when modeRef.current === 'drill' && nearPlayer:
const lastPos = lastDrillEmitPosRef.current;
const elapsed = nowMs - lastDrillEmitMsRef.current;
const dist = lastPos
  ? Math.hypot(nearPlayer.xM - lastPos.xM, nearPlayer.yM - lastPos.yM)
  : Number.POSITIVE_INFINITY;

if (
  lastPos === null ||
  (elapsed >= DRILL_EMIT_MIN_INTERVAL_MS && dist >= DRILL_EMIT_MIN_DISTANCE_M)
) {
  lastDrillEmitMsRef.current = nowMs;
  lastDrillEmitPosRef.current = { xM: nearPlayer.xM, yM: nearPlayer.yM };
  onRadarUpdateRef.current({
    playerX: nearPlayer.xM,
    playerY: nearPlayer.yM,
    incomingStrokeCode: drillFeedStrokeRef.current,
  });
}
```

### 4. Drag-Handle-Only Swipe Isolation in `CoachingPeekBar.tsx` (`D-06`, `D-07`, `LAY-03`)
```tsx
// Shared handle pointer handlers — ONLY bound to data-testid="coaching-drag-handle"
const handleDragPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
  dragStartY.current = e.clientY;
};
const handleDragPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
  if (dragStartY.current === null) return;
  const deltaY = e.clientY - dragStartY.current;
  dragStartY.current = null;
  if (deltaY < -28 && !isExpanded) {
    onToggleExpand();
  } else if (deltaY > 28 && isExpanded) {
    onToggleExpand();
  }
};
```

## Assumptions Log

| # | Claim | Section | Risk if Wrong |
|---|-------|---------|---------------|
| — | None | — | All claims in this research were verified directly against the codebase (`frontend/src/*`, `models/onnx/policy_config.json`, `frontend/package.json`) and live `vitest`/`tsc` execution. |

## Environment Availability

Step 2.6: SKIPPED (code/config-only frontend changes; Node.js, npm, Vitest, TypeScript, and Vite are already installed and verified via `npm test && npm run typecheck`).

## Validation Architecture

> `workflow.nyquist_validation` is `true` in `.planning/config.json`.

### Test Framework
| Property | Value |
|----------|-------|
| Framework | Vitest `3.2.4` + `@testing-library/react` `16.3.0` + `jsdom` `25.0.1` |
| Config file | `frontend/vite.config.ts` (`test` block: `environment: 'jsdom'`, `setupFiles: './src/test/setup.ts'`, `globals: true`) |
| Quick run command | `cd frontend && npx vitest run src/drills/drillGenerator.test.ts src/hooks/useTacticalBoard.test.ts src/hooks/useLivePerception.test.ts` |
| Full suite command | `cd frontend && npm test && npm run typecheck && npm run build` |

### Phase Requirements → Test Map
| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| `FIX-01` | Every stroke ID `0..9` in `drillGenerator.ts` aligns with `policy_config.json` (`0=smash`, `3=drive`, `4=net shot`, etc.) across `en/id/ms/th` | unit | `cd frontend && npx vitest run src/drills/drillGenerator.test.ts src/components/DrillPlanModal.test.tsx` | ✅ (needs alignment assertions + line 99 fix) |
| `FIX-02` | Atomic `applyRadarUpdate` preserves distinct player & shuttle coordinates; `useLivePerception` passes distinct `shuttleX/Y` and throttles drill pose emissions (`>= 150 ms` & `0.12 m`) | unit | `cd frontend && npx vitest run src/hooks/useTacticalBoard.test.ts src/hooks/useLivePerception.test.ts` | ❌ Wave 0 (`useTacticalBoard.test.ts`) / ✅ (`useLivePerception.test.ts` needs throttle test) |
| `FIX-03` | Rapid 60Hz `setPlayerPosition` updates debounce `recordWeakness()` `localStorage.setItem` by `>= 600 ms` (0 writes during drag, 1 write after settle; cancelled on reset) | unit | `cd frontend && npx vitest run src/hooks/useTacticalBoard.test.ts` | ❌ Wave 0 |
| `FIX-04` | Zero duplicate `"Change Shot"` (`court-stroke-trigger` absent), zero `"AUDIO-01"` in `DrillPlanModal`, zero `"Test v2 Staging Handshake"` in `SettingsDrawer` | component | `cd frontend && npx vitest run src/App.test.tsx src/components/CourtCanvas.test.tsx src/components/DrillPlanModal.test.tsx src/components/SettingsDrawer.test.tsx` | ❌ Wave 0 (`App.test.tsx`) / ✅ others |
| `LAY-01` | 4-row `h-[100dvh]` flex-column shell (`TopCornerControls`, `media-dock-slot`, `court-stage`, `court-action-strip` + `coaching-peek-bar`) with safe-area classes and zero competing `fixed` HUD overlays | component | `cd frontend && npx vitest run src/App.test.tsx src/components/TopCornerControls.test.tsx src/components/CoachingPeekBar.test.tsx` | ❌ Wave 0 (`App.test.tsx`) / ✅ others |
| `LAY-02` | 2-column grid + full-width Serve Start in `RadialStrokeWheel`, wrapping footer in `CourtCalibrationModal`, `grid-cols-1 sm:grid-cols-2` steppers in `SettingsDrawer`, bounded wrapping `AudioCueBanner` | component | `cd frontend && npx vitest run src/components/RadialStrokeWheel.test.tsx src/components/CourtCalibrationModal.test.tsx src/components/SettingsDrawer.test.tsx src/components/AudioCueBanner.test.tsx` | ✅ (needs layout class assertions) |
| `LAY-03` | `text-base` (16px) on all `<select>` elements (`SettingsDrawer`, `LiveCameraModal`), `user-scalable=no` absent from `index.html`, swipe isolated to `coaching-drag-handle`, `AudioCueBanner` at `z-[70]` above `z-50` modals | unit + component | `cd frontend && npx vitest run src/components/CoachingPeekBar.test.tsx src/components/SettingsDrawer.test.tsx src/components/LiveCameraModal.test.tsx src/components/AudioCueBanner.test.tsx` | ✅ (needs gesture-isolation & font-size assertions) |

### Sampling Rate
- **Per task commit:** `cd frontend && npx vitest run <affected-test-files>` + `npm run typecheck`
- **Per wave merge:** `cd frontend && npm test && npm run typecheck`
- **Phase gate:** Full suite (`npm test && npm run typecheck && npm run build`) green before `/gsd-verify-work`

### Wave 0 Gaps
- [ ] `frontend/src/hooks/useTacticalBoard.test.ts` — covers `FIX-02` (atomic `applyRadarUpdate`) and `FIX-03` (`>= 600 ms` debounced `recordWeakness()` under 60Hz updates + timer cleanup on reset/unmount)
- [ ] `frontend/src/App.test.tsx` — covers `FIX-04` (single `"Change Shot"`, zero `court-stroke-trigger`, zero `"Test v2 Staging Handshake"`, zero `"AUDIO-01"`) and `LAY-01` (4-row `h-[100dvh]` shell structure, Row 2 `media-dock-slot`, Row 3 `court-stage`, Row 4 `court-action-strip` + `coaching-peek-bar`)

## Security Domain

### Applicable ASVS Categories
| ASVS Category | Applies | Standard Control |
|---------------|---------|-----------------|
| V2 Authentication | no | Offline-first PWA with no user accounts or login |
| V3 Session Management | no | No server sessions |
| V4 Access Control | no | Local-only client state |
| V5 Input Validation | yes | Existing `clampToHalfCourt`, `clampScore` (0..30), `clampRound` (>=1), `sanitizeProfile` (`weaknessProfiler.ts`), closed-set stroke codes (`0..10`) |
| V6 Cryptography | no | No cryptographic operations in Phase 14 |

### Known Threat Patterns for React/PWA Client Stack
| Pattern | STRIDE | Standard Mitigation |
|---------|--------|---------------------|
| `localStorage` quota exhaustion / DoS via 60Hz drag writes | Denial of Service | `FIX-03` 600ms trailing debounce + existing `try/catch` and `MAX_STORAGE_BYTES = 65_536` guard in `weaknessProfiler.ts` |
| Prototype pollution via persisted weakness JSON | Tampering | Existing `FORBIDDEN_KEYS` & `CELL_KEY_PATTERN` allowlist in `weaknessProfiler.ts:6-7,61-62` (preserved untouched) |
| XSS via dynamic coaching strings | Tampering | React JSX auto-escaping + static closed-set dictionaries (`policy_config.json`, `drillGenerator.ts`, `voiceCoach.ts`) |

## Sources

### Primary (HIGH confidence)
- Codebase direct inspection: `models/onnx/policy_config.json`, `frontend/package.json`, `frontend/index.html`, `frontend/src/index.css`, `frontend/src/App.tsx`, `frontend/src/hooks/useTacticalBoard.ts`, `frontend/src/hooks/useLivePerception.ts`, `frontend/src/drills/drillGenerator.ts`, `frontend/src/drills/weaknessProfiler.ts`, `frontend/src/audio/voiceCoach.ts`, `frontend/src/components/{TopCornerControls,CoachingPeekBar,RadialStrokeWheel,CourtCanvas,SettingsDrawer,CourtCalibrationModal,AudioCueBanner,DrillPlanModal,LiveCameraModal}.tsx`
- Planning & UI contracts: `14-CONTEXT.md`, `14-UI-SPEC.md`, `REQUIREMENTS.md`, `STATE.md`
- Baseline verification run: `npm test` (24 files / 105 tests passing) and `npm run typecheck` (0 errors)

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH — zero new packages, all versions verified from `frontend/package.json`
- Architecture: HIGH — every affected line and bug verified directly in source files
- Pitfalls: HIGH — all 6 pitfalls confirmed by direct code/test grep

**Research date:** 2026-11-20
**Valid until:** 2026-12-20 (stable React 19 / Tailwind 3.4 / Vitest 3.2 frontend codebase)
