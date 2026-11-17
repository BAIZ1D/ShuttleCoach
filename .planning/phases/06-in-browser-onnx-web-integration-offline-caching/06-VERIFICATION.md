---
phase: 06-in-browser-onnx-web-integration-offline-caching
verified: 2026-11-17T03:46:00Z
status: human_needed
score: 4/4 roadmap truths verified (1 manual browser check pending)
human_verification:
  - test: "Real browser Wasm < 50ms inference + Airplane Mode offline execution"
    expected: "App loads, transitions from 'Warming AI…' to 'Offline Ready', Service Worker caches all 22 precache entries (.onnx, .wasm, .mjs, shell), and dragging pucks in DevTools Offline mode updates tactical recommendations with < 50ms latency pill and zero network errors."
    why_human: "jsdom unit tests cannot execute real WebAssembly ONNX Runtime sessions, measure real mobile/browser Wasm latency (<50ms), or test Service Worker CacheStorage in Airplane Mode."
---

# Phase 6: In-Browser ONNX Web Integration & Offline Caching Verification Report

**Phase Goal:** Connect in-browser `onnxruntime-web` Wasm inference to the court state manager and implement Workbox Service Worker caching for 100% offline usage.
**Verified:** 2026-11-17T03:46:00Z
**Status:** `human_needed`
**Re-verification:** No — initial verification

## Goal Achievement

### Observable Truths (ROADMAP.md & PLAN must-haves)

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| 1 | Tactical recommendations execute entirely in-browser via `onnxruntime-web` Wasm inside a dedicated Web Worker with zero external network requests | ✓ VERIFIED | `frontend/src/engine/onnxWorker.ts` configures `ort.env.wasm.wasmPaths = '/ort/'`, `numThreads = 1`, `simd = true`, `proxy = false` and loads `/models/*.onnx` locally; `rg -n "onnxruntime-web" frontend/src/` shows only `onnxWorker.ts`. |
| 2 | Inference latency remains strictly under 50ms on mobile viewports & rapid `pointermove` updates coalesce via latest-wins queue | ? HUMAN / ✓ UNIT-VERIFIED | `OnnxTacticalPredictor` (`frontend/src/engine/onnxPredictor.ts`) implements 1-in-flight + 1-pending latest-wins coalescing + `latencyMs` telemetry (verified in `onnxPredictor.test.ts`); real browser Wasm `< 50ms` timing requires human browser check. |
| 3 | Workbox Service Worker pre-caches all PWA assets and model weights, enabling full operation in Airplane Mode | ✓ VERIFIED (build) / ? HUMAN (runtime) | `npm run build` runs `sync-assets.mjs` and emits `dist/sw.js` with 22 precache entries (`19164.85 KiB`) including `models/{stroke_classifier,landing_mlp,win_predictor}.onnx`, `ort/ort-wasm-simd-threaded.{wasm,mjs}`, and `manifest.webmanifest`. Main-thread shell gzipped size is `93,615` bytes (`<= 204,800` bytes). |
| 4 | UI displays an explicit 4-state `"Offline Ready"` badge and `XX ms` latency readout reflecting network and cache status | ✓ VERIFIED | `useOfflineStatus.ts` derives `Warming AI…` / `Offline Ready` / `Offline Mode` / `Preview Engine`; wired in `App.tsx` to `TopCornerControls.tsx` (`status-dot`), `SettingsDrawer.tsx` (`engine-status-pill`, `settings-latency-pill`, `sw-update-banner`), and `CoachingPeekBar.tsx` (`inference-latency-pill`). |

**Score:** 4/4 truths structurally & programmatically verified (real-browser Wasm + Airplane Mode runtime check routed to Human Verification).

### Required Artifacts

