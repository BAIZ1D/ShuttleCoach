# Phase 8: System Verification & Consolidated UAT Report

**Date:** 2026-11-17
**Phase:** `08-system-verification-uat-un-sdg-impact-report`
**Plan:** `08-01`
**Requirements:** `EVAL-01`, `EVAL-02`

---

## 1. Automated End-to-End Verification Results

### 1.1 Python Backend & ML Suite (`.venv/bin/pytest -q`)

Executed from repository root across `tests/test_data_pipeline.py`, `tests/test_models.py`, `tests/test_onnx_export.py`, `tests/test_api.py`, and `tests/verify_phase1_specs.py`:

```text
78 passed, 1 warning in 13.17s
```

- **Status:** PASSED (0 failures, 0 skipped)
- **Observed Warning:** `StarletteDeprecationWarning` from `fastapi/testclient.py` (`httpx` / `httpx2` deprecation notice).

### 1.2 Frontend TypeScript, Vitest & Production PWA Build

Executed in `frontend/`:

1. **TypeScript Check (`npx tsc --noEmit`):** Exited `0` (0 type errors).
2. **Vitest Unit & Component Suite (`npx vitest run`):**

```text
Test Files  12 passed (12)
     Tests  55 passed (55)
  Duration  8.68s (transform 906ms, setup 5.76s, collect 5.58s, tests 1.49s, environment 28.00s, prepare 3.02s)
```

| Test File | Tests | Duration |
|-----------|-------|----------|
| `src/api/tier2Client.test.ts` | 4 | 77ms |
| `src/components/CourtOverlay.test.tsx` | 3 | 83ms |
| `src/components/CourtCanvas.test.tsx` | 4 | 216ms |
| `src/components/TopCornerControls.test.tsx` | 1 | 75ms |
| `src/components/CoachingPeekBar.test.tsx` | 4 | 161ms |
| `src/components/RadialStrokeWheel.test.tsx` | 5 | 202ms |
| `src/components/SettingsDrawer.test.tsx` | 4 | 584ms |
| `src/hooks/useCourtPointers.test.ts` | 5 | 49ms |
| `src/engine/mockPredictor.test.ts` | 5 | 10ms |
| `src/utils/courtGeometry.test.ts` | 7 | 5ms |
| `src/engine/onnxFeatures.test.ts` | 9 | 12ms |
| `src/engine/onnxPredictor.test.ts` | 4 | 11ms |

3. **Production PWA Build (`npm run build`):**
   - `prebuild` (`scripts/sync-assets.mjs`) synced:
     - `public/models/stroke_classifier.onnx` (`2709.3 KB`)
     - `public/models/landing_mlp.onnx` (`298.0 KB`)
     - `public/models/win_predictor.onnx` (`905.4 KB`)
     - `public/models/manifest.json` (`2.9 KB`)
     - `public/ort/ort-wasm-simd-threaded.wasm` (`14500.8 KB`)
     - `public/ort/ort-wasm-simd-threaded.mjs` (`24.2 KB`)
   - `vite build` (`vite v6.4.6`) built 1,649 modules in `5.24s`.
   - `PWA v2.0.0` (`mode: generateSW`) generated `dist/sw.js` and `dist/workbox-9c191d2f.js` precaching `22 entries (19170.19 KiB)`.

---

## 2. Main-Shell Gzipped Bundle Budget Verification (`<= 204,800` bytes)

Measured directly via `wc -c` and `gzip -c <file> | wc -c` on `frontend/dist/`:

