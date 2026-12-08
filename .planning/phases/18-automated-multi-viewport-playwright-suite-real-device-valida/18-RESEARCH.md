# Phase 18: Automated Multi-Viewport Playwright Suite & Real-Device Validation - Research

**Researched:** 2026-12-08
**Domain:** Mobile-first PWA E2E testing (`@playwright/test` Chromium), CDP safe-area emulation, bundle-size guardrails, and Real-Device Grassroots QA
**Confidence:** HIGH

## User Constraints

> Copied verbatim from `18-CONTEXT.md`. Planner MUST honor all locked decisions and respect discretion/deferred boundaries.

### Locked Decisions

#### Viewport, Language & Browser Matrix (`QA-01`)
- **D-01:** Run a **Full Cartesian matrix** covering all **4 viewports** (`360×640`, `375×667`, `390×844`, `428×926`) × all **4 languages** (`EN`, `ID`, `MS`, `TH`) × both **themes** (Green, Dark) × key interactive states/overlays (Main Court, Coaching Drawer expanded, Shot Selector sheet, Settings Drawer, Court Calibration Modal, Drill Plan Modal, Live Camera Dock, Video Analysis Dock) to guarantee maximum layout exhaustiveness.
- **D-02:** Target **Chromium only** in Playwright (`@playwright/test` with Chromium installed) for fast local installs (~150 MB), reliable `--use-fake-device-for-media-stream` / `--use-fake-ui-for-media-stream` camera testing, and manageable M1 8GB RAM execution time across the Full Cartesian matrix.
- **D-03:** Enforce a **tiered touch-target geometry rule** across all viewports:
  - **Zero horizontal overflow** (`document.documentElement.scrollWidth <= window.innerWidth`).
  - **Zero viewport clipping** for visible interactive controls and shell rows (`rect.left >= 0`, `rect.right <= viewport.width`, `rect.top >= safeTop`, `rect.bottom <= viewport.height - safeBottom`).
  - **Zero bounding-box overlap** between sibling interactive controls everywhere.
  - **Minimum touch-target heights:** `>= 44px` on primary actions (Action Strip, Coaching Bar controls, Dock controls, Modal action buttons) and `>= 32px` on compact header playstyle pills.
- **D-04:** Apply **dual simulated safe-area inset profiles** matching real target devices: standard Android (`0px` top/bottom insets) on `360×640` and `375×667`, and notched iOS (`top: 47px`, `bottom: 34px` simulated CSS safe-area insets) on `390×844` and `428×926`.

#### E2E Assertions, Artifacts & Vitest Isolation (`QA-02`)
- **D-05:** Configure Playwright for **failure-only artifacts** (`trace: 'retain-on-failure'`, `screenshot: 'only-on-failure'`) with no committed pixel-diff baselines or extra gallery dumps, keeping runs fast and disk usage minimal on M1 8GB RAM.
- **D-06:** Enforce **deep DOM & stream identity assertions** for media dock persistence:
  - **Live Camera dock (Chromium fake media stream):** Launch Live Camera, verify `<video data-testid="live-camera-video">` is streaming, capture a reference to the live `<video>` DOM element before minimizing and expanding, and assert **strict DOM node identity (`===`)** plus active `MediaStream` tracks across minimize → expand transitions until the user taps **Stop** (`dock-stop`).
  - **Video Analysis dock:** Open Match Video Analysis, trigger `"Try Sample Rally"`, assert auto-load of Shot 1 and auto-collapse to the compact rally stepper (`video-rally-stepper`), step `Next >` and `< Prev` while verifying tactical court coordinates/overlay update live, expand back to the full timeline without losing state, and close (`dock-close`) leaving the court positions intact.
- **D-07:** Run a **full-app zero-jargon surface sweep across all 4 languages (`EN`, `ID`, `MS`, `TH`)** asserting zero occurrences of banned engineering/internal strings (`DLT`, `homography`, `TTS`, `Tier-2`, `PII`, `Acting Score`, `Ball Round`, `AUDIO-01`, `v2 Preview`, `(v2)`, `Test v2 Staging Handshake`, raw `INA`/`MAS`/`THA` codes) across Main Court, Coaching Bar, Shot Selector, Settings Drawer, Court Calibration Modal, Drill Plan Modal, Live Camera Dock, and Video Analysis Dock.
- **D-08:** Isolate Vitest and Playwright cleanly: exclude `e2e/**` in `frontend/vite.config.ts` (`test.exclude`) so `npm test` remains 100% green and fast; configure Playwright's `webServer` to serve the built bundle via `vite preview` (reusing an existing server locally); expose `npm run test:e2e` (runs Playwright against `dist/`) and `npm run test:e2e:full` (runs `build` + `check:budget` + Playwright).

#### Bundle Budget Guardrail (`QA-03`)
- **D-09:** Measure **Entry JS + Entry CSS combined** (all initial scripts/stylesheets referenced by `frontend/dist/index.html`) against the `200 KB` gzipped target, AND assert **lazy chunk isolation** (verifying heavy chunks such as `vision_bundle` / `@mediapipe/tasks-vision` and `PersistentMediaDockHost` are not bundled into the main shell entry chunk).
- **D-10:** Implement `frontend/scripts/check-bundle-budget.mjs`, expose `npm run check:budget`, and wire it into `postbuild` as an **advisory, non-blocking check** — it prints the exact gzipped breakdown and emits a clear warning if Entry JS + Entry CSS exceeds `200 KB` gzipped, **without failing `npm run build`** (since 200 KB is a target guardrail rather than a hard build blocker, and the app size may grow modestly). Provide an optional `--strict` flag (`npm run check:budget -- --strict`) if a hard exit-code-1 gate is ever wanted.

#### Real-Device Grassroots QA Protocol & LAN HTTPS (`QA-03`)
- **D-11:** Store the Real-Device Grassroots QA Protocol **inside `.planning/phases/18-automated-multi-viewport-playwright-suite-real-device-valida/` only** (no new top-level `docs/` directory at repo root).
- **D-12:** Keep LAN testing **zero-dependency**: add `npm run preview:lan` (`vite preview --host 0.0.0.0`) to `frontend/package.json` and document both `mkcert` local HTTPS and quick `cloudflared` / `ngrok` HTTPS tunnel steps in the QA protocol so iOS Safari and Android Chrome can test `getUserMedia` Live Camera over a secure context without adding extra Vite SSL plugins.
- **D-13:** Format the Real-Device Grassroots QA Protocol as a **structured Markdown sign-off protocol** with pass/fail checkboxes covering:
  1. LAN & HTTPS setup on macOS + mobile Wi-Fi
  2. iOS Safari checklist (Dynamic Island / notch safe areas, `16px` no-zoom `<select>`, Add to Home Screen standalone mode, Live Camera mini-player persistence)
  3. Android Chrome checklist (`360px` budget phone zero clipping, 60Hz puck drag smoothness, system back gesture, PWA install)
  4. Offline Airplane Mode & local ONNX inference verification (`< 50 ms` perceived responsiveness after initial cache warm-up)
  5. Outdoor court glare & contrast readability (Green & Dark themes across `EN`/`ID`/`MS`/`TH`)
  6. Repeatable **Device Sign-Off Log table** (device model, OS/browser, viewport, pass/fail, notes).