| Artifact | Expected | Status | Details |
|----------|----------|--------|---------|
| `frontend/src/engine/onnxFeatures.ts` | Pure TS tensor builders (`17`, `10+4`, `25`), ASVS V5 clamping, policy post-processing | ✓ VERIFIED | Exists (453 lines), zero `onnxruntime-web` imports, exports all required builders & `buildTacticalRecommendation`. |
| `frontend/src/engine/onnxFeatures.test.ts` | Parity & clamping unit tests | ✓ VERIFIED | 9/9 tests passed in Vitest. |
| `frontend/src/engine/onnxWorker.ts` | Dedicated single-threaded Wasm Web Worker | ✓ VERIFIED | Sole importer of `onnxruntime-web`; self-hosted `/ort/` and `/models/`. |
| `frontend/src/engine/onnxPredictor.ts` | Coalescing `OnnxTacticalPredictor` + `MockTacticalPredictor` fallback | ✓ VERIFIED | Latest-wins 1-in-flight + 1-pending queue, `EngineStatus` subscription, `lastLatencyMs`. |
| `frontend/src/engine/onnxPredictor.test.ts` | Worker coalescing & fallback tests | ✓ VERIFIED | 4/4 tests passed in Vitest. |
| `frontend/src/hooks/useTacticalBoard.ts` | Court state hook wired to `onnxPredictor` | ✓ VERIFIED | Exposes `engineStatus`, `latencyMs`, and auto-repredicts on `READY`. |
| `frontend/scripts/sync-assets.mjs` | Deterministic prebuild asset sync | ✓ VERIFIED | Copies 4 model files to `public/models/` and 2 ORT files to `public/ort/`. |
| `frontend/vite.config.ts` | `VitePWA` (`generateSW`, `autoUpdate`, standalone manifest) | ✓ VERIFIED | Configures `maximumFileSizeToCacheInBytes: 20 * 1024 * 1024` and `globIgnores` for unused JSEP Wasm. |
| `frontend/src/hooks/useOfflineStatus.ts` | 4-state lifecycle hook + SW registration | ✓ VERIFIED | Combines `engineStatus`, `registerAppSW`, `caches.keys()`, and `navigator.onLine`. |
| `frontend/src/components/TopCornerControls.tsx` | Subtle status indicator dot | ✓ VERIFIED | Renders `data-testid="status-dot"` with `OFFLINE_STATUS_META`. |
| `frontend/src/components/SettingsDrawer.tsx` | 4-state pill, latency pill, non-blocking update banner | ✓ VERIFIED | Renders `engine-status-pill`, `settings-latency-pill`, and update banner via React JSX. |
| `frontend/src/components/CoachingPeekBar.tsx` | Compact `XX ms` latency pill & status badge in expanded drawer | ✓ VERIFIED | Renders `inference-latency-pill` inside expanded drawer. |

### Key Link Verification

