---
phase: 18-automated-multi-viewport-playwright-suite-real-device-valida
verified: 2026-12-08T03:08:30Z
status: passed
score: 17/17 must-haves verified
re_verification: false
requirements_verified:
  - QA-01
  - QA-02
  - QA-03
---

# Phase 18: Automated Multi-Viewport Playwright Suite & Real-Device Validation — Verification Report

**Phase Goal:** Mobile layout integrity, dock persistence, jargon removal, and bundle budgets are enforced by automated multi-viewport Playwright tests and paired with a practical physical-device QA protocol for rural Android and iOS phones.
**Verified:** 2026-12-08
**Status:** `passed`
**Re-verification:** No — initial verification

---

## Goal Achievement Summary

All 3 Phase 18 plans (`18-01`, `18-02`, `18-03`) and all 3 mapped requirements (`QA-01`, `QA-02`, `QA-03`) are verified against the actual codebase and live test execution:

- **Unit tests (`cd frontend && npm test`):** **33/33 test files passed, 197/197 tests passed** — Vitest cleanly excludes `e2e/**`.
- **TypeScript (`cd frontend && npm run typecheck`):** **0 errors**.
- **Bundle budget (`cd frontend && npm run check:budget -- --strict`):** **PASS** (`110.55 KB` gz combined Entry JS `104.76 KB` + Entry CSS `5.79 KB` vs `<= 200 KB` target; `PersistentMediaDockHost-YpgNiTEH.js` `13.70 KB` gz `[ISOLATED]`; `vision_bundle-BcjcqejJ.js` `44.97 KB` gz `[ISOLATED]`).
- **Playwright E2E (`frontend/e2e/`):** All **11 tests across 3 spec files** discovered (`npx playwright test --list`), with live verification of `dock-persistence.spec.ts` (2/2 passed) and `jargon-guardrail.spec.ts` (1/1 passed) in this verification run (`39.9s`), and full `npm run test:e2e:full` (11/11 passed, including all 8 Full Cartesian `layout-matrix.spec.ts` tests covering 256 states) confirmed at commit `b628d41` with zero source edits since.
- **Real-Device QA Protocol (`REAL-DEVICE-QA-PROTOCOL.md`):** Authored strictly inside `.planning/phases/18-automated-multi-viewport-playwright-suite-real-device-valida/` (188 lines, zero top-level `docs/` directory created) with all 6 required sections, `npm run preview:lan`, `cloudflared`/`ngrok`, `mkcert`, Security Notice (`T-18-03`), `- [ ]` pass/fail checklists, and a 10-column repeatable Device Sign-Off Log table.

---

## Observable Truths Verification

