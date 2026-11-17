# Phase 06: In-Browser ONNX Web Integration & Offline Caching - Research

**Researched:** 2026-11-17
**Domain:** In-Browser WebAssembly ML Inference (`onnxruntime-web`) & Offline PWA Caching (`vite-plugin-pwa` / Workbox)
**Confidence:** HIGH (codebase & npm registry verified; `slopcheck` unavailable so external packages gated as `[ASSUMED]` per protocol)

---

## User Constraints

> Copied verbatim from `.planning/phases/06-in-browser-onnx-web-integration-offline-caching/06-CONTEXT.md`. Planner MUST honor these locked decisions.

### Implementation Decisions

#### ONNX Runtime Web & Worker Execution
- **D-01 (Dedicated Web Worker, Single-Threaded Wasm):** Execute `onnxruntime-web` (`ort-wasm` single-threaded Wasm) inside a dedicated Web Worker so 60fps multi-touch court dragging stays completely jank-free without requiring COOP/COEP headers.
- **D-02 (Self-Hosted Wasm & Model Assets):** Serve `.wasm` binaries (`frontend/public/ort/`) and `.onnx` models (`frontend/public/models/`) locally with zero external CDN requests so offline execution works reliably in rural schools.
- **D-03 (Latest-Wins Coalesced Inference Queue):** Coalesce rapid `pointermove` updates (16ms–32ms / latest-wins queue), dropping stale in-flight coordinates during fast drags so the final puck position always runs cleanly under `< 50ms`.
- **D-04 (Instant Mock Fallback During Warm-Up):** Keep the UI immediately interactive at cold boot using `MockTacticalPredictor` (`<100ms`), then seamlessly swap to `OnnxTacticalPredictor` once all 3 ONNX sessions are loaded (or retain fallback if Wasm initialization fails).

#### Model Asset Bundling & Workbox Offline Caching
- **D-05 (`vite-plugin-pwa` `generateSW` with 10 MB Cache Limit):** Configure `vite-plugin-pwa` (`generateSW`) with `maximumFileSizeToCacheInBytes: 10 * 1024 * 1024` to pre-cache HTML/JS/CSS, `.wasm`, and all 3 `.onnx` files (`3.82 MB` total) on Service Worker install.
- **D-06 (`sync-models` Prebuild Script):** Copy `models/onnx/*.onnx` and `models/onnx/manifest.json` into `frontend/public/models/` via a deterministic `sync-models` script so Phase 4 exports remain the single source of truth.
- **D-07 (Standalone PWA Manifest):** Configure `manifest.webmanifest` with `display: "standalone"`, `theme_color: "#1B6B3A"`, and SVG/PNG app icons for zero-chrome mobile home-screen installation.
- **D-08 (Preserve `<= 200KB` Initial Shell Budget):** Lazy-load `onnxruntime-web` inside the Web Worker chunk so the initial main-thread HTML/JS/CSS shell remains strictly `<= 200KB` (`204,800` bytes) gzipped (`SRS.md` NFR-05).

#### Offline Ready Badge & Latency Telemetry UI
- **D-09 (Minimal Status Indicator + Drawer Details):** Display a subtle status dot/pill on the top-right Menu button + full status row in `SettingsDrawer` and `CoachingPeekBar` without cluttering the 90%+ court view.
- **D-10 (Four-State Lifecycle Indicator):** Expose `Warming AI…` (amber) → `Offline Ready` (emerald, SW cached + ONNX ready) / `Offline Mode` (emerald, `navigator.onLine === false` + cached) / `Preview Engine` (slate fallback).
- **D-11 (Live Inference Latency Readout):** Show a compact `XX ms` latency pill inside the expanded `CoachingPeekBar` and `SettingsDrawer` to confirm sub-50ms client-side execution.
- **D-12 (`autoUpdate` Service Worker Updates):** Register the Workbox Service Worker with `autoUpdate` and a non-blocking update notice so new model/app versions never interrupt an active coaching session.

#### the agent's Discretion
- Exact TypeScript feature-vector builder (`17`-feature stroke classifier, `10`-continuous + `4`-categorical `LandingMLP`, `25`-feature win-probability estimator) matching `src/models/stroke.py`, `src/models/landing.py`, and `src/models/win_prob.py` and verified against Python ONNX Runtime parity.
- Exact PWA icon SVG/PNG assets and `vite-plugin-pwa` Workbox glob patterns.

### Deferred Ideas
None — discussion stayed within Phase 6 scope.

---

## Project Constraints (from GEMINI.md)