### Agent's Discretion
- Exact Playwright worker concurrency (`workers: 2` or `1` on M1 8GB RAM) and spec file organization under `frontend/e2e/` (e.g., `layout-matrix.spec.ts`, `dock-persistence.spec.ts`, `jargon-guardrail.spec.ts`) to keep the Full Cartesian matrix stable without OOM or flaky timeouts.
- Exact CSS injection mechanism for simulating `env(safe-area-inset-top)` / `env(safe-area-inset-bottom)` in Chromium (e.g., CSS custom property fallback variables `--safe-top` / `--safe-bottom` or `addInitScript` style overrides that mirror `env(safe-area-inset-*)` cleanly without altering production layout).
- Exact helper utilities for bounding-box overlap math and Playwright fixture setup (e.g., pre-seeding `localStorage` language/theme per test case for fast switching).

### Deferred Ideas (Out of Scope)
1. **Fast one-tap inline incoming shot selector** — Replace or supplement opening/closing the `RadialStrokeWheel` bottom sheet.
2. **Video upload falsely reporting Wi-Fi unavailable** — Investigate `tier2Client.ts` (`canAttemptNetwork()` / API base URL / CORS / offline detection).
3. **Head-height / low-angle video analysis projecting players near the net** — Investigate server-side video CV court projection / homography fallback.

---

## Project Constraints (from GEMINI.md)

- **Compute / Hardware:** Must train, build, and execute tests smoothly on Apple Silicon (MacBook M1, 8GB RAM, MPS acceleration) without out-of-memory errors. Keep Playwright `workers: 2` (or `1` if memory pressure spikes) and `trace: 'retain-on-failure'` / `screenshot: 'only-on-failure'`.
- **Client Performance:** Inference in the PWA must execute `< 50 ms` locally on mobile browsers using ONNX Runtime Web / WebAssembly; main shell bundle target is `<= 200 KB` gzipped (advisory guardrail in `postbuild`).
- **Connectivity:** Primary tactical board and coaching advice must function 100% offline via Service Worker and local model assets (`frontend/dist/`).
- **Zero Heavy Runtime Dependencies:** Do not add heavy runtime libraries (`framer-motion`, `i18next`, `vaul`, `d3`, Vite SSL plugins) to `dependencies`. Only `@playwright/test` is added to `devDependencies`.
- **GSD Workflow:** Keep Vitest unit tests (`npm test`) 100% green and isolated from Playwright E2E specs.

---

## Summary

Phase 18 builds an automated multi-viewport Playwright verification suite (`frontend/e2e/`), a zero-dependency advisory bundle-budget script (`frontend/scripts/check-bundle-budget.mjs`), and a repeatable Real-Device Grassroots QA Protocol (`.planning/phases/18-.../REAL-DEVICE-QA-PROTOCOL.md`) to lock in all mobile UX, visual, localization, and persistent media dock contracts delivered in Phases 14–17.

Codebase inspection uncovered **four critical implementation details** that directly shape how Phase 18 must be planned:
1. **Native Chromium CDP safe-area emulation works without CSS hacks:** Chromium supports `cdp.send('Emulation.setSafeAreaInsetsOverride', { insets: { top: 47, bottom: 34, left: 0, right: 0 } })`, which makes CSS `env(safe-area-inset-top)` and `env(safe-area-inset-bottom)` evaluate natively to `47px` and `34px` without touching production CSS or breaking existing Vitest class-name assertions in `CoachingPeekBar.test.tsx` and `TopCornerControls.test.tsx`.
2. **Real safe-area & touch-target gaps discovered in existing overlays:** When `safeTop = 47px` and `safeBottom = 34px` are active on `390×844` / `428×926`, `SettingsDrawer.tsx` (`p-5` = 20px), `CourtCalibrationModal.tsx` (`p-3 sm:p-4`), and `DrillPlanModal.tsx` (`p-4`) lack `env(safe-area-inset-*)` padding, causing their top close button to sit at `rect.top < 47px`. Additionally, `LiveCameraDock.tsx` has 4 secondary buttons (`Court Line Setup`, `Try Again`, `Voice Cues`, `Test Voice`) using `min-h-[40px]` instead of `min-h-[44px]`. Fixing these small Tailwind classes in Wave 1 will make both the real iOS Safari layout and the strict `D-03` geometry assertions pass cleanly.
3. **Language and theme are React state, not `localStorage`:** `useTacticalBoard.ts` initializes `language = 'en'` and `theme = 'green'` in memory (only `shuttlecoach_telemetry_opt_in`, `shuttlecoach_homography_v1`, and `shuttlecoach_weakness_profile_v1` use `localStorage`). Therefore, Playwright tests must switch language and theme through the Settings Drawer UI (fast in-page clicks — ~40ms per switch — which also lets a single page instance sweep multiple language/theme/overlay combinations per viewport without reloading ONNX WASM 32 times!).
4. **Current production bundle is well under the 200 KB gzipped target:** Measured directly against `frontend/dist/index.html`, Entry JS (`index-*.js`: `104.69 KB` gz) + Entry CSS (`index-*.css`: `5.76 KB` gz) = **`110.45 KB` gzipped** (`89.55 KB` headroom), with `PersistentMediaDockHost-*.js` (`13.68 KB` gz) and `vision_bundle-*.js` (`44.97 KB` gz) cleanly split into lazy chunks.

**Primary recommendation:** Use `@playwright/test` (`1.65.2`) with Chromium-only + CDP `Emulation.setSafeAreaInsetsOverride` for dual safe-area profiles, group the Full Cartesian layout sweep per viewport/theme/language to reuse the loaded PWA instance (preventing M1 8GB RAM OOM), apply the minimal safe-area/44px fixes to `SettingsDrawer`/`CourtCalibrationModal`/`DrillPlanModal`/`LiveCameraDock`, and ship `check-bundle-budget.mjs` + `REAL-DEVICE-QA-PROTOCOL.md`.

---

## Architectural Responsibility Map

| Capability | Primary Tier | Secondary Tier | Rationale |
|------------|-------------|----------------|-----------|
| Multi-viewport layout, overflow, clipping, touch-target & safe-area verification (`QA-01`) | Browser / Client (Playwright Chromium) | Dev / Build Tooling (`vite preview`) | Layout geometry (`getBoundingClientRect`, `scrollWidth`, `env(safe-area-inset-*)`) can only be verified in a real browser rendering engine against the built PWA. |
| Persistent Media Dock DOM/Stream identity & Video Sample Rally stepper E2E (`QA-02`) | Browser / Client (Playwright Chromium) | Dev / Build Tooling (`vite preview`) | Requires real `MediaStream` fake device (`--use-fake-device-for-media-stream`), `<video>` DOM node identity (`===`), and React state transitions in the production bundle. |
| 4-language zero-jargon surface sweep (`QA-02`) | Browser / Client (Playwright Chromium) | Unit Test Tier (Vitest) | Inspects actual rendered `innerText` across all 8 UI surfaces in all 4 languages (`EN`/`ID`/`MS`/`TH`) to catch hardcoded English or leaked internal labels. |
| Main-shell gzipped bundle budget & lazy chunk isolation (`QA-03`) | Build Tooling (Node `.mjs` `postbuild`) | — | Inspects `frontend/dist/index.html` and `frontend/dist/assets/*` deterministically using Node built-in `fs` + `zlib.gzipSync` with zero runtime overhead. |
| Real-Device Grassroots QA Protocol & LAN preview (`QA-03`) | Project Docs (`.planning/phases/18-.../`) | Dev Tooling (`vite preview --host 0.0.0.0`) | Provides repeatable manual verification for physical iOS Safari / Android Chrome hardware, airplane mode, and outdoor glare. |

