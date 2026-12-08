# Phase 18: Automated Multi-Viewport Playwright Suite & Real-Device Validation - Context

**Gathered:** 2026-12-08
**Status:** Ready for planning

<domain>
## Phase Boundary

Enforce mobile layout integrity, persistent media dock behavior, zero-jargon localization, and bundle-size visibility via an automated multi-viewport Playwright test suite against the built PWA (`vite preview`) paired with a practical Real-Device Grassroots QA Protocol (`QA-01`, `QA-02`, `QA-03`):
- Add a multi-viewport Playwright test suite (`360×640`, `375×667`, `390×844`, `428×926`, simulated safe-area insets, all 4 languages `EN`/`ID`/`MS`/`TH`, Green/Dark themes, and open overlays) mathematically asserting zero horizontal overflow, zero viewport clipping, and non-overlapping touch targets.
- Add automated Playwright E2E tests verifying Live Camera dock minimize/expand persistence (Chromium fake media stream), Video Analysis Sample Rally timeline stepper persistence, and zero leaked jargon strings across all app surfaces, while keeping Vitest unit tests isolated (`e2e/**` excluded) and 100% green.
- Add a repeatable bundle-budget check script (`200 KB` gzipped main-shell target + lazy chunk isolation) wired into `postbuild` as an advisory non-blocking check, and author a repeatable Real-Device Grassroots QA Protocol covering LAN Vite/HTTPS phone testing, iOS Safari + Android Chrome checklists, offline airplane-mode verification, and outdoor glare readability.

Out of scope for Phase 18: Fast one-tap inline incoming shot selector on the main court screen, fixing video upload Wi-Fi detection in `tier2Client.ts`, and fixing head-height/low-angle server-side video CV projection near the net (all captured in Deferred Ideas for dedicated follow-up tasks/phases).

</domain>

<decisions>
## Implementation Decisions

### Viewport, Language & Browser Matrix (`QA-01`)
- **D-01:** Run a **Full Cartesian matrix** covering all **4 viewports** (`360×640`, `375×667`, `390×844`, `428×926`) × all **4 languages** (`EN`, `ID`, `MS`, `TH`) × both **themes** (Green, Dark) × key interactive states/overlays (Main Court, Coaching Drawer expanded, Shot Selector sheet, Settings Drawer, Court Calibration Modal, Drill Plan Modal, Live Camera Dock, Video Analysis Dock) to guarantee maximum layout exhaustiveness.
- **D-02:** Target **Chromium only** in Playwright (`@playwright/test` with Chromium installed) for fast local installs (~150 MB), reliable `--use-fake-device-for-media-stream` / `--use-fake-ui-for-media-stream` camera testing, and manageable M1 8GB RAM execution time across the Full Cartesian matrix.
- **D-03:** Enforce a **tiered touch-target geometry rule** across all viewports:
  - **Zero horizontal overflow** (`document.documentElement.scrollWidth <= window.innerWidth`).
  - **Zero viewport clipping** for visible interactive controls and shell rows (`rect.left >= 0`, `rect.right <= viewport.width`, `rect.top >= safeTop`, `rect.bottom <= viewport.height - safeBottom`).
  - **Zero bounding-box overlap** between sibling interactive controls everywhere.
  - **Minimum touch-target heights:** `>= 44px` on primary actions (Action Strip, Coaching Bar controls, Dock controls, Modal action buttons) and `>= 32px` on compact header playstyle pills.
- **D-04:** Apply **dual simulated safe-area inset profiles** matching real target devices: standard Android (`0px` top/bottom insets) on `360×640` and `375×667`, and notched iOS (`top: 47px`, `bottom: 34px` simulated CSS safe-area insets) on `390×844` and `428×926`.