- **Client Performance:** Inference in the PWA must execute under `50ms` locally on mobile browsers using ONNX Runtime Web / WebAssembly.
- **Connectivity:** Primary tactical board and coaching advice must function 100% offline via Service Worker and local model assets.
- **Stack Alignment:** React 19 + TypeScript 5 + Vite 6 + Tailwind CSS 3.4 + `onnxruntime-web` + `vite-plugin-pwa` (Workbox).
- **Pinned Tooling Compatibility:** Node `v20.20.2` (`>=20.19.0`), `vite@^6.4.1`, `vitest@^3.2.4`, `tailwindcss@^3.4.17`.
- **Single Source of Truth:** `models/onnx/policy_config.json` imported in `frontend/src/config/policyConfig.ts`; `models/onnx/*.onnx` & `manifest.json` synced to `frontend/public/models/`.
- **Security:** Strict input clamping (`courtGeometry.ts`), React JSX rendering (no `dangerouslySetInnerHTML`).

---

## Summary

Phase 6 replaces the Phase 5 `MockTacticalPredictor` runtime with real in-browser ONNX Runtime Web (`onnxruntime-web`) inference executing inside a dedicated Web Worker, while packaging the entire application (`index.html`, JS/CSS shell, `.wasm` + `.mjs` runtime, and `3.82 MB` of `.onnx` models) for 100% offline execution via `vite-plugin-pwa` (Workbox `generateSW`).

The existing Phase 5 architecture already defines the clean `ITacticalPredictor` boundary (`frontend/src/types/tactical.ts`), `useTacticalBoard` hook, `SettingsDrawer` status pill slot (`data-testid="engine-status-pill"`), and `CoachingPeekBar` drawer. By isolating `onnxruntime-web` inside a dedicated ES module Web Worker (`onnxWorker.ts`) with `ort.env.wasm.numThreads = 1` and `ort.env.wasm.wasmPaths = '/ort/'`, the main UI thread stays completely free for 60fps pointer dragging, requires zero COOP/COEP server headers, and keeps the initial main-thread shell at ~88 KB gzipped (well below the `200 KB` / `204,800` byte ceiling).

**Primary recommendation:** Implement a pure TypeScript feature-builder module (`frontend/src/engine/featureBuilder.ts`) with 100% numerical parity against `src/models/stroke.py`, `src/models/landing.py`, `src/models/win_prob.py`, and `src/models/policy.py`, run all 3 ONNX sessions inside a dedicated Web Worker with latest-wins request coalescing, and configure `vite-plugin-pwa` (`generateSW`, `registerType: 'autoUpdate'`, `maximumFileSizeToCacheInBytes: 10 * 1024 * 1024`) with a prebuild script syncing both `/ort/` Wasm binaries and `/models/` ONNX artifacts.

---

## Architectural Responsibility Map

| Capability | Primary Tier | Secondary Tier | Rationale |
|------------|-------------|----------------|-----------|
| Feature vector construction (`17`, `10+4`, `25`) & post-processing | **Browser / Client** (Worker or shared TS pure module) | — | Pure deterministic math; keeps parity testable in Vitest without Wasm |
| ONNX Runtime Web (`ort-wasm`) session loading & inference | **Browser / Client** (Dedicated Web Worker) | — | Offloads Wasm execution from main UI thread; lazy-loaded so main shell stays `<= 200KB` gzipped |
| Latest-wins request coalescing & `MockTacticalPredictor` fallback | **Browser / Client** (`OnnxTacticalPredictor` on main thread) | — | Drops stale `pointermove` coordinates; guarantees `<100ms` cold-boot interactivity |
| Static + `.wasm` + `.onnx` offline precaching | **Browser / Client** (Workbox Service Worker via `vite-plugin-pwa`) | — | Ensures 100% offline Airplane Mode availability after first load |
| Model & Wasm asset synchronization | **Build Pipeline** (`npm` prebuild scripts) | — | Copies `models/onnx/*` -> `public/models/` and `node_modules/onnxruntime-web/dist/*.{wasm,mjs}` -> `public/ort/` |
| 4-state lifecycle & latency telemetry UI | **Browser / Client** (React UI: `TopCornerControls`, `SettingsDrawer`, `CoachingPeekBar`) | — | Surfaces `Warming AI…` / `Offline Ready` / `Offline Mode` / `Preview Engine` and `XX ms` |

---

## Standard Stack

### Core
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| `onnxruntime-web` `[ASSUMED]` | `1.31.1` (verified via `npm view`) | In-browser Wasm execution of `.onnx` graphs | Official Microsoft ONNX Runtime for Web; supports opset 17 & `ai.onnx.ml` 3 (LightGBM + PyTorch) |
| `vite-plugin-pwa` `[ASSUMED]` | `2.0.0` (verified via `npm view`) | Zero-config Workbox `generateSW` & `manifest.webmanifest` | Official Vite PWA plugin; `peerDependencies` explicitly supports `vite: "^6.0.0"` and `node >= 20.19.0` |