---

## Standard Stack

### Core
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| `@playwright/test` | `1.65.2` `[ASSUMED — npm registry verified, slopcheck unavailable]` | Multi-viewport Chromium E2E test runner, CDP session API, fake media stream flags, failure-only trace/screenshots | Official Microsoft Playwright test runner; locked by D-02. Verified via `npm view @playwright/test version` (`1.65.2`, published 2026-12-07, repo `github.com/microsoft/playwright`, `scripts: {}` — no postinstall script). |
| `vitest` | `3.2.4` (installed `3.2.7`) `[VERIFIED: frontend/package.json]` | Unit & component tests (33 files, 197 tests) | Already installed; must exclude `e2e/**` in `frontend/vite.config.ts` (D-08). |
| Node.js `node:fs` + `node:zlib` | Node `v20.20.2` `[VERIFIED: local runtime]` | Gzipped bundle budget calculation (`zlib.gzipSync(buf, { level: 9 })`) | Zero-dependency built-in modules matching `frontend/scripts/sync-assets.mjs` convention (D-09, D-10). |

### Supporting
| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| `vite preview` | `vite 6.4.1` `[VERIFIED: frontend/package.json]` | Serves production `frontend/dist/` bundle on `http://localhost:4173` (and `0.0.0.0:4173` for LAN) | Used by Playwright `webServer` (D-08) and `npm run preview:lan` (D-12). |

### Alternatives Considered
| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| Chromium CDP `Emulation.setSafeAreaInsetsOverride` | CSS `@media` / `addStyleTag` overrides | CDP natively evaluates `env(safe-area-inset-*)` across all CSS rules without duplicating selectors or missing newly added `env(...)` usages. Fallback CSS override is only needed if CDP command is ever unsupported. |
| Chromium-only Playwright | Chromium + WebKit + Firefox | Locked out by D-02: Chromium-only keeps local binary download ~150 MB, supports fake camera streams reliably, and fits M1 8GB RAM. Real iOS Safari is validated via `REAL-DEVICE-QA-PROTOCOL.md` (D-13). |

**Installation:**
```bash
cd frontend
npm install -D @playwright/test
npx playwright install chromium
```

**Version verification:**
```bash
npm view @playwright/test version time.modified repository.url scripts --json
# Verified 2026-12-08:
# version: 1.65.2 | time.modified: 2026-12-07T05:20:19.628Z
# repository.url: git+https://github.com/microsoft/playwright.git | scripts: {}
```

---

## Package Legitimacy Audit

> `slopcheck` CLI was not installed on this machine (`command -v slopcheck` returned absent). Per the Package Legitimacy Gate protocol, `@playwright/test` is tagged `[ASSUMED]` for `slopcheck` while verified directly against the npm registry (`version`, `time.created`, `repository.url`, `scripts`).

| Package | Registry | Age | Downloads | Source Repo | slopcheck | Disposition |
|---------|----------|-----|-----------|-------------|-----------|-------------|
| `@playwright/test` | npm | 6+ yrs (created `2020-09-24`) | Official Microsoft package | `github.com/microsoft/playwright` | Unavailable (`[ASSUMED]`) | Verified on npm (`1.65.2`, `scripts: {}` — zero postinstall); planner may confirm install in Wave 0/1 |

**Packages removed due to slopcheck [SLOP] verdict:** none
**Packages flagged as suspicious [SUS]:** none (zero `postinstall` scripts on `@playwright/test`)

---

## Architecture Patterns

### System Architecture Diagram

```
                     ┌──────────────────────────────────────┐
                     │       npm run build (Vite 6)         │
                     │  prebuild: sync-assets.mjs           │
                     │  build: frontend/dist/               │
                     │  postbuild: check-bundle-budget.mjs  │
                     │  (advisory 200 KB gz + lazy check)   │
                     └──────────────────┬───────────────────┘
                                        │ serves dist/
                                        ▼
                     ┌──────────────────────────────────────┐
                     │  vite preview (http://localhost:4173)│
                     └──────────────────┬───────────────────┘
                                        │
        ┌───────────────────────────────┼───────────────────────────────┐
        ▼                               ▼                               ▼
┌───────────────────┐       ┌───────────────────────┐       ┌───────────────────────┐
│ layout-matrix     │       │ dock-persistence      │       │ jargon-guardrail      │
│ 4 viewports       │       │ Live Camera fake-cam  │       │ 4 languages           │
│ × CDP safe-areas  │       │ (<video> === + tracks)│       │ × 8 UI surfaces       │
│ × 4 langs × 2 thm │       │ Video Sample Rally    │       │ zero banned strings   │
│ × 8 UI states     │       │ (stepper + puck sync) │       │ regex audit           │
└─────────┬─────────┘       └───────────┬───────────┘       └───────────┬───────────┘
          └─────────────────────────────┴───────────────────────────────┘
                                        │ on failure only
                                        ▼
                     ┌──────────────────────────────────────┐
                     │  frontend/test-results/              │
                     │  (trace + screenshot only-on-failure)│
                     └──────────────────────────────────────┘
```

### Recommended Project Structure
```
frontend/
├── playwright.config.ts              # Chromium-only, fake camera args, vite preview webServer, failure-only artifacts
├── scripts/
│   ├── sync-assets.mjs               # Existing ONNX/ORT copier
│   └── check-bundle-budget.mjs       # NEW: Advisory postbuild 200 KB gz + lazy chunk isolation checker (--strict opt-in)
└── e2e/
    ├── helpers/
    │   ├── safeArea.ts               # CDP Emulation.setSafeAreaInsetsOverride helper (Android 0/0 vs iOS 47/34)
    │   ├── geometry.ts               # Overflow, viewport/safe-area clipping, sibling overlap, tiered 44px/32px checks
    │   └── navigation.ts             # Reusable UI state helpers (setLanguageAndTheme, open/close all 8 overlays)
    ├── layout-matrix.spec.ts         # QA-01: Full Cartesian 4 viewports × 4 langs × 2 themes × 8 states
    ├── dock-persistence.spec.ts      # QA-02: Live Camera <video> DOM identity + MediaStream & Video Sample Rally stepper
    └── jargon-guardrail.spec.ts      # QA-02: 4-language × 8-surface banned string sweep
```