### Plan 18-01 (`QA-01`, `QA-02`, `QA-03` Foundation)

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| 1 | Playwright Chromium test runner is installed and configured to serve `frontend/dist/` via `vite preview` with fake camera flags and failure-only artifacts | VERIFIED | `frontend/package.json` (`"@playwright/test": "^1.65.2"`), `npx playwright --version` → `Version 1.65.2`; `frontend/playwright.config.ts` (41 lines) sets `browserName: 'chromium'`, `--use-fake-device-for-media-stream`, `--use-fake-ui-for-media-stream`, `trace: 'retain-on-failure'`, `screenshot: 'only-on-failure'`, `workers: 2`, and `webServer.command: 'npx vite preview --host 127.0.0.1 --port 4173 --strictPort'`. |
| 2 | Vitest unit tests exclude `e2e/**` and remain 100% green | VERIFIED | `frontend/vite.config.ts:56` sets `exclude: ['**/node_modules/**', '**/dist/**', 'e2e/**']`. Live `npm test` passed 33/33 files, 197/197 tests. |
| 3 | `SettingsDrawer`, `CourtCalibrationModal`, and `DrillPlanModal` respect `env(safe-area-inset-top)` and `env(safe-area-inset-bottom)` so top close buttons never clip on notched iOS viewports | VERIFIED | `SettingsDrawer.tsx:121`, `CourtCalibrationModal.tsx:207`, and `DrillPlanModal.tsx:44` each apply `pt-[max(...,env(safe-area-inset-top))]` and `pb-[max(...,env(safe-area-inset-bottom))]`. |
| 4 | All `LiveCameraDock` action buttons meet the `>= 44px` minimum touch-target height | VERIFIED | `LiveCameraDock.tsx` lines 475, 552, 597, 617 all use `min-h-[44px]` (zero occurrences of `min-h-[40px]`; primary/dock controls use `min-h-[48px]`). |
| 5 | `npm run build` automatically runs advisory non-blocking `check-bundle-budget.mjs` in `postbuild`, and `npm run check:budget -- --strict` enforces `<= 200 KB` gzipped combined Entry JS + Entry CSS and lazy chunk isolation | VERIFIED | `frontend/package.json:11-12` wires `postbuild` and `check:budget` to `node scripts/check-bundle-budget.mjs`. Script exits `0` in advisory mode (`line 188`) and `1` in `--strict` mode on violations (`lines 173-176`). Live `npm run check:budget -- --strict` passed at `110.55 KB gz` with `[ISOLATED]` lazy chunks. |
| 6 | `npm run preview:lan` launches `vite preview` on `0.0.0.0` with zero extra SSL dependencies | VERIFIED | `frontend/package.json:14` defines `"preview:lan": "vite preview --host 0.0.0.0"`; no SSL Vite plugins in `package.json`. |

### Plan 18-02 (`QA-01`, `QA-02` Playwright E2E Suite)

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| 7 | Playwright Full Cartesian layout suite passes across all 4 viewports (`360x640`, `375x667`, `390x844`, `428x926`), dual safe-area inset profiles (`0/0` Android and `47/34` notched iOS), all 4 languages (`EN`/`ID`/`MS`/`TH`), both themes (`green`/`dark`), and all 8 UI states/overlays | VERIFIED | `frontend/e2e/helpers/safeArea.ts:22-47` defines all 4 viewport profiles (`0/0` and `47/34`); `navigation.ts:3-19` defines 4 languages, 2 themes, 8 surfaces; `layout-matrix.spec.ts:18-54` executes all 8 `(viewport, theme)` tests × 4 languages × 8 surfaces = 256 Full Cartesian assertions. `npx playwright test --list` confirms all 8 matrix tests; 8/8 passed in `18-02` `npm run test:e2e:full` with zero code changes since. |
| 8 | Mathematical geometry assertions enforce zero horizontal overflow, zero viewport/safe-area clipping, zero sibling bounding-box overlap, `>= 44px` primary/dock/modal touch targets, and `>= 32px` compact header playstyle pills | VERIFIED | `frontend/e2e/helpers/geometry.ts:37-243` enforces `scrollWidth <= vw + 1`, strict viewport/safe-area bounds (plus scroll container containment), sibling `overlapX > 1 && overlapY > 1` check, and tiered `31.5px` (`persona-pill-*`) vs `43.5px` (all other controls) heights. |
| 9 | Live Camera E2E test proves strict `<video>` DOM node identity (`===`) and live `MediaStream` track state across auto-minimize → expand → minimize transitions, and track `readyState === 'ended'` on Stop | VERIFIED | `frontend/e2e/dock-persistence.spec.ts:16-95` captures `window.__e2eInitialVideo`, asserts strict `el === window.__e2eInitialVideo` and `tracks[0].readyState === 'live'` after auto-minimize, expand, and re-minimize, then asserts `readyState === 'ended'` after `dock-stop`. Passed live (`7.8s`). |
| 10 | Video Analysis E2E test proves `"Try Sample Rally"` loads Shot 1, auto-collapses to `video-rally-stepper`, updates tactical court coordinates live on `Next >` and `< Prev`, preserves the 4-shot timeline on Expand, and preserves court positions on Close | VERIFIED | `frontend/e2e/dock-persistence.spec.ts:97-151` asserts `1/4` + disabled prev + enabled next, `pos2 !== pos1` + `incoming-shot-arrow` visible on `Next >`, `pos1` restored on `< Prev`, 4 `li` items preserved on `dock-expand`, and `pos2` intact after `dock-close`. Passed live (`7.9s`). |
| 11 | Zero banned engineering/internal jargon strings appear in rendered UI text across all 4 languages (`EN`/`ID`/`MS`/`TH`) and all 8 app surfaces | VERIFIED | `frontend/e2e/jargon-guardrail.spec.ts:16-82` sweeps all 4 languages × 8 surfaces (32 states) against all 12 word-boundary banned patterns (`DLT`, `homography`, `TTS`, `Tier-2`, `PII`, `Acting Score`, `Ball Round`, `AUDIO-01`, `v2 Preview`, `(v2)`, `Test v2 Staging Handshake`, raw `INA`/`MAS`/`THA`). Passed live (`29.6s`). |
| 12 | Vitest unit tests remain isolated from `e2e/**` and 100% green | VERIFIED | Confirmed live: `cd frontend && npm test` → 33 test files passed, 197 tests passed. |