| Asset | Raw Bytes | Gzipped Bytes | Scope |
|-------|-----------|---------------|-------|
| `frontend/dist/assets/index-7EW9CWvo.js` | 288,475 | 88,016 | Main-shell JS |
| `frontend/dist/assets/workbox-window.prod.es5-BBnX5xw4.js` | 5,748 | 2,396 | Main-shell SW registration |
| `frontend/dist/assets/index-D7fkfHrF.css` | 19,806 | 4,559 | Main-shell CSS |
| `frontend/dist/index.html` | 769 | 445 | Document shell |
| **Main-Shell Total (JS + CSS)** | **314,029** | **94,971** | **46.37% of 204,800 B budget** |
| **Main-Shell Total (incl. `index.html`)** | **314,798** | **95,416** | **46.59% of 204,800 B budget** |

- **Budget Result:** **PASSED** (`94,971` bytes JS+CSS / `95,416` bytes incl. HTML `<= 204,800` bytes / 200 KiB).
- **Excluded Off-Thread / Precached Assets:**
  - `frontend/dist/assets/onnxWorker-CoqPwzz0.js`: raw `431,225` B | gzip `119,653` B (lazy-loaded Web Worker, off main thread).
  - `frontend/dist/assets/ort-wasm-simd-threaded.jsep-Dt5UNR3U.wasm`: `29,520.97 kB` | gzip `6,967.76 kB` (Workbox precached Wasm runtime).

---

## 3. Mobile Viewport Responsiveness Audit (`360×640`, `390×844`, `428×926`)

> **Audit Scope Note:** Playwright/Chromium was not installed in this environment (`NO_PLAYWRIGHT`), so this audit is a structured static CSS/DOM & Tailwind layout inspection across `frontend/index.html`, `frontend/src/App.tsx`, and `frontend/src/components/`. No headless browser execution is claimed; live device rendering remains in Section 4.

### 3.1 Horizontal Overflow & Viewport Scaling (`360×640`, `390×844`, `428×926`)

| File / Component | Layout Mechanism | `360×640` | `390×844` | `428×926` | Status |
|------------------|------------------|-----------|-----------|-----------|--------|
| `frontend/index.html` | `viewport` meta (`width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no, viewport-fit=cover`) + `body.overflow-hidden` | Pass | Pass | Pass | Verified |
| `frontend/src/App.tsx` | `<main className="h-[100dvh] w-full overflow-hidden relative select-none flex flex-col">` + `<div className="flex-1 min-h-0 w-full pb-16 flex items-center justify-center">` | Pass | Pass | Pass | Verified |
| `CourtCanvas.tsx` | `<svg viewBox={VIEWBOX.string} preserveAspectRatio="xMidYMid meet" className="w-full h-full select-none touch-none">` with `style={{ touchAction: 'none' }}` | Pass | Pass | Pass | Verified |
| `TopCornerControls.tsx` | `fixed top-3 inset-x-3 flex items-center justify-between gap-2` (left persona pill + right 48px settings button) | Pass | Pass | Pass | Verified |
| `CoachingPeekBar.tsx` | `fixed bottom-0 inset-x-0` collapsed `h-16` (64px) peek bar; expanded `max-h-[60vh] overflow-y-auto` | Pass | Pass | Pass | Verified |
| `RadialStrokeWheel.tsx` | `wheelSize = 328` px inside `p-4` dialog (`328px` + `32px` padding = `360px` exact fit at `360px` width) | Pass (tight fit at 360px) | Pass | Pass | Verified |
| `SettingsDrawer.tsx` | `w-full max-w-sm` (`384px` cap, scales to `100%` on `360px`) with `overflow-y-auto` | Pass | Pass | Pass | Verified |

### 3.2 Touch Target Audit (`>= 48px` Minimum)