### E2E Assertions, Artifacts & Vitest Isolation (`QA-02`)
- **D-05:** Configure Playwright for **failure-only artifacts** (`trace: 'retain-on-failure'`, `screenshot: 'only-on-failure'`) with no committed pixel-diff baselines or extra gallery dumps, keeping runs fast and disk usage minimal on M1 8GB RAM.
- **D-06:** Enforce **deep DOM & stream identity assertions** for media dock persistence:
  - **Live Camera dock (Chromium fake media stream):** Launch Live Camera, verify `<video data-testid="live-camera-video">` is streaming, capture a reference to the live `<video>` DOM element before minimizing and expanding, and assert **strict DOM node identity (`===`)** plus active `MediaStream` tracks across minimize → expand transitions until the user taps **Stop** (`dock-stop`).
  - **Video Analysis dock:** Open Match Video Analysis, trigger `"Try Sample Rally"`, assert auto-load of Shot 1 and auto-collapse to the compact rally stepper (`video-rally-stepper`), step `Next >` and `< Prev` while verifying tactical court coordinates/overlay update live, expand back to the full timeline without losing state, and close (`dock-close`) leaving the court positions intact.
- **D-07:** Run a **full-app zero-jargon surface sweep across all 4 languages (`EN`, `ID`, `MS`, `TH`)** asserting zero occurrences of banned engineering/internal strings (`DLT`, `homography`, `TTS`, `Tier-2`, `PII`, `Acting Score`, `Ball Round`, `AUDIO-01`, `v2 Preview`, `(v2)`, `Test v2 Staging Handshake`, raw `INA`/`MAS`/`THA` codes) across Main Court, Coaching Bar, Shot Selector, Settings Drawer, Court Calibration Modal, Drill Plan Modal, Live Camera Dock, and Video Analysis Dock.
- **D-08:** Isolate Vitest and Playwright cleanly: exclude `e2e/**` in `frontend/vite.config.ts` (`test.exclude`) so `npm test` remains 100% green and fast; configure Playwright's `webServer` to serve the built bundle via `vite preview` (reusing an existing server locally); expose `npm run test:e2e` (runs Playwright against `dist/`) and `npm run test:e2e:full` (runs `build` + `check:budget` + Playwright).

### Bundle Budget Guardrail (`QA-03`)
- **D-09:** Measure **Entry JS + Entry CSS combined** (all initial scripts/stylesheets referenced by `frontend/dist/index.html`) against the `200 KB` gzipped target, AND assert **lazy chunk isolation** (verifying heavy chunks such as `vision_bundle` / `@mediapipe/tasks-vision` and `PersistentMediaDockHost` are not bundled into the main shell entry chunk).
- **D-10:** Implement `frontend/scripts/check-bundle-budget.mjs`, expose `npm run check:budget`, and wire it into `postbuild` as an **advisory, non-blocking check** — it prints the exact gzipped breakdown and emits a clear warning if Entry JS + Entry CSS exceeds `200 KB` gzipped, **without failing `npm run build`** (since 200 KB is a target guardrail rather than a hard build blocker, and the app size may grow modestly). Provide an optional `--strict` flag (`npm run check:budget -- --strict`) if a hard exit-code-1 gate is ever wanted.

### Real-Device Grassroots QA Protocol & LAN HTTPS (`QA-03`)
- **D-11:** Store the Real-Device Grassroots QA Protocol **inside `.planning/phases/18-automated-multi-viewport-playwright-suite-real-device-valida/` only** (no new top-level `docs/` directory at repo root).
- **D-12:** Keep LAN testing **zero-dependency**: add `npm run preview:lan` (`vite preview --host 0.0.0.0`) to `frontend/package.json` and document both `mkcert` local HTTPS and quick `cloudflared` / `ngrok` HTTPS tunnel steps in the QA protocol so iOS Safari and Android Chrome can test `getUserMedia` Live Camera over a secure context without adding extra Vite SSL plugins.
- **D-13:** Format the Real-Device Grassroots QA Protocol as a **structured Markdown sign-off protocol** with pass/fail checkboxes covering:
  1. LAN & HTTPS setup on macOS + mobile Wi-Fi
  2. iOS Safari checklist (Dynamic Island / notch safe areas, `16px` no-zoom `<select>`, Add to Home Screen standalone mode, Live Camera mini-player persistence)
  3. Android Chrome checklist (`360px` budget phone zero clipping, 60Hz puck drag smoothness, system back gesture, PWA install)
  4. Offline Airplane Mode & local ONNX inference verification (`< 50 ms` perceived responsiveness after initial cache warm-up)
  5. Outdoor court glare & contrast readability (Green & Dark themes across `EN`/`ID`/`MS`/`TH`)
  6. Repeatable **Device Sign-Off Log table** (device model, OS/browser, viewport, pass/fail, notes).