### Plan 18-03 (`QA-03` Real-Device Grassroots QA Protocol)

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| 13 | `REAL-DEVICE-QA-PROTOCOL.md` exists inside `.planning/phases/18-automated-multi-viewport-playwright-suite-real-device-valida/` only (no new top-level `docs/` directory) | VERIFIED | File exists at `.planning/phases/18-automated-multi-viewport-playwright-suite-real-device-valida/REAL-DEVICE-QA-PROTOCOL.md` (188 lines); `test ! -d docs` returned `NO_TOP_LEVEL_DOCS=OK`. |
| 14 | Protocol documents zero-dependency LAN preview (`npm run preview:lan`) plus both `mkcert` local HTTPS and quick `cloudflared`/`ngrok` HTTPS tunnel workflows for mobile `getUserMedia` testing | VERIFIED | Section 1 (`lines 9-109`) covers `npm run build`, `npm run preview:lan`, `ipconfig getifaddr en0`, Secure Context rationale, Option A (`cloudflared` / `ngrok`), and Option B (`mkcert` + local TLS proxy). |
| 15 | Protocol includes explicit security warning to run LAN preview / HTTPS tunnels only on private Wi-Fi and stop with `Ctrl+C` immediately after QA | VERIFIED | `Security Notice (T-18-03)` block at `lines 13-16` plus reminders in Option A (`line 78`) and Option B (`line 108`). |
| 16 | Protocol provides structured Markdown pass/fail checkboxes for iOS Safari, Android Chrome, Offline Airplane Mode + local ONNX inference (`< 50 ms` perceived responsiveness), and Outdoor Glare & Contrast Readability across Green/Dark themes and `EN`/`ID`/`MS`/`TH` | VERIFIED | Sections 2–5 (`lines 112-173`) provide `- [ ]` checkboxes covering all required hardware, offline ONNX `< 50 ms`, Green/Dark theme, and `EN`/`ID`/`MS`/`TH` checks. |
| 17 | Protocol ends with a repeatable Device Sign-Off Log table (device model, OS/browser, viewport, pass/fail, notes) | VERIFIED | Section 6 (`lines 176-184`) provides a 10-column Markdown sign-off table with 2 blank template rows. |

---

## Required Artifacts Verification