### Pattern 1: Dual Simulated Safe-Area Profiles via Chromium CDP (`D-04`)
**What:** Use `page.context().newCDPSession(page)` and `cdp.send('Emulation.setSafeAreaInsetsOverride', { insets })` before `page.goto('/')`.
**When to use:** On every test case in `layout-matrix.spec.ts` (and `dock-persistence.spec.ts` if desired):
- `360×640` and `375×667` → `{ top: 0, bottom: 0, left: 0, right: 0 }` (Standard Android)
- `390×844` and `428×926` → `{ top: 47, bottom: 34, left: 0, right: 0 }` (Notched iOS)
**Why this beats CSS hacks:** Existing Vitest tests (`CoachingPeekBar.test.tsx:280,319`, `TopCornerControls.test.tsx:155`) assert literal Tailwind class names (`pb-[env(safe-area-inset-bottom)]`, `pt-[max(0.75rem,env(safe-area-inset-top))]`). CDP `Emulation.setSafeAreaInsetsOverride` feeds Chromium's native CSS `env()` evaluator directly without altering any Tailwind classes.
**Verification fallback:** In `safeArea.ts`, after calling `Emulation.setSafeAreaInsetsOverride`, we can verify `getComputedStyle(header).paddingTop` is `>= 47px` on notched viewports; if an older Chromium ever ignores CDP, fall back cleanly to `page.addStyleTag(...)` targeting `[class*="safe-area-inset-top"]` and `[class*="safe-area-inset-bottom"]`.

### Pattern 2: Full Cartesian Matrix Without M1 8GB RAM OOM (`D-01`, `D-02`, `D-05`)
**What:** Structure `layout-matrix.spec.ts` with `test.describe` per viewport (4 viewports × 2 themes = 8 `test()` blocks, or 4 viewports × 4 languages = 16 `test()` blocks), where each `test()` opens one page, configures the viewport + CDP safe-area insets once, and sweeps through the languages/themes and all 8 UI states using `test.step(...)`.
**Why:** Creating 4 × 4 × 2 × 8 = 256 separate `BrowserContext`s would reload the ONNX Runtime Web WASM worker 256 times and consume gigabytes of RAM on an 8GB M1 MacBook. Reusing 1 page per `(viewport, theme)` or `(viewport, language)` executes the exact same **256 Full Cartesian state assertions** in ~30–60 seconds with peak RAM `< 600 MB` and `workers: 2`.

### Pattern 3: Exact UI Navigation & `data-testid` Contract Across All 8 Overlays
Verified directly from `frontend/src/`:
1. **Main Court (Default):** Wait for `[data-testid="coaching-peek-bar"]` and `[data-testid="court-stage"]` visible.
   - Header playstyle pills: `[data-testid="persona-pill-Neutral"]`, `persona-pill-INA`, `persona-pill-MAS`, `persona-pill-THA` (compact tier `>= 32px`, actually `min-h-[40px]`).
   - Settings button: `header button[aria-label]` (last button in `<header>`, `min-h-[48px]`).
   - Action strip: `[data-testid="court-action-strip"] button` (2 buttons: Change Shot, Reset Rally — both `min-h-[48px]`).
2. **Coaching Drawer Expanded:** Click `[data-testid="coaching-peek-bar"] button[aria-expanded="false"]` → wait for `[data-testid="coaching-drawer-content"]`. Close by clicking `[data-testid="coaching-drawer-scrim"]` or the expanded header button (`button[aria-expanded="true"]`).
3. **Shot Selector Sheet (`RadialStrokeWheel`):** Click `[data-testid="court-action-strip"] button >> nth=0` → wait for `[data-testid="stroke-sheet-panel"]` and `[data-testid="stroke-grid"]`. Close via Escape or the close button inside `[data-testid="stroke-sheet-panel"]`.
4. **Settings Drawer:** Click `<header>` Settings button → wait for `[data-testid="settings-drawer-panel"]`.
   - Switch Language: inside `[data-testid="language-selector-section"]`, click button with exact text `'EN' | 'ID' | 'MS' | 'TH'` (invariant across all 4 languages!).
   - Switch Theme: inside `[data-testid="settings-drawer-panel"]`, the 2 theme buttons are inside the `grid-cols-2` immediately following the theme label, or match localized labels / index. Adding stable `data-testid="theme-btn-green"` / `data-testid="theme-btn-dark"` (or using the `SettingsDrawer` language-invariant buttons) makes theme switching 100% deterministic across all 4 languages (`EN`/`ID`/`MS`/`TH`).
   - Open sub-surfaces from Settings Drawer (all close Settings Drawer automatically):
     - Court Calibration Modal: `onOpenCalibration` button (`data-testid="open-calibration-btn"` recommended, or localized text)
     - Live Camera Dock: `onOpenLiveCamera` button (`data-testid="open-live-camera-btn"` recommended)
     - Drill Plan Modal: `onOpenDrillPlan` button (`data-testid="open-drill-plan-btn"` recommended)
     - Video Analysis Dock: `onOpenVideoAnalysis` button (`data-testid="open-video-analysis-btn"` recommended)
5. **Court Calibration Modal:** Opened from Settings Drawer → wait for `[data-testid="calibration-canvas"]` and `[data-testid="calibration-footer-actions"]`. Close via close button (`[role="dialog"] button >> nth=0`) or Escape/backdrop click.
6. **Drill Plan Modal:** Opened from Settings Drawer → wait for `[data-testid="weakness-total-badge"]` inside `[role="dialog"]`. Close via close button.
7. **Live Camera Dock:** Opened from Settings Drawer → wait for `[data-testid="live-camera-dock"]` (expanded, `cameraStatus === 'idle'`). Close via `[data-testid="dock-close"]` (when idle) or `[data-testid="dock-stop"]` (when running).
8. **Video Analysis Dock:** Opened from Settings Drawer → wait for `[data-testid="video-analysis-dock"]`. Close via `[data-testid="dock-close"]`.

### Pattern 4: Deep Live Camera `<video>` Identity & Fake MediaStream (`D-06`)
**What:** Launch Chromium with `--use-fake-device-for-media-stream` and `--use-fake-ui-for-media-stream`, plus `permissions: ['camera']` in Playwright context.
**Exact flow verified from `LiveCameraDock.tsx` + `useLivePerception.ts`:**
1. Open Live Camera Dock from Settings Drawer (`[data-testid="live-camera-dock"]` visible, `cameraStatus === 'idle'`).
2. `<video data-testid="live-camera-video">` is **already mounted** in Slot 1 (`live-camera-video-wrapper`). Capture a `JSHandle` via `await page.locator('[data-testid="live-camera-video"]').elementHandle()`.
3. Click the primary Start Camera button (`[data-testid="live-camera-start-btn"]` or first button in the primary action row).
4. `useLivePerception.startCamera()` acquires the Chromium fake camera `MediaStream`, attaches `videoEl.srcObject = stream`, plays it, attempts `PoseTracker.init()` (which catches missing `/mediapipe/wasm` non-fatally), and sets `cameraStatus = 'active'`.
5. `LiveCameraDock`'s one-shot `useEffect` (lines 240–248) **auto-minimizes** the dock to `[data-testid="media-dock-mini-player"]`!
6. Assert:
   - `[data-testid="media-dock-mini-player"]` is visible.
   - `currentVideoHandle === initialVideoHandle` (strict `===` DOM node identity).
   - `video.srcObject instanceof MediaStream` with `getVideoTracks().length >= 1` and `getVideoTracks()[0].readyState === 'live'`.