### the agent's Discretion
- Exact Playwright worker concurrency (`workers: 2` or `1` on M1 8GB RAM) and spec file organization under `frontend/e2e/` (e.g., `layout-matrix.spec.ts`, `dock-persistence.spec.ts`, `jargon-guardrail.spec.ts`) to keep the Full Cartesian matrix stable without OOM or flaky timeouts.
- Exact CSS injection mechanism for simulating `env(safe-area-inset-top)` / `env(safe-area-inset-bottom)` in Chromium (e.g., CSS custom property fallback variables `--safe-top` / `--safe-bottom` or `addInitScript` style overrides that mirror `env(safe-area-inset-*)` cleanly without altering production layout).
- Exact helper utilities for bounding-box overlap math and Playwright fixture setup (e.g., pre-seeding `localStorage` language/theme per test case for fast switching).

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Milestone & Phase Requirements
- `.planning/ROADMAP.md` — Phase 18 goal, dependencies (Phase 17), and 3 success criteria
- `.planning/REQUIREMENTS.md` — `QA-01`, `QA-02`, `QA-03`, and v2.1 out-of-scope guardrails
- `.planning/PROJECT.md` — Apple Silicon M1 (8GB RAM) constraint, `< 50 ms` local ONNX inference, 100% offline rural SEA smartphone target
- `.planning/phases/14-codebase-reliability-fixes-zero-clipping-mobile-shell/14-CONTEXT.md` — 4-row `h-[100dvh]` safe-area shell, `data-testid` layout hooks, `16px` `<select>` no-zoom rule, `AudioCueBanner` z-index hierarchy
- `.planning/phases/15-authentic-bwf-tournament-court-visual-redesign/15-CONTEXT.md` — Green/Dark BWF Tournament Court themes and 9-zone court layout
- `.planning/phases/16-intuitive-shot-visualization-plain-language-localized-ux/16-CONTEXT.md` — 4-language (`EN`/`ID`/`MS`/`TH`) plain-language dictionary and exact list of banned jargon strings
- `.planning/phases/17-persistent-collapsible-split-mini-player-media-dock/17-CONTEXT.md` — Persistent Row 2 Media Dock behavior, single `<video>` DOM node contract, and Video Analysis rally stepper contract

### Primary Source & Configuration Files Affected
- `frontend/package.json` — Add `@playwright/test` devDependency and `check:budget`, `postbuild`, `preview:lan`, `test:e2e`, `test:e2e:full` scripts
- `frontend/vite.config.ts` — Exclude `e2e/**` from Vitest (`test.exclude`) so unit tests remain isolated and 100% green
- `frontend/playwright.config.ts` (new) — Chromium-only Playwright config with fake media stream launch args, `vite preview` `webServer`, and failure-only trace/screenshot artifacts
- `frontend/scripts/check-bundle-budget.mjs` (new) — Advisory postbuild gzipped size reporter for Entry JS + Entry CSS (`200 KB` target) + lazy chunk isolation check + optional `--strict` flag
- `frontend/e2e/` (new) — Multi-viewport Full Cartesian layout/overflow/touch-target suite, Live Camera & Video Analysis dock persistence E2E specs, and 4-language zero-jargon sweep
- `frontend/src/App.tsx`, `frontend/src/components/LiveCameraDock.tsx`, `frontend/src/components/VideoAnalysisDock.tsx`, `frontend/src/components/SettingsDrawer.tsx`, `frontend/src/components/CoachingPeekBar.tsx`, `frontend/src/components/RadialStrokeWheel.tsx`, `frontend/src/components/CourtCalibrationModal.tsx`, `frontend/src/components/DrillPlanModal.tsx` — Existing `data-testid` selectors consumed by Playwright specs

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- `frontend/src/` already has comprehensive `data-testid` attributes across all 4 shell rows, overlays, and Phase 17 dock components (`media-dock-slot`, `media-dock-host`, `court-stage`, `court-action-strip`, `coaching-peek-bar`, `coaching-drag-handle`, `coaching-drawer-content`, `audio-cue-banner`, `settings-drawer-panel`, `language-selector-section`, `score-steppers-grid`, `stroke-sheet-panel`, `stroke-grid`, `calibration-canvas`, `calibration-footer-actions`, `live-camera-video`, `dock-minimize`, `dock-expand`, `dock-stop`, `dock-close`).
- `frontend/scripts/sync-assets.mjs` establishes the Node `.mjs` script pattern in `frontend/scripts/` for `check-bundle-budget.mjs`.
- `frontend/src/api/tier2Client.ts` exports `SAMPLE_MATCH_TIMELINE`, enabling deterministic offline E2E testing of the Video Analysis rally stepper via `"Try Sample Rally"` without requiring a live backend server.