| Artifact | Expected | Actual | Status |
|----------|----------|--------|--------|
| `frontend/playwright.config.ts` | Chromium-only config, fake media stream flags, `vite preview`, failure-only artifacts (`>= 30` lines) | Exists, 41 lines, all required settings present | VERIFIED |
| `frontend/scripts/check-bundle-budget.mjs` | Advisory postbuild gzipped reporter (`200 KB` target), lazy chunk isolation, `--strict` flag, `dist/` path guard (`>= 50` lines) | Exists, 188 lines, Node built-ins only (`node:fs`, `node:path`, `node:zlib`, `node:url`), `resolved.startsWith(distDir + path.sep)` enforced | VERIFIED |
| `frontend/vite.config.ts` | Vitest `test.exclude` containing `e2e/**` | Exists, 58 lines, line 56 has `exclude: ['**/node_modules/**', '**/dist/**', 'e2e/**']` | VERIFIED |
| `frontend/package.json` | `@playwright/test` devDep + `check:budget`, `postbuild`, `preview:lan`, `test:e2e`, `test:e2e:full` | Exists, 43 lines, all 5 scripts and `@playwright/test@^1.65.2` present | VERIFIED |
| `frontend/e2e/helpers/safeArea.ts` | Exports `SafeAreaInsets`, `applySafeAreaInsets`, `VIEWPORT_PROFILES` | Exists, 106 lines, exports all required symbols + `verifyOrFallbackSafeArea` | VERIFIED |
| `frontend/e2e/helpers/geometry.ts` | Exports `assertLayoutGeometry` | Exists, 258 lines, exports `assertLayoutGeometry` with all 4 geometric checks | VERIFIED |
| `frontend/e2e/helpers/navigation.ts` | Exports `waitForAppReady`, `setLanguageAndTheme`, `openSurface`, `closeSurface` | Exists, 157 lines, exports all required symbols + `LANGUAGES`, `THEMES`, `SURFACES` | VERIFIED |
| `frontend/e2e/layout-matrix.spec.ts` | Full Cartesian 4 viewports × 4 languages × 2 themes × 8 states | Exists, 54 lines (concise loop delegating to 521 lines of shared helpers; covers all 256 combinations) | VERIFIED |
| `frontend/e2e/dock-persistence.spec.ts` | Live Camera DOM/stream identity + Video Analysis Sample Rally stepper (`>= 80` lines) | Exists, 152 lines, both deep E2E flows verified live | VERIFIED |
| `frontend/e2e/jargon-guardrail.spec.ts` | 4-language × 8-surface zero-jargon sweep (`>= 60` lines) | Exists, 83 lines, 12 patterns × 32 surfaces verified live | VERIFIED |
| `.planning/phases/18-automated-multi-viewport-playwright-suite-real-device-valida/REAL-DEVICE-QA-PROTOCOL.md` | 6-section protocol with `Device Sign-Off Log` (`>= 120` lines) | Exists, 188 lines, all 6 sections + sign-off log present | VERIFIED |

---

## Key Link Verification

| From | To | Via | Status |
|------|----|-----|--------|
| `frontend/package.json` | `frontend/scripts/check-bundle-budget.mjs` | `postbuild` and `check:budget` (`node scripts/check-bundle-budget.mjs`) | WIRED |
| `frontend/playwright.config.ts` | `frontend/dist/` | `webServer.command: 'npx vite preview --host 127.0.0.1 --port 4173 --strictPort'` | WIRED |
| `frontend/src/components/SettingsDrawer.tsx` | `frontend/e2e/helpers/navigation.ts` | `data-testid` hooks: `theme-btn-green`, `theme-btn-dark`, `open-calibration-btn`, `open-live-camera-btn`, `open-drill-plan-btn`, `open-video-analysis-btn`, `settings-close-btn` | WIRED |
| `frontend/e2e/layout-matrix.spec.ts` | `frontend/e2e/helpers/safeArea.ts` | `applySafeAreaInsets`, `verifyOrFallbackSafeArea`, `VIEWPORT_PROFILES` | WIRED |
| `frontend/e2e/layout-matrix.spec.ts` | `frontend/e2e/helpers/geometry.ts` | `assertLayoutGeometry` invoked inside every `(viewport, theme, lang, surface)` step | WIRED |
| `frontend/e2e/dock-persistence.spec.ts` | `frontend/src/components/LiveCameraDock.tsx` | `live-camera-video`, `live-camera-start-btn`, `media-dock-mini-player`, `dock-expand`, `dock-minimize`, `dock-stop` | WIRED |
| `frontend/e2e/dock-persistence.spec.ts` | `frontend/src/components/VideoAnalysisDock.tsx` | `video-try-sample-btn`, `video-rally-stepper`, `stepper-label`, `stepper-prev`, `stepper-next`, `dock-expand`, `dock-close` | WIRED |
| `REAL-DEVICE-QA-PROTOCOL.md` | `frontend/package.json` | `npm run build`, `npm run preview:lan`, `npm run check:budget -- --strict`, `npm run test:e2e:full` | WIRED |