### Supporting (Already Installed)
| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| `vite` | `^6.4.1` (`6.4.6` resolved) | Bundler & Web Worker chunking | Builds main shell + separate ES module worker chunk |
| `vitest` | `^3.2.4` (`3.2.7` resolved) | Unit & component testing | Tests feature parity, coalescing queue, fallback, and UI badges |
| `lucide-react` | `^0.511.0` | Status icons (`WifiOff`, `CheckCircle2`, `Loader2`, etc.) | Status indicators in `SettingsDrawer` and `CoachingPeekBar` |

### Alternatives Considered
| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| `vite-plugin-pwa` `generateSW` | `injectManifest` custom SW | Unnecessary complexity; `generateSW` with `maximumFileSizeToCacheInBytes: 10MB` handles all precaching automatically (locked by D-05) |
| Single-threaded `ort-wasm` (`numThreads = 1`) | Multi-threaded `ort-wasm-simd-threaded` | Multi-threading requires `COOP`/`COEP` headers for `SharedArrayBuffer`, which breaks many static hosts (locked by D-01) |

**Installation:**
```bash
cd frontend && npm install onnxruntime-web@^1.31.1 && npm install -D vite-plugin-pwa@^2.0.0
```

**Version Verification (run 2026-11-17):**
- `npm view onnxruntime-web version` → `"1.31.1"` (repo: `git+https://github.com/Microsoft/onnxruntime.git`, no `scripts.postinstall`).
- `npm view vite-plugin-pwa version` → `"2.0.0"` (repo: `git+https://github.com/vite-pwa/vite-plugin-pwa.git`, `engines.node: ">=20.19.0"`, `peerDependencies.vite: "^3.1.0 || ... || ^6.0.0 || ..."`, no `scripts.postinstall`).

---

## Package Legitimacy Audit

> `slopcheck` was not available in the workspace environment (`command -v slopcheck` returned not found). Per the Package Legitimacy Gate protocol, all external packages to be installed are tagged `[ASSUMED]` and must be gated behind a `checkpoint:human-verify` before `npm install`.

| Package | Registry | Age | Source Repo | postinstall | slopcheck | Disposition |
|---------|----------|-----|-------------|-------------|-----------|-------------|
| `onnxruntime-web` (`1.31.1`) | npm | ~5.5 yrs (created 2021-05-01) | `github.com/Microsoft/onnxruntime` | None | Unavailable (`[ASSUMED]`) | Gate behind `checkpoint:human-verify` |
| `vite-plugin-pwa` (`2.0.0`) | npm | ~6.2 yrs (created 2020-08-20) | `github.com/vite-pwa/vite-plugin-pwa` | None | Unavailable (`[ASSUMED]`) | Gate behind `checkpoint:human-verify` |

**Packages removed due to slopcheck [SLOP] verdict:** none  
**Packages flagged as suspicious:** none (`scripts.postinstall` verified empty for both).

---

## Feature Parity & Tensor Specification (Exact Python Match)

Every input shape, dtype, scaling divisor, sentinel rule, and post-processing step below was verified directly from `models/onnx/manifest.json`, `models/onnx/policy_config.json`, `src/models/stroke.py`, `src/models/landing.py`, `src/models/win_prob.py`, and `src/models/policy.py`.

### Constants (from `policy_config.json` / `policyConfig.ts`)
- `COURT_WIDTH_M = 5.18`, `COURT_LENGTH_M = 13.40`, `NET_Y_M = 6.70`
- `PLAYER_T_X_M = 2.59`, `PLAYER_T_Y_M = 3.35`
- `OPPONENT_T_X_M = 2.59`, `OPPONENT_T_Y_M = 10.05`
- `LEGAL_BOUNDS`: `X in [0.10, 5.08]`, `Y in [6.80, 13.30]`, `MARGIN_THRESHOLD = 0.20`
- `ISO_MAP`: `{ INA: 0, MAS: 1, THA: 2, Neutral: 3, OTHER: 3 }`
- `REGIONAL_BOOSTS`:
  - `INA`: `{ 4: 1.15, 1: 1.10 }` (net shot, drop)
  - `MAS`: `{ 0: 1.15, 3: 1.10 }` (smash, drive)
  - `THA`: `{ 2: 1.12, 5: 1.12 }` (clear, lob)