### Established Patterns
- `frontend/vite.config.ts` uses `defineConfig` from `vitest/config` with `jsdom` environment; adding `exclude: ['**/node_modules/**', '**/dist/**', 'e2e/**']` cleanly isolates Vitest from Playwright `.spec.ts` files.
- Phase 17 already confirmed `index-*.js` builds at ~`108.10 KB` gzipped while `PersistentMediaDockHost` (~`13.93 KB` gz) and `vision_bundle` (~`46.16 KB` gz) split cleanly into lazy chunks.
- `vite-plugin-pwa` builds the Service Worker and precache manifest into `frontend/dist/`, so running Playwright against `vite preview` validates the actual production bundle.

### Integration Points
- `frontend/package.json` `scripts`: `prebuild` already runs `sync-models`; adding `postbuild: "node scripts/check-bundle-budget.mjs"` automatically prints the advisory gzipped bundle summary after every `npm run build` without failing builds if > 200 KB.
- Any safe-area CSS custom property hook (if needed for Chromium simulation) connects directly to `frontend/src/App.tsx` / `frontend/src/index.css` where `env(safe-area-inset-*)` is currently applied.

</code_context>

<specifics>
## Specific Ideas

- User explicitly emphasized that the `200 KB` gzipped budget is **not a hard build-breaking gate** ("Doesn't fail immediately if over 200kb! It's not binding! And also the app size could be a bit bigger too") — `postbuild` must remain advisory/warning-only, with `--strict` strictly opt-in.
- User wants **Full Cartesian coverage** across all 4 viewports (`360×640`, `375×667`, `390×844`, `428×926`) × 4 languages (`EN`/`ID`/`MS`/`TH`) × Green/Dark themes × overlays on Chromium, paired with failure-only artifacts to keep M1 runs lean.
- Real-Device QA Protocol stays neatly inside `.planning/phases/18-.../` with a structured Markdown sign-off checklist and zero-dependency LAN/HTTPS instructions (`preview:lan` + `mkcert` / `cloudflared`).

</specifics>

<deferred>
## Deferred Ideas

Items surfaced by the user during Phase 18 discussion that belong outside Phase 18's QA suite scope (capture for `/gsd-debug`, `/gsd-quick`, or a follow-up phase):
1. **Fast one-tap inline incoming shot selector** — Replace or supplement opening/closing the `RadialStrokeWheel` bottom sheet so players/coaches can tap the incoming shot quickly with one thumb during a live match (also noted in Phase 17 Deferred Ideas).
2. **Video upload falsely reporting Wi-Fi unavailable** — Investigate `tier2Client.ts` (`canAttemptNetwork()` / API base URL / CORS / offline detection) where uploading a video for analysis always reports Wi-Fi is not available even when online.
3. **Head-height / low-angle video analysis projecting players near the net** — Investigate server-side video CV court projection / homography fallback when a real match video is recorded slightly above the player's head, causing both players to project in front of the net throughout the rally.

</deferred>

---

*Phase: 18-automated-multi-viewport-playwright-suite-real-device-valida*
*Context gathered: 2026-12-08*