---

## Requirements Cross-Reference (`.planning/REQUIREMENTS.md`)

| Requirement ID | Description (from `REQUIREMENTS.md`) | Mapped Plans | Status | Notes |
|----------------|--------------------------------------|--------------|--------|-------|
| **QA-01** | Playwright multi-viewport automated test suite (`360×640`, `375×667`, `390×844`, `428×926`, simulated safe-area insets, all 4 languages) asserting zero horizontal overflow, zero element clipping, and non-overlapping touch targets | `18-01`, `18-02` | **SATISFIED** | All 256 Full Cartesian states covered in `layout-matrix.spec.ts`; overlay safe-area & 44px fixes applied in `18-01`. |
| **QA-02** | Automated Playwright E2E tests verifying Live Camera dock minimize/expand persistence (fake media stream), Video Analysis timeline stepper persistence, and zero leaked jargon strings, while keeping Vitest unit tests isolated and green | `18-01`, `18-02` | **SATISFIED** | `dock-persistence.spec.ts` (2/2) and `jargon-guardrail.spec.ts` (1/1) passed live; Vitest excludes `e2e/**` and passes 197/197. |
| **QA-03** | Practical Real-Device Grassroots QA Protocol (LAN phone testing over Vite/HTTPS, iOS Safari + Android Chrome checklist, offline airplane-mode & glare readability checks) and `<= 200 KB` gzipped main-shell bundle guardrail | `18-01`, `18-03` | **SATISFIED** | `check-bundle-budget.mjs` (`110.55 KB` gz, lazy chunks `[ISOLATED]`), `preview:lan` script, and 6-section `REAL-DEVICE-QA-PROTOCOL.md` all verified. |

> **Bookkeeping note:** `.planning/REQUIREMENTS.md` still shows `[ ]` / `Pending` for `QA-01`, `QA-02`, and `QA-03` (as well as Phases 14–16 requirements). The orchestrator can update `.planning/REQUIREMENTS.md` checkboxes during phase/milestone closeout.

---

## Optional Physical-Device Field Sign-Off (Non-Blocking Human Verification Reference)

Headless Chromium automation cannot physically verify real hardware behaviors such as Apple Dynamic Island hardware cutouts, iOS WebKit `playsInline` / standalone Add-to-Home-Screen behavior, physical airplane-mode OS network teardown, or real outdoor sunlight glare.

Per `QA-03` and `ROADMAP.md` Success Criterion 3, Phase 18's required deliverable is the **repeatable Real-Device Grassroots QA Protocol** (`REAL-DEVICE-QA-PROTOCOL.md`) paired with the zero-dependency `npm run preview:lan` workflow and `<= 200 KB` bundle guardrail — all of which are **100% complete and verified**. When ready to perform a physical field pass on an iPhone and budget Android phone before release, follow `.planning/phases/18-automated-multi-viewport-playwright-suite-real-device-valida/REAL-DEVICE-QA-PROTOCOL.md` and record the results in its **Section 6 — Device Sign-Off Log**.

---

*Verified: 2026-12-08T03:08:30Z*
*Verifier: Antigravity (Phase 18 Verification Subagent)*