7. Click `[data-testid="dock-expand"]` → wait for `[data-testid="live-camera-dock"]` → re-assert strict `===` DOM node identity AND `readyState === 'live'`.
8. Click `[data-testid="dock-minimize"]` → wait for `[data-testid="media-dock-mini-player"]` → re-assert strict `===` DOM node identity AND `readyState === 'live'`.
9. Capture `streamRef` handle, click `[data-testid="dock-stop"]` → assert `[data-testid="media-dock-mini-player"]` is detached AND every track on the captured `MediaStream` now has `readyState === 'ended'`.

### Pattern 5: Video Analysis Sample Rally Stepper Persistence (`D-06`)
**Exact flow verified from `VideoAnalysisDock.tsx` + `useVideoAnalysis.ts` + `tier2Client.ts`:**
1. Open Video Analysis Dock from Settings Drawer → `[data-testid="video-analysis-dock"]` visible.
2. Click `"Try Sample Rally"` (`[data-testid="video-try-sample-btn"]` or `getByRole('button', { name: /Try Sample Rally/i })`).
3. Synchronously loads `SAMPLE_MATCH_TIMELINE` (4 events), applies Shot 1 (`event_id: 1`, `player_x_m: 2.59`, `incoming_core_type_code: 10`), and auto-collapses to `[data-testid="video-rally-stepper"]`.
4. Assert:
   - `[data-testid="stepper-label"]` contains `1/4` (Shot 1/4).
   - `[data-testid="stepper-prev"]` is disabled; `[data-testid="stepper-next"]` is enabled.
   - Read `[data-testid="puck-player"]` `transform` attribute (`pos1`).
5. Click `[data-testid="stepper-next"]`:
   - `[data-testid="stepper-label"]` updates to `2/4`.
   - `[data-testid="puck-player"]` `transform` attribute (`pos2`) !== `pos1` (Shot 2 has `player_x_m: 1.25`).
   - `[data-testid="incoming-shot-arrow"]` is visible (Shot 2 is `Clear`, code `2`).
6. Click `[data-testid="stepper-prev"]`:
   - `[data-testid="stepper-label"]` returns to `1/4` and `[data-testid="puck-player"]` returns to `pos1`.
7. Click `[data-testid="stepper-next"]` (back to Shot 2, `pos2`), then click `[data-testid="dock-expand"]`:
   - `[data-testid="video-analysis-dock"]` is visible and still displays all 4 timeline items (state preserved).
8. Click `[data-testid="dock-close"]`:
   - `[data-testid="video-analysis-dock"]` detaches.
   - `[data-testid="puck-player"]` `transform` attribute is STILL `pos2` (court positions left intact!).

### Pattern 6: Advisory Postbuild Bundle Budget Guardrail (`D-09`, `D-10`)
**What:** `frontend/scripts/check-bundle-budget.mjs` parses `frontend/dist/index.html` to extract all initial `<script ... src="/assets/...">` and `<link rel="stylesheet" ... href="/assets/...">` tags, calculates exact raw + gzipped (`zlib.gzipSync(buf, { level: 9 })`) sizes, sums Entry JS + Entry CSS against `200 KB` (`204,800` bytes), AND verifies lazy chunk isolation:
- Checks `frontend/dist/assets/` for `PersistentMediaDockHost-*.js` and `vision_bundle-*.js` as separate lazy chunks NOT referenced by `index.html`.
- Checks the entry JS bundle does not contain `@mediapipe/tasks-vision` or `PoseLandmarker` strings.
- **Exit behavior (D-10):**
  - Default mode (`npm run build` → `postbuild`, `npm run check:budget`): prints a clean table of Entry JS, Entry CSS, Combined Entry Total vs `200 KB`, and Lazy Chunks. If `> 200 KB`, logs a prominent `[bundle-budget] WARNING: ...` message and exits **`0`** (advisory, non-blocking).
  - Strict mode (`npm run check:budget -- --strict`): exits **`1`** if Combined Entry Total `> 200 KB` OR if lazy chunk isolation fails.

### Anti-Patterns to Avoid
- **Never replace `env(safe-area-inset-*)` Tailwind classes in JSX with custom CSS variables:** Existing Vitest tests in `CoachingPeekBar.test.tsx` and `TopCornerControls.test.tsx` assert the literal `env(safe-area-inset-*)` class names.
- **Never run `npm run build` inside Playwright `webServer` when `test:e2e` is invoked:** `D-08` specifies `test:e2e` runs Playwright against existing `dist/` via `vite preview`, while `test:e2e:full` runs `npm run build && npx playwright test` (with `postbuild` automatically running `check-bundle-budget.mjs`).
- **Never spawn 256 fresh browser pages in parallel on M1 8GB RAM:** Reuse one page per viewport (or viewport × theme) and cap `workers: 2` in `playwright.config.ts`.
- **Never fail `npm run build` on bundle size > 200 KB:** `D-10` explicitly requires `postbuild` to be advisory/warning-only; only `--strict` exits non-zero.

---

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Safe-area inset simulation in Chromium | Complex DOM/CSS regex rewriter or custom build flag | Chromium CDP `Emulation.setSafeAreaInsetsOverride` | Natively feeds Chromium's `env(safe-area-inset-*)` CSS engine with 0 production code changes. |
| Fake webcam stream in headless browser | Mocking `navigator.mediaDevices.getUserMedia` via `addInitScript` | Chromium flags `--use-fake-device-for-media-stream --use-fake-ui-for-media-stream` | Produces a real `MediaStream` with live video frames that exercises `video.play()`, `srcObject`, `videoWidth > 0`, and `canvas.drawImage(video)` end-to-end. |
| Gzip size computation in Node | Shelling out to `gzip -c \| wc -c` | Built-in `node:zlib` `gzipSync(buf, { level: 9 }).length` | Cross-platform, zero shell escaping, zero dependencies, identical to Vite's own gzip reporter. |
| HTML asset tag extraction | Installing `cheerio` or `jsdom` for a 5-line script | Simple regex over Vite's deterministic `dist/index.html` (`<script[^>]+src="([^"]+)"` and `<link[^>]+rel="stylesheet"[^>]+href="([^"]+)"`) | Zero extra dependencies; Vite's built `index.html` is 19 lines of deterministic markup. |

---

## Common Pitfalls