### Serve Sentinel & State Sanitization (`policy.py:133-169`, `stroke.py:90-103`)
Given `TacticalQuery`:
- `isServe = ball_round === 1`
- `incX = isServe ? player_x_m : (incoming_landing_x_m ?? player_x_m)`
- `incY = isServe ? player_y_m : (incoming_landing_y_m ?? player_y_m)`
- `incCode = isServe ? 10 : (incoming_core_type_code < 0 ? 10 : clamp(Math.round(incoming_core_type_code), 0, 10))`
- `incZone = isServe ? 0 : clamp(Math.round(incoming_landing_zone), 0, 10)`
- `scoreDiff = acting_score - opponent_score`
- `isGamePoint = (acting_score >= 20 || opponent_score >= 20) ? 1 : 0`
- `clutchScore = isGamePoint * (1.0 / (1.0 + Math.abs(scoreDiff)))`
- `playerIsoCode = persona === 'Neutral' ? 3 : (ISO_MAP[persona] ?? 3)`
- `opponentIsoCode = 3` (`OTHER`)

---

### Model 1: `stroke_classifier.onnx` (2,774,279 bytes)
- **Input:** `"features"` — `ort.Tensor('float32', Float32Array(17), [1, 17])`
- **Outputs:** `"label"` (`int64[1]`), `"probabilities"` (`float32[1, 10]`, `zipmap=False` verified in `tests/test_onnx_export.py`)

| Index | Feature Name | Formula / Value | Notes |
|------:|--------------|-----------------|-------|
| 0 | `player_x_m` | `query.player_x_m` | Meters `[-1.0, 6.18]` |
| 1 | `player_y_m` | `query.player_y_m` | Meters `[-1.0, 6.60]` |
| 2 | `opponent_x_m` | `query.opponent_x_m` | Meters `[-1.0, 6.18]` |
| 3 | `opponent_y_m` | `query.opponent_y_m` | Meters `[6.80, 14.40]` |
| 4 | `incoming_core_type_code` | `incCode` | `0..10` (`10` on serve) |
| 5 | `incoming_landing_x_m` | `incX` | Meters |
| 6 | `incoming_landing_y_m` | `incY` | Meters |
| 7 | `incoming_landing_zone` | `incZone` | `0..10` (`0` on serve) |
| 8 | `is_serve` | `isServe ? 1 : 0` | `0` or `1` |
| 9 | `acting_score` | `query.acting_score` | **Unscaled** `0..30` |
| 10 | `opponent_score` | `query.opponent_score` | **Unscaled** `0..30` |
| 11 | `score_differential` | `scoreDiff` | **Unscaled** |
| 12 | `is_game_point` | `isGamePoint` | `0` or `1` |
| 13 | `clutch_score` | `clutchScore` | Float `[0, 1]` |
| 14 | `ball_round` | `query.ball_round` | **Unscaled** `>= 1` |
| 15 | `player_iso_code` | `playerIsoCode` | `0..3` |
| 16 | `opponent_iso_code` | `3` | `OTHER` |

**Stroke Post-Processing (`policy.py:178-193`):**
1. Normalize `probabilities` row if `sum > 0`.
2. If `persona` is `'INA' | 'MAS' | 'THA'`, also run `stroke_classifier` with `features[15] = 3` (`OTHER`) to capture `baselineProbs` for the `differential_badge`.
3. Multiply `adjustedProbs[idx] *= boost` for `[idx, boost]` in `REGIONAL_BOOSTS[persona]`, then re-normalize `adjustedProbs` by its sum.
4. Select `top3Indices` sorted descending by `adjustedProbs`.

---

### Model 2: `landing_mlp.onnx` (305,170 bytes)
- **Inputs (5 named tensors, batch `1`):**
  1. `"continuous"` — `ort.Tensor('float32', Float32Array(10), [1, 10])`
  2. `"inc_type"` — `ort.Tensor('int64', BigInt64Array([BigInt(incCode)]), [1])`
  3. `"inc_zone"` — `ort.Tensor('int64', BigInt64Array([BigInt(incZone)]), [1])`
  4. `"player_iso"` — `ort.Tensor('int64', BigInt64Array([BigInt(playerIsoCode)]), [1])`
  5. `"cand_stroke"` — `ort.Tensor('int64', BigInt64Array([BigInt(candStrokeCode)]), [1])`
- **Outputs:** `"coords"` (`float32[1, 2]`), `"zone_logits"` (`float32[1, 10]`)

| Index | Continuous Feature | Formula (`policy.py:206-215`) |
|------:|-------------------|---------------------------------|
| 0 | `player_x_norm` | `player_x_m / 5.18` |
| 1 | `player_y_norm` | `player_y_m / 13.40` |
| 2 | `opponent_x_norm` | `opponent_x_m / 5.18` |
| 3 | `opponent_y_norm` | `opponent_y_m / 13.40` |
| 4 | `incoming_landing_x_norm` | `incX / 5.18` |
| 5 | `incoming_landing_y_norm` | `incY / 13.40` |
| 6 | `acting_score / 30.0` | `acting_score / 30.0` |
| 7 | `opponent_score / 30.0` | `opponent_score / 30.0` |
| 8 | `score_differential / 30.0` | `(acting_score - opponent_score) / 30.0` |
| 9 | `ball_round_scaled` | `Math.min(ball_round, 20.0) / 20.0` |

