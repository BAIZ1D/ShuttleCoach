---
phase: 06-in-browser-onnx-web-integration-offline-caching
plan: 02
subsystem: pwa
tags: [vite-plugin-pwa, workbox, service-worker, offline-caching, wasm, react, vitest]
requires:
  - phase: 06-in-browser-onnx-web-integration-offline-caching
    provides: "Dedicated onnxWorker.ts, OnnxTacticalPredictor, and useTacticalBoard engineStatus/latencyMs"
provides:
  - "Deterministic prebuild asset sync script (sync-assets.mjs) for models/onnx/* and ort-wasm-simd-threaded.{wasm,mjs}"
  - "Workbox generateSW offline precaching (dist/sw.js, dist/manifest.webmanifest) with autoUpdate and standalone PWA icons"
  - "4-state Offline Ready lifecycle hook (useOfflineStatus.ts) and UI indicators across TopCornerControls, SettingsDrawer, and CoachingPeekBar"
affects: [06-03-offline-status-telemetry-ui, 07-e2e-verification]
tech-stack:
  added: [vite-plugin-pwa@^2.0.0]
  patterns: [prebuild-asset-sync, workbox-generatesw-precache, four-state-offline-lifecycle, tdd-red-green]
key-files:
  created:
    - frontend/scripts/sync-assets.mjs
    - frontend/src/vite-env.d.ts
    - frontend/src/utils/pwaRegister.ts
    - frontend/src/hooks/useOfflineStatus.ts
    - frontend/public/icons/icon-192.svg
    - frontend/public/icons/icon-512.svg
    - frontend/src/components/TopCornerControls.test.tsx
  modified:
    - frontend/package.json
    - frontend/package-lock.json
    - frontend/.gitignore
    - frontend/vite.config.ts
    - frontend/index.html
    - frontend/src/test/setup.ts
    - frontend/src/components/TopCornerControls.tsx
    - frontend/src/components/SettingsDrawer.tsx
    - frontend/src/components/SettingsDrawer.test.tsx
    - frontend/src/components/CoachingPeekBar.tsx
    - frontend/src/components/CoachingPeekBar.test.tsx
    - frontend/src/App.tsx
decisions:
  - "Increased Workbox maximumFileSizeToCacheInBytes to 20 MiB and added globIgnores for unused ort-wasm-simd-threaded.jsep-*.wasm (29.5 MB) so the active 14.5 MB ort-wasm-simd-threaded.wasm and 3.82 MB ONNX models precache cleanly"
  - "Scoped sync-assets.mjs to copy ort-wasm-simd-threaded.{wasm,mjs} into public/ort/ (gitignored) instead of all ~92 MB of JSEP/Asyncify/JSPI variants"
  - "Centralized 4-state labels and Tailwind styles in OFFLINE_STATUS_META inside useOfflineStatus.ts to keep TopCornerControls, SettingsDrawer, and CoachingPeekBar consistent"
metrics:
  duration: "~6 min"
  completed: "2026-11-17"
---

# Phase 06 Plan 02: Asset Sync, Workbox PWA Precaching & 4-State Offline UI Summary

**Configured deterministic `sync-assets.mjs` prebuild syncing for ONNX models and Wasm runtime, `vite-plugin-pwa` (`generateSW`, `autoUpdate`) offline precaching (`dist/sw.js` + `dist/manifest.webmanifest`), and the 4-state `Offline Ready` + `XX ms` latency UI across `TopCornerControls`, `SettingsDrawer`, and `CoachingPeekBar`.**

## Performance

- **Duration:** ~6 min
- **Completed:** 2026-11-17
- **Tasks:** 3 / 3
- **Files created/modified:** 19

## Accomplishments

