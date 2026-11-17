# Phase 6: In-Browser ONNX Web Integration & Offline Caching - Context

**Gathered:** 2026-11-17
**Status:** Ready for planning

<domain>
## Phase Boundary

Connect in-browser `onnxruntime-web` WebAssembly inference to the Phase 5 `ITacticalPredictor` boundary and configure `vite-plugin-pwa` (Workbox) Service Worker pre-caching so the entire ShuttleCoach SEA PWA (static shell, `.wasm` runtime, and 3.82 MB `.onnx` models) executes locally under 50ms and operates 100% offline in Airplane Mode with an explicit `"Offline Ready"` status indicator.

</domain>

<decisions>
## Implementation Decisions

### ONNX Runtime Web & Worker Execution
- **D-01 (Dedicated Web Worker, Single-Threaded Wasm):** Execute `onnxruntime-web` (`ort-wasm` single-threaded Wasm) inside a dedicated Web Worker so 60fps multi-touch court dragging stays completely jank-free without requiring COOP/COEP headers.
- **D-02 (Self-Hosted Wasm & Model Assets):** Serve `.wasm` binaries (`frontend/public/ort/`) and `.onnx` models (`frontend/public/models/`) locally with zero external CDN requests so offline execution works reliably in rural schools.
- **D-03 (Latest-Wins Coalesced Inference Queue):** Coalesce rapid `pointermove` updates (16ms–32ms / latest-wins queue), dropping stale in-flight coordinates during fast drags so the final puck position always runs cleanly under `< 50ms`.
- **D-04 (Instant Mock Fallback During Warm-Up):** Keep the UI immediately interactive at cold boot using `MockTacticalPredictor` (`<100ms`), then seamlessly swap to `OnnxTacticalPredictor` once all 3 ONNX sessions are loaded (or retain fallback if Wasm initialization fails).

### Model Asset Bundling & Workbox Offline Caching
- **D-05 (`vite-plugin-pwa` `generateSW` with 10 MB Cache Limit):** Configure `vite-plugin-pwa` (`generateSW`) with `maximumFileSizeToCacheInBytes: 10 * 1024 * 1024` to pre-cache HTML/JS/CSS, `.wasm`, and all 3 `.onnx` files (`3.82 MB` total) on Service Worker install.
- **D-06 (`sync-models` Prebuild Script):** Copy `models/onnx/*.onnx` and `models/onnx/manifest.json` into `frontend/public/models/` via a deterministic `sync-models` script so Phase 4 exports remain the single source of truth.
- **D-07 (Standalone PWA Manifest):** Configure `manifest.webmanifest` with `display: "standalone"`, `theme_color: "#1B6B3A"`, and SVG/PNG app icons for zero-chrome mobile home-screen installation.
- **D-08 (Preserve `<= 200KB` Initial Shell Budget):** Lazy-load `onnxruntime-web` inside the Web Worker chunk so the initial main-thread HTML/JS/CSS shell remains strictly `<= 200KB` (`204,800` bytes) gzipped (`SRS.md` NFR-05).

### Offline Ready Badge & Latency Telemetry UI
- **D-09 (Minimal Status Indicator + Drawer Details):** Display a subtle status dot/pill on the top-right Menu button + full status row in `SettingsDrawer` and `CoachingPeekBar` without cluttering the 90%+ court view.
- **D-10 (Four-State Lifecycle Indicator):** Expose `Warming AI…` (amber) → `Offline Ready` (emerald, SW cached + ONNX ready) / `Offline Mode` (emerald, `navigator.onLine === false` + cached) / `Preview Engine` (slate fallback).
- **D-11 (Live Inference Latency Readout):** Show a compact `XX ms` latency pill inside the expanded `CoachingPeekBar` and `SettingsDrawer` to confirm sub-50ms client-side execution.
- **D-12 (`autoUpdate` Service Worker Updates):** Register the Workbox Service Worker with `autoUpdate` and a non-blocking update notice so new model/app versions never interrupt an active coaching session.

### the agent's Discretion
- Exact TypeScript feature-vector builder (`17`-feature stroke classifier, `10`-continuous + `4`-categorical `LandingMLP`, `25`-feature win-probability estimator) matching `src/models/stroke.py`, `src/models/landing.py`, and `src/models/win_prob.py` and verified against Python ONNX Runtime parity.
- Exact PWA icon SVG/PNG assets and `vite-plugin-pwa` Workbox glob patterns.

</decisions>

<code_context>
## Existing Code Insights

### Reusable Assets
- `frontend/src/types/tactical.ts`: Defines `ITacticalPredictor`, `TacticalQuery`, `TacticalRecommendation`, and `CandidateRecommendation` — Phase 6 implements `OnnxTacticalPredictor` against this exact interface.
- `frontend/src/engine/mockPredictor.ts`: Phase 5 `MockTacticalPredictor` — serves as the instant cold-boot / fallback engine.
- `frontend/src/hooks/useTacticalBoard.ts`: Accepts/calls `predictor.predict(query)` — ready for seamless `OnnxTacticalPredictor` swap and latency/status state.
- `frontend/src/components/SettingsDrawer.tsx`: Already has the `"Demo Engine"` status slot staged for Phase 6 `"Offline Ready"` wiring.
- `models/onnx/`: Contains `stroke_classifier.onnx` (2.6 MB), `landing_mlp.onnx` (298 KB), `win_predictor.onnx` (905 KB), `manifest.json`, and `policy_config.json`.

### Established Patterns
- Single source of truth: `policy_config.json` imported directly in `frontend/src/config/policyConfig.ts`.
- Strict input clamping (`courtGeometry.ts`) and React JSX rendering (no `dangerouslySetInnerHTML`).
- `vite@^6.4.1`, `vitest@^3.2.4`, `tailwindcss@^3.4.17` pinned for Node 20/24 compatibility.

### Integration Points
- `frontend/src/engine/onnxWorker.ts` & `frontend/src/engine/onnxPredictor.ts`: Web Worker + `ITacticalPredictor` implementation.
- `frontend/vite.config.ts`: `vite-plugin-pwa` Workbox configuration + `ort` Wasm asset copy/serving.
- `frontend/src/components/TopCornerControls.tsx`, `SettingsDrawer.tsx`, `CoachingPeekBar.tsx`: `"Offline Ready"` badge and `XX ms` latency readout.

</code_context>

<specifics>
## Specific Ideas

- Feature parity with Phase 3/4 Python pipeline: `stroke_classifier.onnx` (17 floats), `landing_mlp.onnx` (10 continuous floats + 4 int64 categoricals), `win_predictor.onnx` (25 floats) must mirror `src/models/policy.py` exactly.

</specifics>

<deferred>
## Deferred Ideas

None — discussion stayed within Phase 6 scope.

</deferred>

---

*Phase: 06-In-Browser ONNX Web Integration & Offline Caching*
*Context gathered: 2026-11-17*