**Landing Post-Processing (`policy.py:247-253`):**
1. `normX = (coords[0] + 1.0) / 2.0`, `normY = (coords[1] + 1.0) / 2.0`
2. `rawXm = normX * 5.18`, `rawYm = normY * 13.40`
3. Snap to legal bounds `[0.10, 5.08] x [6.80, 13.30]` and compute `hasMarginWarning` (if clipped OR within `0.20m` of legal sideline/baseline).
   - *Note:* `courtGeometry.ts`'s `snapToLegalCourt` currently returns `{ xM, yM }` without `hasMarginWarning`. Add a helper or extend it in `featureBuilder.ts` to match `policy.py:27-45` exactly.
4. `zoneId = discretizeZone(safeXm, safeYm)` (`1..9`, or `10` if OOB).

---

### Model 3: `win_predictor.onnx` (927,137 bytes)
- **Input:** `"features"` — `ort.Tensor('float32', Float32Array(25), [1, 25])`
- **Output:** `"win_prob"` — `float32[1, 1]`

| Index | Feature Name | Formula (`win_prob.py:21-47`) |
|------:|--------------|-------------------------------|
| 0..14 | *(identical to `stroke_classifier` indices 0..14)* | Note: `player_iso_code` and `opponent_iso_code` are **excluded** |
| 15 | `dx_opp` | `opponent_x_m - player_x_m` |
| 16 | `dy_opp` | `opponent_y_m - player_y_m` |
| 17 | `dist_opp` | `Math.hypot(dx_opp, dy_opp)` |
| 18 | `dist_t_player` | `Math.hypot(player_x_m - 2.59, player_y_m - 3.35)` |
| 19 | `dist_t_opponent` | `Math.hypot(opponent_x_m - 2.59, opponent_y_m - 10.05)` |
| 20 | `candidate_stroke` | `candStrokeCode` (`0..9`) |
| 21 | `candidate_landing_x_m` | `safeXm` (snapped) |
| 22 | `candidate_landing_y_m` | `safeYm` (snapped) |
| 23 | `candidate_landing_zone` | `zoneId` (`1..10`) |
| 24 | `opp_disp_to_landing` | `Math.hypot(safeXm - opponent_x_m, safeYm - opponent_y_m)` |

**Win-Prob & Policy Post-Processing (`policy.py:260-315`):**
1. Clamp `win_p` to `[0.0, 1.0]` (fallback `0.5` if `!Number.isFinite(win_p)`).
2. `is_defensive_recovery = (raw_inc_code === 0 || raw_inc_code === 6 || player_y_m < 1.5) && (stroke_code === 2 || stroke_code === 5 || stroke_code === 7)`.
3. Round `landing_x_m` & `landing_y_m` to 2 decimals, `landing_x_norm` & `landing_y_norm` to 3 decimals.
4. **Re-sort the 3 candidates descending by `win_prob`** and assign `rank = 1, 2, 3`.
5. Compute `differential_badge` if `persona` is `'INA' | 'MAS' | 'THA'` using `candidates[0].stroke_code`:
   - `deltaPct = Math.round((adjustedProbs[primaryCode] - baselineProbs[primaryCode]) * 1000) / 10`
   - `sign = deltaPct >= 0 ? '+' : ''`
   - `deltaStr = Number.isInteger(deltaPct) ? String(deltaPct) : deltaPct.toFixed(1)`
   - `` `${sign}${deltaStr}% ${titleCase(primaryStrokeName)} Likelihood under ${persona} Tactical DNA` ``

---

## Architecture Patterns

### System Architecture Diagram

```mermaid
flowchart LR
    UI["React Court UI (Main Thread)\nuseTacticalBoard"] -->|"TacticalQuery"| Proxy["OnnxTacticalPredictor\n(Latest-Wins Coalescing Queue)"]
    Proxy -->|"Warming / Wasm Error"| Mock["MockTacticalPredictor\n(<1ms Cold-Boot Fallback)"]
    Proxy -->|"Ready: postMessage(query, id)"| Worker["Web Worker (onnxWorker.ts)\nort.env.wasm.numThreads = 1"]
    Worker -->|"Load /ort/*.wasm + /models/*.onnx"| SW["Workbox Service Worker\n(CacheStorage Precache)"]
    Worker -->|"1. stroke_classifier.onnx"| Land["2. landing_mlp.onnx (x3)"]
    Land -->|"3. win_predictor.onnx (x3)"| Sort["Post-Process & Rank Sort"]
    Sort -->|"TacticalRecommendation + latencyMs"| UI
```