1. **Task 1 (`2b2c82a`) — Package Legitimacy Gate & Install:** Installed `vite-plugin-pwa@^2.0.0` in `frontend/package.json` `devDependencies` after user approval.
2. **Task 2 (`1b5c6e8`) — Asset Sync Prebuild, PWA Icons & Workbox Caching:**
   - Created `frontend/scripts/sync-assets.mjs` and wired `sync-models` / `prebuild` scripts in `frontend/package.json` to copy `models/onnx/{stroke_classifier.onnx,landing_mlp.onnx,win_predictor.onnx,manifest.json}` to `public/models/` and `ort-wasm-simd-threaded.{wasm,mjs}` to `public/ort/` (gitignored in `frontend/.gitignore`).
   - Added standalone SVG icons (`public/icons/icon-192.svg`, `public/icons/icon-512.svg`) and `theme-color` / icon links in `frontend/index.html`.
   - Configured `VitePWA` (`registerType: 'autoUpdate'`, standalone manifest, Workbox `generateSW`) in `frontend/vite.config.ts`.
   - Added `frontend/src/vite-env.d.ts`, `frontend/src/utils/pwaRegister.ts`, and `virtual:pwa-register` mock in `frontend/src/test/setup.ts`.
3. **Task 3 (`f09079d` RED, `c8bed28` GREEN) — 4-State Offline Ready Indicator & Latency Readout:**
   - Created `frontend/src/hooks/useOfflineStatus.ts` combining `engineStatus`, `registerAppSW` (`onOfflineReady`, `onNeedRefresh`), `caches.keys()`, and `navigator.onLine` into `Warming AI…`, `Offline Ready`, `Offline Mode`, and `Preview Engine`.
   - Updated `TopCornerControls.tsx` (`data-testid="status-dot"`), `SettingsDrawer.tsx` (`data-testid="engine-status-pill"`, `data-testid="settings-latency-pill"`, `data-testid="sw-update-banner"`), `CoachingPeekBar.tsx` (expanded `data-testid="inference-latency-pill"`), and `App.tsx`.
   - Added `TopCornerControls.test.tsx` and updated `SettingsDrawer.test.tsx` and `CoachingPeekBar.test.tsx`.

## Verification Results

- `cd frontend && npx tsc --noEmit`: **PASSED** (0 errors)
- `cd frontend && npx vitest run`: **PASSED** (11 test files, 50 tests passed)
- `cd frontend && npm run build`: **PASSED** (`dist/sw.js` and `dist/manifest.webmanifest` generated; 22 precache entries, `19164.85 KiB`; main-shell gzipped size = **93,615 bytes** `<= 204,800` bytes)
- `public/models/` and `public/ort/` synced and verified on disk.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] Adjusted Workbox file size limit & globIgnores for `onnxruntime-web@1.31.1` Wasm binary**
- **Found during:** Task 2 (`npm run build`)
- **Issue:** `ort-wasm-simd-threaded.wasm` in `onnxruntime-web@1.31.1` is 14.5 MB (`14,500.8 KB`) and `onnxruntime-web` also triggers a 29.5 MB `assets/ort-wasm-simd-threaded.jsep-*.wasm` Vite asset emission, causing Workbox `generateSW` to fail under the 10 MB limit.
- **Fix:** Scoped `sync-assets.mjs` to copy only `ort-wasm-simd-threaded.{wasm,mjs}`, set `workbox.maximumFileSizeToCacheInBytes: 20 * 1024 * 1024`, and added `globIgnores: ['**/ort-wasm-simd-threaded.jsep-*.wasm']` in `frontend/vite.config.ts`. Also gitignored `public/models/` and `public/ort/` in `frontend/.gitignore`.
- **Files modified:** `frontend/scripts/sync-assets.mjs`, `frontend/vite.config.ts`, `frontend/.gitignore`
- **Commit:** `1b5c6e8`

## Known Stubs

None.

## Self-Check: PASSED

- Created files verified on disk (`sync-assets.mjs`, `vite-env.d.ts`, `pwaRegister.ts`, `useOfflineStatus.ts`, `icon-192.svg`, `icon-512.svg`, `TopCornerControls.test.tsx`, `dist/sw.js`, `dist/manifest.webmanifest`).
- Task commits verified in git log (`2b2c82a`, `1b5c6e8`, `f09079d`, `c8bed28`).