| From | To | Via | Status | Details |
|------|----|-----|--------|---------|
| `frontend/src/hooks/useTacticalBoard.ts` | `frontend/src/engine/onnxPredictor.ts` | `onnxPredictor` & `subscribeStatus` | ✓ WIRED | Verified by `gsd-sdk query verify.key-links` and direct inspection. |
| `frontend/src/engine/onnxPredictor.ts` | `frontend/src/engine/onnxWorker.ts` | `new Worker(new URL('./onnxWorker.ts', import.meta.url), { type: 'module' })` | ✓ WIRED | Verified by `gsd-sdk query verify.key-links`. |
| `frontend/src/engine/onnxWorker.ts` | `frontend/src/engine/onnxFeatures.ts` | Tensor & post-processor imports | ✓ WIRED | Verified by `gsd-sdk query verify.key-links`. |
| `frontend/package.json` | `frontend/scripts/sync-assets.mjs` | `"sync-models": "node scripts/sync-assets.mjs"` & `"prebuild": "npm run sync-models"` | ✓ WIRED | Confirmed directly in `frontend/package.json` and `npm run build` execution. |
| `frontend/src/App.tsx` | `frontend/src/hooks/useOfflineStatus.ts` | `useOfflineStatus(board.engineStatus)` | ✓ WIRED | Verified by `gsd-sdk query verify.key-links` and `App.tsx` inspection. |
| `frontend/src/utils/pwaRegister.ts` | `virtual:pwa-register` | `registerSW({ immediate: true, ... })` | ✓ WIRED | Verified by `gsd-sdk query verify.key-links`. |

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
|----------|---------|--------|--------|
| TypeScript typecheck | `cd frontend && npx tsc --noEmit` | 0 errors | ✓ PASS |
| Full Vitest suite | `cd frontend && npx vitest run` | 11 test files, 50/50 tests passed | ✓ PASS |
| Production build & SW generation | `cd frontend && npm run build` | `dist/sw.js` (22 precache entries, `19164.85 KiB`), `dist/manifest.webmanifest` | ✓ PASS |
| Main-shell gzipped budget (`<= 204,800` B) | Node gzip check on `dist/index.html` + main JS/CSS | `93,615` bytes (`45.7%` of budget) | ✓ PASS |
| `dist/sw.js` `.onnx` & `.wasm` precache check | Node regex check on `dist/sw.js` | Includes `stroke_classifier.onnx`, `landing_mlp.onnx`, `win_predictor.onnx`, `ort-wasm-simd-threaded.wasm`, `ort-wasm-simd-threaded.mjs`, `manifest.webmanifest` | ✓ PASS |
| `onnxruntime-web` worker isolation | `rg -n "onnxruntime-web" frontend/src/` | Only `frontend/src/engine/onnxWorker.ts:1` | ✓ PASS |

### Requirements Coverage

| Requirement | Source Plan | Description | Status | Evidence |
|-------------|-------------|-------------|--------|----------|
| OFFLINE-01 | 06-01-PLAN.md | Client-side in-browser inference using `onnxruntime-web` via WebAssembly | ✓ SATISFIED | `onnxWorker.ts` + `onnxPredictor.ts` + `onnxFeatures.ts` |
| OFFLINE-02 | 06-01-PLAN.md | Sub-50ms inference latency for real-time recommendation updates | ? HUMAN NEEDED | Coalescing queue & `latencyMs` telemetry implemented and unit-tested; real browser Wasm `< 50ms` timing needs manual verification |
| OFFLINE-03 | 06-02-PLAN.md | PWA manifest and Workbox Service Worker caching all static assets and ONNX weights for 100% offline usage | ✓ SATISFIED (build) / ? HUMAN (Airplane Mode) | `dist/sw.js` precaches all 22 entries (`93,615` B main shell gzipped) |
| OFFLINE-04 | 06-02-PLAN.md | Visual connectivity and "Offline Ready" status indicator badge in UI | ✓ SATISFIED | 4-state indicator in `TopCornerControls`, `SettingsDrawer`, and `CoachingPeekBar` |

### Anti-Patterns Found

None. `/usr/bin/grep -rn -E "TBD|FIXME|XXX|TODO|HACK|PLACEHOLDER|dangerouslySetInnerHTML"` across all Phase 06 source files returned 0 matches.

### Human Verification Required

### 1. Real Browser Wasm `< 50ms` Inference & Airplane Mode Offline Execution

**Test:** Run `cd frontend && npm run build && npm run preview`, open the preview URL in Chrome/Edge DevTools, wait for the status indicator to transition from `Warming AI…` to `Offline Ready`, inspect Application -> Service Workers & Cache Storage (`workbox-precache`), then toggle Network -> Offline and drag the player/opponent pucks on the court.
**Expected:** Recommendations update smoothly with the `XX ms` latency pill in `CoachingPeekBar` / `SettingsDrawer` reporting `< 50 ms`, status badge showing `Offline Mode`, and zero failed network requests.
**Why human:** `jsdom` does not execute WebAssembly ONNX Runtime sessions or Service Worker CacheStorage.

---

_Verified: 2026-11-17T03:46:00Z_
_Verifier: Antigravity (gsd-verifier)_