| Component | Interactive Element | Observed Sizing / Class | Meets `>= 48px`? |
|-----------|---------------------|------------------------|------------------|
| `App.tsx` | `Change Shot` & `Reset Rally` floating pills | `min-h-[48px] min-w-[48px]` | Yes |
| `CourtCanvas.tsx` | Player (`Me`), Opponent (`Opp`), and Shuttle pucks | `<circle r="48" fill="transparent" pointerEvents="all" />` (96 SVG-unit hit radius) | Yes |
| `CourtCanvas.tsx` | Near-court `Change Shot` SVG pill | `<rect width="192" height="96" fill="transparent" pointerEvents="all" />` | Yes |
| `TopCornerControls.tsx` | Settings trigger button | `min-h-[48px] min-w-[48px]` | Yes |
| `TopCornerControls.tsx` | Persona pills (`Neutral`, `INA`, `MAS`, `THA`) | `min-h-[40px]` buttons inside `min-h-[48px]` pill group | Partial (40px inner height; 48px group container) |
| `CoachingPeekBar.tsx` | Peek header expand/collapse button | `h-16 w-full` (`64px` height) | Yes |
| `RadialStrokeWheel.tsx` | 10 stroke buttons + center `Serve Start` + close button | `min-w-[48px] min-h-[48px]` | Yes |
| `SettingsDrawer.tsx` | Close button, score/round `-`/`+` steppers, `Serve Start`, `<select>`, language/theme buttons | `min-h-[48px]` (and `min-w-[48px]` on icon buttons) | Yes |
| `SettingsDrawer.tsx` | `sw-update-banner` Refresh button (conditional) | `min-h-[36px]` | Note: 36px (only shown when SW update is cached) |

---

## 4. Consolidated Manual Browser & Device UAT Checklist

Use `cd frontend && npx vite preview --port 4173` (or deployed HTTPS PWA URL) on a mobile device or Chrome DevTools Device Toolbar (`360×640`, `390×844`, `428×926`):

### 4.1 Phase 5 — Multi-Touch & Mobile Viewport Inspection
- [ ] **Viewport Fit (`360×640`, `390×844`, `428×926`):** Confirm zero horizontal scrollbar (`document.documentElement.scrollWidth <= window.innerWidth`) and full court visibility above the 64px `CoachingPeekBar`.
- [ ] **Radial Wheel at `360×640`:** Open `Change Shot`, confirm the 328px radial wheel fits cleanly without clipping or horizontal overflow.
- [ ] **Multi-Touch Dragging:** Simultaneously drag `Me` (near court) and `Opp` (far court) with two fingers; verify independent pointer tracking without page scroll or pinch-zoom.
- [ ] **High-Contrast Themes:** Toggle between `Tournament Green` and `High-Contrast Dark` in `SettingsDrawer` and verify readability.

### 4.2 Phase 6 — Real Wasm `< 50ms` Inference & Airplane Mode Offline Test
- [ ] **Cold Load & Precaching:** Load the built PWA online; verify Service Worker activates and `TopCornerControls` / `CoachingPeekBar` status indicator transitions to `Offline Ready`.
- [ ] **Airplane Mode Reload:** Enable Airplane Mode (or DevTools Network → Offline), reload the page, and confirm the app boots completely offline with all 3 `.onnx` models loaded.
- [ ] **Inference Latency (`< 50ms`):** Drag `Me` or `Opp` pucks offline and inspect the latency pill (`· XX ms`) in `CoachingPeekBar` / `SettingsDrawer`; confirm steady-state ONNX Wasm inference executes under `50ms`.
- [ ] **Multilingual Cues:** Switch `EN` / `ID` / `MS` / `TH` in `SettingsDrawer` and verify tactical cues update immediately offline.

### 4.3 Phase 7 — Optional Tier-2 FastAPI Sync Check
- [ ] **Graceful Offline Fallback:** With no Tier-2 backend running, open `SettingsDrawer` → Video Upload Staging test; verify non-blocking notice (`Offline or Tier-2 API unconfigured — core coaching remains 100% available.`).
- [ ] **Live FastAPI Sync (Optional):** Start `.venv/bin/uvicorn src.api.main:app --port 8000`, enable `telemetryOptIn`, move a puck, and verify `/api/v1/health` and `/api/v1/telemetry` respond `200 OK` without blocking local Wasm inference.