### Recommended Project Structure
```
frontend/
├── public/
│   ├── icons/                 # PWA SVG/PNG icons (192x192, 512x512, maskable)
│   ├── models/                # Synced via scripts/sync-models.mjs (gitignored or committed)
│   │   ├── manifest.json
│   │   ├── stroke_classifier.onnx
│   │   ├── landing_mlp.onnx
│   │   └── win_predictor.onnx
│   └── ort/                   # Synced via scripts/sync-ort-wasm.mjs from node_modules
│       └── ort-wasm-simd-threaded.{wasm,mjs}
├── scripts/
│   └── sync-assets.mjs        # Copies models/onnx/* & onnxruntime-web dist/*.{wasm,mjs}
└── src/
    ├── engine/
    │   ├── featureBuilder.ts  # Pure TS: 17, 10+4, 25 tensors + snapping + policy ranking
    │   ├── onnxWorker.ts      # Dedicated Web Worker running onnxruntime-web
    │   ├── onnxPredictor.ts   # ITacticalPredictor with latest-wins queue & Mock fallback
    │   └── mockPredictor.ts   # Existing Phase 5 cold-boot/fallback engine
    └── hooks/
        ├── useOfflineStatus.ts # Tracks SW precache, ONNX ready, navigator.onLine -> 4 states
        └── useTacticalBoard.ts # Wires OnnxTacticalPredictor + engineStatus + latencyMs
```

### Pattern 1: Latest-Wins Coalesced Inference Queue (D-03)
**What:** During fast 60fps `pointermove` drags, `useTacticalBoard` calls `predictor.predict(query)` rapidly. Instead of queuing 60 sequential Wasm runs, `OnnxTacticalPredictor` keeps at most **one** in-flight worker request and **one** `pendingQuery` slot. Any newer query overwrites `pendingQuery` (resolving the superseded promise with the eventual result or cancelling cleanly via `cancelled` flag in `useTacticalBoard`).
**Why:** Guarantees the final pointer-up position runs within `< 50ms` without backlog lag.

### Pattern 2: Cold-Boot Instant Mock + Seamless Swap (D-04)
**What:** `OnnxTacticalPredictor` begins initializing the Web Worker in the background on construction. While `status === 'warming'` (or `'fallback'` if Worker/Wasm throws), `predict(query)` delegates immediately to `MockTacticalPredictor`. Once the Worker emits `{ type: 'READY' }`, `OnnxTacticalPredictor` flips to `'ready'` and triggers a re-prediction on the current `query` so the UI seamlessly upgrades to real ONNX recommendations.

### Anti-Patterns to Avoid
- **Importing `onnxruntime-web` in main-thread files:** Doing so pulls `onnxruntime-web` into the main `index-*.js` bundle, blowing past the `200 KB` gzipped budget (D-08). Only `onnxWorker.ts` may `import * as ort from 'onnxruntime-web'`.
- **Using `ort.env.wasm.numThreads > 1`:** Requires `Cross-Origin-Opener-Policy: same-origin` and `Cross-Origin-Embedder-Policy: require-corp` headers (unavailable on standard static hosts / offline file previews). Lock `numThreads = 1` (D-01).
- **Omitting `.mjs` files from `/ort/` or Workbox `globPatterns`:** `onnxruntime-web` 1.31.1 dynamically imports `ort-wasm-simd-threaded.mjs` alongside `.wasm`; missing `.mjs` in `public/ort/` or Workbox precache breaks offline Wasm boot.

---

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Service Worker precache manifest & cache busting | Custom `sw.js` with manual `fetch` handlers | `vite-plugin-pwa` (`generateSW`) `[CITED: vite-pwa-org.netlify.app]` | Handles revision hashing, `skipWaiting`, `clientsClaim`, and 10 MB size limit automatically |
| Wasm tensor memory & operator kernels | Custom JS LightGBM tree walker or MLP math | `onnxruntime-web` (`ort.InferenceSession`) `[CITED: onnxruntime.ai]` | Exact numerical parity (`<= 1e-4`) with Python ONNX Runtime |

---

## Common Pitfalls

### Pitfall 1: Workbox 2 MiB Default File Size Limit
**What goes wrong:** `vite build` fails with `Assets exceeding the limit... stroke_classifier.onnx (2.77 MB)` or `ort-wasm-simd-threaded.wasm`.
**How to avoid:** Set `workbox.maximumFileSizeToCacheInBytes: 10 * 1024 * 1024` (D-05) and include `wasm,mjs,onnx,json` in `workbox.globPatterns`.