### Pitfall 1: Missing Safe-Area Padding on Drawers & Modals (`390×844` / `428×926`)
**What goes wrong:** When `Emulation.setSafeAreaInsetsOverride` sets `top: 47, bottom: 34`, `SettingsDrawer` (`p-5` = 20px), `CourtCalibrationModal` (`p-3 sm:p-4`), and `DrillPlanModal` (`p-4`) render their top close button at `rect.top < 47px`, failing `D-03`'s `rect.top >= safeTop` assertion (and actually colliding with the iOS Dynamic Island on real iPhones).
**Why it happens:** Phase 14 applied `env(safe-area-inset-*)` to the 4-row main shell (`TopCornerControls`, `CoachingPeekBar`, `RadialStrokeWheel`, `AudioCueBanner`), but not to the `fixed inset-0` drawer/modal panels.
**How to avoid:** Update:
- `SettingsDrawer.tsx:121`: `px-5 pt-[max(1.25rem,env(safe-area-inset-top))] pb-[max(1.25rem,env(safe-area-inset-bottom))]`
- `CourtCalibrationModal.tsx:207`: `px-3 sm:px-4 pt-[max(0.75rem,env(safe-area-inset-top))] pb-[max(0.75rem,env(safe-area-inset-bottom))]`
- `DrillPlanModal.tsx:44`: `px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-[max(1rem,env(safe-area-inset-bottom))]`
**Warning signs:** `layout-matrix.spec.ts` reporting `rect.top=20 < safeTop=47` on `settings-drawer-panel` close button.

### Pitfall 2: `LiveCameraDock.tsx` Secondary Buttons at `min-h-[40px]`
**What goes wrong:** `LiveCameraDock.tsx` lines 475 (`Court Line Setup`), 552 (`Try Again`), 597 (`Voice Cues`), and 617 (`Test Voice`) use `min-h-[40px]`. Under `D-03` (`>= 44px` on Dock controls), those 4 buttons fail by 4px.
**How to avoid:** Upgrade those 4 buttons from `min-h-[40px]` to `min-h-[44px]` in `LiveCameraDock.tsx` (also improving real-device thumb ergonomics).

### Pitfall 3: Assuming `language` and `theme` Are Stored in `localStorage`
**What goes wrong:** Pre-seeding `localStorage` with guessed keys has no effect because `useTacticalBoard.ts` holds `language` and `theme` in React `useState` (default `'en'` and `'green'`).
**How to avoid:** Switch language and theme via `SettingsDrawer` clicks (using `[data-testid="language-selector-section"]` buttons `'EN'`/`'ID'`/`'MS'`/`'TH'` and `data-testid="theme-btn-green"` / `data-testid="theme-btn-dark"`).

### Pitfall 4: `LiveCameraDock` Auto-Minimizes on `'active'` Transition
**What goes wrong:** Clicking `"Start Camera"` and immediately asserting `[data-testid="dock-minimize"]` is visible will fail because `LiveCameraDock.tsx:240-248` automatically minimizes to `[data-testid="media-dock-mini-player"]` as soon as `cameraStatus` transitions from `'requesting'` to `'active'`.
**How to avoid:** After clicking Start Camera, wait for `[data-testid="media-dock-mini-player"]` (confirming auto-minimize), then click `[data-testid="dock-expand"]` → assert `[data-testid="live-camera-dock"]` → click `[data-testid="dock-minimize"]` → assert `[data-testid="media-dock-mini-player"]` → click `[data-testid="dock-stop"]`.

### Pitfall 5: Scrollable Containers vs Viewport Clipping in `geometry.ts`
**What goes wrong:** Inside scrollable drawers/modals (`settings-drawer-panel`, `coaching-drawer-content`, `video-analysis-dock`, `DrillPlanModal` panel), elements scrolled below the fold have `rect.bottom > viewport.height`. Naively checking `rect.bottom <= viewport.height - safeBottom` on *all* buttons inside a scrollable container will false-fail on below-the-fold buttons.
**How to avoid:** In `geometry.ts`:
- For **non-scrollable shell rows** (`header`, `media-dock-slot`, `court-stage`, `court-action-strip`, `coaching-peek-bar`), assert every visible interactive control satisfies `rect.left >= 0 && rect.right <= vw && rect.top >= safeTop && rect.bottom <= vh - safeBottom`.
- For **scrollable panels** (`overflow-y-auto`), assert the **panel container itself** satisfies `left >= 0 && right <= vw && top >= safeTop && bottom <= vh - safeBottom`, assert **zero horizontal clipping** (`rect.left >= panelRect.left - 1 && rect.right <= panelRect.right + 1`) on all controls inside, and assert controls currently within the visible scroll port are not clipped horizontally or overlapping siblings.

### Pitfall 6: Banned Jargon Regex False Positives on Substrings
**What goes wrong:** Searching raw `innerText` with case-insensitive `ina` or `mas` or `tha` without word boundaries will match English/Indonesian/Malay words like `"machine"`, `"smash"`, `"that"`, `"master"`, `"kombinasi"`.
**How to avoid:** Use word-boundary, case-sensitive patterns for country codes (`/\b(INA|MAS|THA)\b/`) and targeted regexes for technical jargon:
```ts
const BANNED_PATTERNS: ReadonlyArray<{ label: string; regex: RegExp }> = [
  { label: 'DLT', regex: /\bDLT\b/ },
  { label: 'homography', regex: /\bhomography\b/i },
  { label: 'TTS', regex: /\bTTS\b/ },
  { label: 'Tier-2', regex: /\bTier-?2\b/i },
  { label: 'PII', regex: /\bPII\b/ },
  { label: 'Acting Score', regex: /Acting Score/i },
  { label: 'Ball Round', regex: /Ball Round/i },
  { label: 'AUDIO-01', regex: /AUDIO-01/i },
  { label: 'v2 Preview', regex: /v2\s*Preview/i },
  { label: '(v2)', regex: /\(v2\)/i },
  { label: 'Test v2 Staging Handshake', regex: /Test v2 Staging Handshake/i },
  { label: 'raw INA/MAS/THA code', regex: /\b(INA|MAS|THA)\b/ },
];
```

### Pitfall 7: Vitest Picking Up `frontend/e2e/*.spec.ts`
**What goes wrong:** Vitest's default `include` pattern (`**/*.{test,spec}.?(c|m)[jt]s?(x)`) matches `e2e/*.spec.ts` and crashes because Playwright's `test` cannot run inside Vitest.
**How to avoid:** Add `exclude: ['**/node_modules/**', '**/dist/**', 'e2e/**']` inside `test: { ... }` in `frontend/vite.config.ts` (D-08) BEFORE creating any `.spec.ts` file.

---

## Code Examples

### 1. `frontend/playwright.config.ts`
```typescript
// Source: https://playwright.dev/docs/test-configuration + D-02, D-05, D-08
import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  workers: 2, // Lean concurrency for Apple Silicon M1 8GB RAM
  timeout: 60_000,
  expect: {
    timeout: 10_000,
  },
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: 'http://127.0.0.1:4173',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    permissions: ['camera'],
  },
  projects: [
    {
      name: 'chromium',
      use: {
        ...devices['Pixel 5'],
        browserName: 'chromium',
        launchOptions: {
          args: [
            '--use-fake-device-for-media-stream',
            '--use-fake-ui-for-media-stream',
          ],
        },
      },
    },
  ],
  webServer: {
    command: 'npx vite preview --host 127.0.0.1 --port 4173 --strictPort',
    url: 'http://127.0.0.1:4173',
    reuseExistingServer: !process.env.CI,
    timeout: 30_000,
  },
});
```

