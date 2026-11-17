---
phase: 06-in-browser-onnx-web-integration-offline-caching
plan: 01
subsystem: inference
tags: [onnxruntime-web, web-worker, wasm, typescript, vitest, offline-ai]
requires:
  - phase: 04-onnx-export-compression-verification
    provides: "stroke_classifier.onnx, landing_mlp.onnx, win_predictor.onnx, manifest.json, policy_config.json"
  - phase: 05-mobile-first-pwa-tactical-court-ui
    provides: "ITacticalPredictor contract, MockTacticalPredictor, useTacticalBoard hook, courtGeometry.ts"
provides:
  - "Pure TypeScript ONNX feature builders & policy post-processor (onnxFeatures.ts) with 17/10+4/25 parity"
  - "Dedicated single-threaded Wasm Web Worker (onnxWorker.ts) isolating onnxruntime-web from main shell"
  - "Latest-wins coalescing OnnxTacticalPredictor (onnxPredictor.ts) with instant MockTacticalPredictor fallback"
  - "useTacticalBoard wired to onnxPredictor with engineStatus, latencyMs, and READY auto-reprediction"
affects: [06-02-pwa-offline-caching, 06-03-offline-status-telemetry-ui]
tech-stack:
  added: [onnxruntime-web@^1.31.1]
  patterns: [dedicated-wasm-worker, latest-wins-coalescing, cold-boot-mock-fallback, asvs-v5-tensor-clamping]
key-files:
  created:
    - frontend/src/engine/onnxFeatures.ts
    - frontend/src/engine/onnxFeatures.test.ts
    - frontend/src/engine/onnxWorker.ts
    - frontend/src/engine/onnxPredictor.ts
    - frontend/src/engine/onnxPredictor.test.ts
  modified:
    - frontend/package.json
    - frontend/package-lock.json
    - frontend/src/hooks/useTacticalBoard.ts
key-decisions:
  - "Isolated onnxruntime-web strictly inside onnxWorker.ts (numThreads=1, wasmPaths='/ort/') so main-thread shell stays 88,998 bytes gzipped (<= 204,800 limit)"
  - "Shared pending-slot resolver list in OnnxTacticalPredictor so coalesced intermediate pointermove calls resolve cleanly without hanging or rejecting"
patterns-established:
  - "Pure feature-builder module (onnxFeatures.ts) with zero Wasm imports for fast Vitest parity testing"
  - "ASVS V5 finite-number and range clamping prior to Float32Array and BigInt64Array tensor allocation"
metrics:
  duration: "~4 min"
  completed: "2026-11-17"
---

# Phase 06 Plan 01: In-Browser ONNX Web Worker & Coalescing Predictor Summary

**Integrated `onnxruntime-web@^1.31.1` single-threaded Wasm inference inside a dedicated Web Worker (`onnxWorker.ts`) with exact Python `policy.py` feature-vector parity (`17`, `10+4`, `25`), latest-wins request coalescing (`OnnxTacticalPredictor`), and instant `MockTacticalPredictor` cold-boot fallback.**

## Performance

- **Duration:** ~4 min
- **Completed:** 2026-11-17
- **Tasks:** 3 / 3
- **Files created/modified:** 8

## Accomplishments

1. **Task 1 (`fb0c87d`) — Package Legitimacy Gate & Install:** Installed `onnxruntime-web@^1.31.1` in `frontend/` after user approval.
2. **Task 2 (`d7cbfe2`) — Pure TS Feature Builders & Policy Post-Processor (`onnxFeatures.ts`):**
   - Implemented `sanitizeQuery`, `buildStrokeFeatures` (`Float32Array(17)`), `buildLandingContinuous` (`Float32Array(10)`), `buildLandingCategoricals` (`4 x BigInt64Array(1)`), `buildWinProbFeatures` (`Float32Array(25)`), `snapLandingToLegalCourt`, `applyRegionalBoosts`, `selectTop3StrokeCodes`, and `buildTacticalRecommendation`.
   - Enforced ASVS V5 `Number.isFinite` checks and bounds clamping prior to typed-array allocation.
   - Verified with 9 unit tests in `onnxFeatures.test.ts`.
3. **Task 3 (`71e32ef`) — Dedicated ONNX Web Worker, Coalescing Predictor & Hook Wiring:**
   - Created `onnxWorker.ts` as the sole file importing `onnxruntime-web`, configured with `numThreads = 1`, `simd = true`, `proxy = false`, `wasmPaths = '/ort/'`.
   - Created `OnnxTacticalPredictor` (`onnxPredictor.ts`) with `'warming' | 'ready' | 'fallback'` lifecycle, latest-wins 1-in-flight + 1-pending coalescing queue, `lastLatencyMs` telemetry, and `MockTacticalPredictor` fallback.
   - Wired `useTacticalBoard.ts` to `onnxPredictor` (accepting optional predictor for tests), exposing `engineStatus` and `latencyMs`, and auto-repredicting when status transitions from `'warming'` to `'ready'`.
   - Verified with 4 unit tests in `onnxPredictor.test.ts`.

## Verification Results

- `cd frontend && npx tsc --noEmit`: **PASSED** (0 errors)
- `cd frontend && npx vitest run`: **PASSED** (10 test files, 48 tests passed)
- `cd frontend && npm run build`: **PASSED** (`dist/assets/onnxWorker-*.js` chunked separately; main-shell gzipped size = **88,998 bytes** `<= 204,800` bytes)
- `onnxruntime-web` isolation check (`grep -rn "onnxruntime-web" frontend/src/ | grep -v "onnxWorker.ts"`): **0 matches**

## Deviations from Plan

None — plan executed as written.

## Known Stubs

None.

## Self-Check: PASSED

- Created files verified on disk (`onnxFeatures.ts`, `onnxFeatures.test.ts`, `onnxWorker.ts`, `onnxPredictor.ts`, `onnxPredictor.test.ts`).
- Task commits verified in git log (`fb0c87d`, `d7cbfe2`, `71e32ef`).