### Pitfall 2: `virtual:pwa-register` Breaks Vitest (`jsdom`)
**What goes wrong:** Importing `virtual:pwa-register` in `main.tsx` or `useOfflineStatus.ts` throws `Failed to resolve import "virtual:pwa-register"` in Vitest when tests render `<App />` or the hook.
**How to avoid:** Isolate `registerSW` in a small wrapper (`src/utils/pwaRegister.ts`) or mock `virtual:pwa-register` in `src/test/setup.ts` (`vi.mock('virtual:pwa-register', ...)`), and add `/// <reference types="vite-plugin-pwa/client" />` to `src/vite-env.d.ts` for `tsc --noEmit`.

### Pitfall 3: `BigInt64Array` for `landing_mlp` Categoricals
**What goes wrong:** Passing `Int32Array` or `Float32Array` for `inc_type`, `inc_zone`, `player_iso`, `cand_stroke` throws an ONNX Runtime type mismatch error (`expected tensor(int64)`).
**How to avoid:** Always construct `new ort.Tensor('int64', BigInt64Array.from([BigInt(val)]), [1])`.

### Pitfall 4: LightGBM `stroke_classifier` Unscaled Scores vs `landing_mlp` Scaled Scores
**What goes wrong:** Dividing `acting_score`, `opponent_score`, or `ball_round` by `30.0` / `20.0` in `stroke_classifier` or `win_predictor` silently degrades predictions.
**How to avoid:** Only `landing_mlp`'s `continuous` tensor divides scores by `30.0` and caps/divides `ball_round` by `20.0`. Both `stroke_classifier` and `win_predictor` take **raw** integer values (`0..30`, `>= 1`).

---

## Code Examples

### Worker Setup (`frontend/src/engine/onnxWorker.ts`)
```typescript
// Source: onnxruntime.ai/docs/tutorials/web/env-flags-and-session-options
import * as ort from 'onnxruntime-web';

ort.env.wasm.wasmPaths = '/ort/';
ort.env.wasm.numThreads = 1;
ort.env.wasm.simd = true;
ort.env.wasm.proxy = false;
```

### Workbox `vite.config.ts` (`vite-plugin-pwa`)
```typescript
// Source: vite-pwa-org.netlify.app/guide/
import { VitePWA } from 'vite-plugin-pwa';

VitePWA({
  registerType: 'autoUpdate',
  includeAssets: ['icons/*.svg', 'icons/*.png', 'ort/*', 'models/*'],
  manifest: {
    name: 'ShuttleCoach SEA',
    short_name: 'ShuttleCoach',
    display: 'standalone',
    theme_color: '#1B6B3A',
    background_color: '#020617',
    icons: [/* 192x192, 512x512, maskable */],
  },
  workbox: {
    maximumFileSizeToCacheInBytes: 10 * 1024 * 1024,
    globPatterns: ['**/*.{js,css,html,ico,png,svg,wasm,mjs,onnx,json}'],
  },
})
```

---

## Open Questions (RESOLVED)

1. **Does `stroke_classifier.onnx` output a `ZipMap` sequence or flat `tensor(float)`?**
   - **RESOLVED:** Verified in `models/onnx/manifest.json:36-41` and `tests/test_onnx_export.py:20-26`: `"probabilities"` is flat `tensor(float)` of shape `[null, 10]` (`zipmap=False`). No `ZipMap` unwrapping needed.
2. **Are `vite-plugin-pwa@2.0.0` and `onnxruntime-web@1.31.1` compatible with Node `20.20.2` and Vite `6.4.6`?**
   - **RESOLVED:** Verified via `npm view`: `vite-plugin-pwa@2.0.0` requires `node >= 20.19.0` (satisfied by `20.20.2`) and `vite: ^3.1.0 || ... || ^6.0.0` (satisfied by `6.4.6`).
3. **What is the current main-shell gzipped size headroom before Phase 6?**
   - **RESOLVED:** Measured via `npm run build` in `frontend/`: `index.html` (0.35 kB) + `index.css` (4.19 kB) + `index.js` (83.64 kB) = **88.18 kB gzipped**, leaving **116.62 kB** of headroom under the `200 KB` (`204,800` bytes) limit.

---

## Environment Availability

| Dependency | Required By | Available | Version | Fallback |
|------------|------------|-----------|---------|----------|
| Node.js | Vite 6, `vite-plugin-pwa@2.0.0` (`>=20.19.0`) | ✓ | `v20.20.2` | — |
| npm | Package install & build scripts | ✓ | `10.8.2` | — |
| ONNX Artifacts (`models/onnx/*`) | `sync-assets` prebuild & offline inference | ✓ | `1.0.0` (`3.82 MB`) | — |
| `slopcheck` | Package Legitimacy Gate | ✗ | — | Tag packages `[ASSUMED]`, gate with `checkpoint:human-verify` |

---

## Validation Architecture