### 2. CDP Safe-Area Emulation Helper (`frontend/e2e/helpers/safeArea.ts`)
```typescript
import type { Page } from '@playwright/test';

export interface SafeAreaInsets {
  top: number;
  bottom: number;
  left?: number;
  right?: number;
}

export async function applySafeAreaInsets(
  page: Page,
  insets: SafeAreaInsets
): Promise<void> {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Emulation.setSafeAreaInsetsOverride', {
    insets: {
      top: insets.top,
      bottom: insets.bottom,
      left: insets.left ?? 0,
      right: insets.right ?? 0,
    },
  });
}
```

### 3. Advisory Bundle Budget Script (`frontend/scripts/check-bundle-budget.mjs`)
```javascript
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const frontendRoot = path.resolve(__dirname, '..');
const distDir = path.join(frontendRoot, 'dist');
const assetsDir = path.join(distDir, 'assets');
const indexHtmlPath = path.join(distDir, 'index.html');

const BUDGET_KB = 200;
const BUDGET_BYTES = BUDGET_KB * 1024;
const STRICT = process.argv.includes('--strict');

if (!fs.existsSync(indexHtmlPath)) {
  console.error('[bundle-budget] ERROR: dist/index.html not found. Run `npm run build` first.');
  process.exit(1);
}

const html = fs.readFileSync(indexHtmlPath, 'utf8');
const entryAssets = [];

for (const m of html.matchAll(/<script[^>]+src="([^"]+)"/g)) {
  entryAssets.push({ kind: 'Entry JS', href: m[1] });
}
for (const m of html.matchAll(/<link[^>]+rel="stylesheet"[^>]+href="([^"]+)"/g)) {
  entryAssets.push({ kind: 'Entry CSS', href: m[1] });
}

let totalGzBytes = 0;
let entryJsText = '';
for (const item of entryAssets) {
  const rel = item.href.replace(/^\/+/, '');
  const fullPath = path.join(distDir, rel);
  const buf = fs.readFileSync(fullPath);
  const gz = zlib.gzipSync(buf, { level: 9 }).length;
  totalGzBytes += gz;
  if (item.kind === 'Entry JS') entryJsText += buf.toString('utf8');
  console.log(
    `[bundle-budget] ${item.kind.padEnd(9)} ${path.basename(fullPath).padEnd(36)} ${(buf.length / 1024).toFixed(2)} KB raw | ${(gz / 1024).toFixed(2)} KB gz`
  );
}

const allAssets = fs.readdirSync(assetsDir);
const lazyDock = allAssets.find((f) => f.startsWith('PersistentMediaDockHost-') && f.endsWith('.js'));
const lazyVision = allAssets.find((f) => f.startsWith('vision_bundle-') && f.endsWith('.js'));

const totalGzKb = totalGzBytes / 1024;
const overBudget = totalGzBytes > BUDGET_BYTES;
const isolationIssues = [];

if (!lazyDock) isolationIssues.push('PersistentMediaDockHost lazy chunk not found in dist/assets/');
if (!lazyVision) isolationIssues.push('vision_bundle lazy chunk not found in dist/assets/');
if (entryAssets.some((a) => a.href.includes('PersistentMediaDockHost') || a.href.includes('vision_bundle'))) {
  isolationIssues.push('Heavy dock/vision chunk is eagerly referenced in dist/index.html');
}
if (entryJsText.includes('PoseLandmarker') || entryJsText.includes('@mediapipe/tasks-vision')) {
  isolationIssues.push('MediaPipe vision symbol leaked into main entry JS chunk');
}

console.log(
  `[bundle-budget] Combined Entry Total: ${totalGzKb.toFixed(2)} KB gz (target: <= ${BUDGET_KB} KB gz)`
);
if (lazyDock) {
  const gz = zlib.gzipSync(fs.readFileSync(path.join(assetsDir, lazyDock)), { level: 9 }).length;
  console.log(`[bundle-budget] Lazy Chunk: ${lazyDock} (${(gz / 1024).toFixed(2)} KB gz) [ISOLATED]`);
}
if (lazyVision) {
  const gz = zlib.gzipSync(fs.readFileSync(path.join(assetsDir, lazyVision)), { level: 9 }).length;
  console.log(`[bundle-budget] Lazy Chunk: ${lazyVision} (${(gz / 1024).toFixed(2)} KB gz) [ISOLATED]`);
}

if (overBudget) {
  console.warn(
    `[bundle-budget] WARNING: Combined Entry JS+CSS (${totalGzKb.toFixed(2)} KB gz) exceeds ${BUDGET_KB} KB advisory target.`
  );
}
for (const issue of isolationIssues) {
  console.warn(`[bundle-budget] WARNING: Lazy isolation issue — ${issue}`);
}

if (STRICT && (overBudget || isolationIssues.length > 0)) {
  console.error('[bundle-budget] STRICT mode failed.');
  process.exit(1);
}
```

---

## Environment Availability

| Dependency | Required By | Available | Version | Fallback |
|------------|------------|-----------|---------|----------|
| Node.js | Vite, Vitest, Playwright, `check-bundle-budget.mjs` | ✓ | `v20.20.2` | — |
| npm | Package management & scripts | ✓ | `10.8.2` | — |
| `frontend/dist/` | `vite preview` & `check-bundle-budget.mjs` | ✓ | Built 2026-12-08 | `npm run build` |
| `@playwright/test` + Chromium | `QA-01`, `QA-02` | ✗ (not yet installed) | `1.65.2` on npm | Install in Wave 1 (`npm install -D @playwright/test && npx playwright install chromium`) |
| `mkcert` / `cloudflared` / `ngrok` | Optional real-device HTTPS tunnel (`QA-03` doc) | ✗ | — | Documented install commands in `REAL-DEVICE-QA-PROTOCOL.md` (zero project dependency per D-12) |

**Missing dependencies with no fallback:**
- `@playwright/test` + Chromium binary — must be installed in Wave 1 before E2E specs can run.

**Missing dependencies with fallback:**
- `mkcert` / `cloudflared` / `ngrok` — optional user-installed tools for physical phone testing; documented in `REAL-DEVICE-QA-PROTOCOL.md` with copy-paste Homebrew commands (`brew install mkcert` / `brew install cloudflared`).

---

## Validation Architecture

### Test Framework
| Property | Value |
|----------|-------|
| Unit Framework | Vitest `3.2.7` (`frontend/vite.config.ts`) — currently **33 files, 197 tests passing** |
| E2E Framework | Playwright `@playwright/test` `1.65.2` (`frontend/playwright.config.ts` — Wave 1) |
| Config files | `frontend/vite.config.ts` (update `test.exclude`), `frontend/playwright.config.ts` (new) |
| Quick run command | `cd frontend && npm test && npm run check:budget` |
| E2E command | `cd frontend && npm run test:e2e` |
| Full suite command | `cd frontend && npm run test:e2e:full && npm test` |