### Test Framework
| Property | Value |
|----------|-------|
| Framework | Vitest `3.2.7` + `@testing-library/react` `16.3.0` (`jsdom`) |
| Config file | `frontend/vite.config.ts` |
| Quick run command | `cd frontend && npm test` |
| Full suite command | `cd frontend && npm test && npm run typecheck && npm run build` |

### Baseline Status (Verified 2026-11-17)
- `npm test`: **8 test files, 35 tests passing**
- `npm run typecheck` (`tsc --noEmit`): **0 errors**
- `npm run build` (`vite build`): **88.18 kB gzipped** main shell (`index.html` 0.35 kB + `css` 4.19 kB + `js` 83.64 kB)

### Phase Requirements → Test Map
| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| OFFLINE-01 | Feature tensors (`17`, `10+4`, `25`), snapping, regional boosts & ranking match Python `policy.py` | unit | `cd frontend && npx vitest run src/engine/featureBuilder.test.ts` | ❌ Wave 0 |
| OFFLINE-01 / 02 | `OnnxTacticalPredictor` latest-wins coalescing drops stale queries & falls back to `MockTacticalPredictor` during warm-up/error | unit | `cd frontend && npx vitest run src/engine/onnxPredictor.test.ts` | ❌ Wave 0 |
| OFFLINE-02 | Main-thread initial shell (`index.html` + entry JS/CSS) remains `<= 204,800` bytes gzipped | build check | `cd frontend && npm run build` + gzip size assertion script | ❌ Wave 0 |
| OFFLINE-03 | `vite build` generates `dist/sw.js`, `dist/manifest.webmanifest`, and precaches `.onnx` + `.wasm` + `.mjs` | build check | `cd frontend && npm run build && ls dist/sw.js dist/manifest.webmanifest` | ❌ Wave 0 |
| OFFLINE-04 | 4-state lifecycle (`Warming AI…`, `Offline Ready`, `Offline Mode`, `Preview Engine`) & `XX ms` latency pill in UI | component | `cd frontend && npx vitest run src/components/SettingsDrawer.test.tsx src/components/CoachingPeekBar.test.tsx` | ✅ Extend existing |

### Sampling Rate
- **Per task commit:** `cd frontend && npm test && npm run typecheck`
- **Per wave merge:** `cd frontend && npm test && npm run typecheck && npm run build`
- **Phase gate:** Full suite green + `dist/sw.js` precache manifest verified + main-shell gzip `<= 200KB` + Airplane Mode manual check in `/gsd-verify-work`.

### Wave 0 Gaps
- [ ] `frontend/src/engine/featureBuilder.test.ts` — covers OFFLINE-01 tensor & post-processing parity
- [ ] `frontend/src/engine/onnxPredictor.test.ts` — covers OFFLINE-01/02 coalescing, worker mocking, and fallback
- [ ] `frontend/src/test/setup.ts` — add `virtual:pwa-register` mock for Vitest `jsdom`

---

## Security Domain

| ASVS Category | Applies | Standard Control |
|---------------|---------|-----------------|
| V2–V4 (Auth/Session/Access) | No | Client-side only; zero user accounts or backend calls |
| V5 Input Validation | Yes | Clamp all court coordinates & scores (`courtGeometry.ts`, `featureBuilder.ts`) before `Float32Array` / `BigInt64Array` allocation |
| V6 Cryptography | No | SHA-256 checksums in `manifest.json` are for integrity metadata only |
| Supply Chain | Yes | Self-host `.wasm`/`.mjs` from `node_modules` (zero external CDN scripts); `scripts.postinstall` verified empty |

---

## Sources

### Primary (HIGH confidence)
- Codebase: `src/models/stroke.py`, `src/models/landing.py`, `src/models/win_prob.py`, `src/models/policy.py`, `models/onnx/manifest.json`, `models/onnx/policy_config.json`, `tests/test_onnx_export.py`
- Frontend codebase: `frontend/package.json`, `frontend/vite.config.ts`, `frontend/src/types/tactical.ts`, `frontend/src/engine/mockPredictor.ts`, `frontend/src/hooks/useTacticalBoard.ts`, `frontend/src/utils/courtGeometry.ts`
- npm registry (`npm view`): `onnxruntime-web@1.31.1`, `vite-plugin-pwa@2.0.0`
- Official Docs: [ONNX Runtime Web](https://onnxruntime.ai/docs/tutorials/web/), [Vite PWA Guide](https://vite-pwa-org.netlify.app/guide/)

---

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH (`npm view` verified versions & peerDependencies; `[ASSUMED]` tag applied only due to `slopcheck` unavailability)
- Feature parity & tensor math: HIGH (directly verified from Python source + `manifest.json` + `test_onnx_export.py`)
- Architecture & build budget: HIGH (baseline `vite build` measured at `88.18 kB` gzipped)

**Research date:** 2026-11-17
**Valid until:** 2026-12-17 (30 days)