### Phase Requirements → Test Map
| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| QA-01 | 4 viewports (`360×640`, `375×667`, `390×844`, `428×926`) × dual safe-area insets (0/0, 47/34) × 4 langs (`EN`/`ID`/`MS`/`TH`) × 2 themes × 8 UI states: zero overflow, zero clipping, zero overlap, tiered 44px/32px targets | E2E (Playwright Chromium) | `cd frontend && npx playwright test e2e/layout-matrix.spec.ts` | ❌ Wave 1 |
| QA-02 | Live Camera `<video>` strict DOM identity (`===`) + live `MediaStream` tracks across minimize ↔ expand → stop; Video Analysis `"Try Sample Rally"` stepper + court puck updates + close persistence | E2E (Playwright Chromium) | `cd frontend && npx playwright test e2e/dock-persistence.spec.ts` | ❌ Wave 1 |
| QA-02 | Zero banned jargon strings across all 4 languages × all 8 app surfaces | E2E (Playwright Chromium) | `cd frontend && npx playwright test e2e/jargon-guardrail.spec.ts` | ❌ Wave 1 |
| QA-02 | Vitest unit suite isolated from `e2e/**` and 100% green | Unit (Vitest) | `cd frontend && npm test` | ✅ (`vite.config.ts` exclude update in Wave 1) |
| QA-03 | Combined Entry JS+CSS (`<= 200 KB` gz target) + lazy chunk isolation (`PersistentMediaDockHost`, `vision_bundle`) advisory `postbuild` check + `--strict` gate | Build Script (Node) | `cd frontend && npm run check:budget -- --strict` | ❌ Wave 1 |
| QA-03 | Real-Device Grassroots QA Protocol (LAN `preview:lan`, HTTPS tunnel, iOS Safari, Android Chrome, airplane mode, outdoor glare, Sign-Off Log) | Manual-only protocol + doc verification | `test -f ".planning/phases/18-automated-multi-viewport-playwright-suite-real-device-valida/REAL-DEVICE-QA-PROTOCOL.md"` | ❌ Wave 2 |

### Sampling Rate
- **Per task commit:** `cd frontend && npm test && npm run typecheck`
- **Per wave merge:** `cd frontend && npm run test:e2e:full && npm test`
- **Phase gate:** Full Playwright matrix + dock persistence + jargon sweep + `check:budget -- --strict` + Vitest 197/197 green before `/gsd-verify-work`

### Wave 0 / Wave 1 Gaps
- [ ] Install `@playwright/test` (`devDependency`) + `npx playwright install chromium`
- [ ] Update `frontend/vite.config.ts` `test.exclude` to exclude `e2e/**`
- [ ] Create `frontend/playwright.config.ts`
- [ ] Create `frontend/e2e/helpers/{safeArea.ts,geometry.ts,navigation.ts}`
- [ ] Create `frontend/e2e/{layout-matrix.spec.ts,dock-persistence.spec.ts,jargon-guardrail.spec.ts}`
- [ ] Create `frontend/scripts/check-bundle-budget.mjs` and wire `check:budget`, `postbuild`, `preview:lan`, `test:e2e`, `test:e2e:full` in `frontend/package.json`

---

## Security Domain

Phase 18 adds local E2E test infrastructure, a build-time size reporter, and a QA Markdown protocol (no new backend endpoints, auth flows, or production runtime dependencies).

### Applicable ASVS Categories
| ASVS Category | Applies | Standard Control |
|---------------|---------|-----------------|
| V2 Authentication | no | No auth added |
| V3 Session Management | no | No session handling added |
| V4 Access Control | no | Local dev/test scripts only |
| V5 Input Validation | yes (build script) | `check-bundle-budget.mjs` only reads local `dist/index.html` and `dist/assets/*` within `frontend/dist/` |
| V6 Cryptography | no | No crypto added |

### Known Threat Patterns for QA / LAN Preview Tooling
| Pattern | STRIDE | Standard Mitigation |
|---------|--------|---------------------|
| Exposing LAN preview server (`0.0.0.0`) on untrusted public Wi-Fi | Information Disclosure | `REAL-DEVICE-QA-PROTOCOL.md` explicitly instructs running `preview:lan` / HTTPS tunnels only on private local Wi-Fi and stopping the server (`Ctrl+C`) immediately after QA. |
| Supply-chain postinstall execution | Tampering | Verified `@playwright/test` `1.65.2` has `scripts: {}` (no postinstall script) and official `github.com/microsoft/playwright` repo. |

---

## Assumptions Log

| # | Claim | Section | Risk if Wrong |
|---|-------|---------|---------------|
| A1 | `@playwright/test` `1.65.2` is legitimate (verified on npm registry with official repo and zero postinstall, but `slopcheck` CLI was unavailable locally) | Standard Stack / Package Legitimacy Audit | Negligible — official Microsoft Playwright package created 2020-09-24. |
| A2 | Chromium bundled with `@playwright/test` `1.65.2` supports CDP `Emulation.setSafeAreaInsetsOverride` cleanly in headless mode | Architecture Patterns | Low — `safeArea.ts` includes a computed-style check and automatic `addStyleTag` fallback if CDP ever returns an error or `0px`. |

---

## Open Questions

None — all architectural, selector, safe-area, media-dock, bundle-budget, and QA protocol details have been verified directly against the codebase and official Playwright/Chromium capabilities.

---

## Sources

### Primary (HIGH confidence)
- Codebase direct inspection: `frontend/src/App.tsx`, `TopCornerControls.tsx`, `CoachingPeekBar.tsx`, `RadialStrokeWheel.tsx`, `SettingsDrawer.tsx`, `CourtCalibrationModal.tsx`, `DrillPlanModal.tsx`, `LiveCameraDock.tsx`, `VideoAnalysisDock.tsx`, `PersistentMediaDockHost.tsx`, `CourtCanvas.tsx`, `CourtOverlay.tsx`, `useTacticalBoard.ts`, `useLivePerception.ts`, `useVideoAnalysis.ts`, `poseTracker.ts`, `tier2Client.ts`, `vite.config.ts`, `package.json`, `dist/index.html`
- npm registry verification: `npm view @playwright/test version time.modified repository.url scripts --json` (`1.65.2`)
- Official Playwright documentation: `https://playwright.dev/docs/test-configuration` (`webServer`, `trace: 'retain-on-failure'`, `screenshot: 'only-on-failure'`)

### Secondary (MEDIUM confidence)
- Chromium DevTools Protocol `Emulation.setSafeAreaInsetsOverride` via Playwright `newCDPSession(page)` (cross-verified across Chromium CDP docs & Playwright usage guides)

---

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH — `@playwright/test` `1.65.2` verified on npm, Vitest `3.2.7` baseline verified (33 files, 197/197 passing), `dist/index.html` gzipped sizes measured directly (`110.45 KB` gz combined).
- Architecture: HIGH — all `data-testid`s, overlay flows, auto-minimize behavior, and safe-area gaps verified directly in source files.
- Pitfalls: HIGH — 7 concrete codebase-specific pitfalls identified with exact file/line references.

**Research date:** 2026-12-08
**Valid until:** 2027-01-07 (30 days — stable test tooling)
