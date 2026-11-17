# Milestones

## v2.0 Perception, Audio & Drills (Shipped: 2026-11-17)

**Phases completed:** 5 phases, 9 plans, 14 tasks
**Stats:** 19,187 LOC (Python/TypeScript), 44 commits (since v1.0), 2026-11-17

**Key accomplishments:**

- Trained and exported a 437 KB LightGBM kinematic incoming-shot classifier (`CAM-04`) using 8 domain-invariant trajectory features, achieving 93.97% Top-3 accuracy on `test.parquet` and `±1e-4` Python-vs-ONNX parity.
- Pure TypeScript 8x8 DLT 4-point homography solver, CourtCalibrationModal wired into SettingsDrawer, and KINEMATIC_CLASSIFY ONNX inference inside the existing single Wasm Web Worker.
- Implemented 3-frame temporal differencing + 2D Kalman shuttle tracking with 400ms hit-inflection cooldown (`CAM-03`), and lazy-loaded `@mediapipe/tasks-vision` `PoseTracker` with DLT court projection (`CAM-02`).
- Built `useLivePerception` and lazy-loaded `LiveCameraModal` (`CAM-02`, `CAM-03`) wired to `SettingsDrawer` and `App.tsx` for real-time 2D court radar updates and zero-hardware Synthetic Rally Demo while keeping the main-shell gzipped JS bundle at 90,481 bytes.
- Multilingual Web Speech API voice coaching engine (`EN`, `ID`, `MS`, `TH`) with iOS gesture unlock, `cancel()` queue flushing, 1.8s cooldown, and automatic `AudioCueBanner` + `navigator.vibrate(40)` offline fallback.
- Disk-backed chunked video upload endpoints (`PUT .../chunks/{idx}`, `POST .../finalize`, `GET .../sessions/{id}`) and bounded-memory streaming CV worker with `try/finally` temp cleanup
- Chunked MP4/MOV upload client, lazy-loaded `VideoAnalysisModal` with offline sample match timeline fallback, and 1-tap `useTacticalBoard` court hydration within 99,171 B gzipped main shell

---

## v1.0 MVP (Shipped: 2026-11-17)

**Phases completed:** 8 phases, 20 plans, 35 tasks
**Stats:** 6,595 LOC (Python/TypeScript), 131 commits, 2026-11-12 → 2026-11-17
**Known deferred items at close:** 4 (see `STATE.md` Deferred Items)

**Key accomplishments:**

- Initialized the `src/models/` package and Wave 0 test suite, implemented strict Pydantic v2 tactical data contracts with physical coordinate clamping, and trained the LightGBM `TacticalStrokeClassifier` achieving 95.37% validation Top-3 accuracy.
- Implemented and trained the PyTorch Dual-Head `LandingMLP` on Apple Silicon MPS (71.28% validation Top-2 zone accuracy) and the LightGBM `RallyWinProbabilityEstimator` on temporal discounted rewards (0.5399 Pearson r, 0.0647 MSE), verified by 10 passing tests.
- Implemented `TacticalPolicyEngine` with INA/MAS/THA regional conditioning, legal court snapping, and 4-language youth coaching cues, exposed the `src/models` package API, and verified all held-out test acceptance gates in `models/eval_report.json` (95.54% Top-3 stroke, 70.52% Top-2 zone, 0.8419 terminal ROC-AUC, 42/42 tests passing).
- Exported all three Phase 3 models (`stroke_classifier.onnx`, `landing_mlp.onnx`, `win_predictor.onnx`) to single-file FP32 ONNX graphs totaling 3.821 MB with synchronized `policy_config.json` and SHA-256 `manifest.json`
- Implemented `src/export/parity.py` and `tests/test_onnx_export.py` confirming SHA-256 manifest integrity, `3.821 MB` bundle size, `±1e-4` numerical parity across `test.parquet` (100% Top-1/Top-3 agreement), 6 synthetic edge cases, and `0.31 ms` p95 single-query CPU latency
- Scaffolded the `frontend/` Vite 6 + React 19 + TypeScript + Tailwind CSS 3.4 PWA, shared `ITacticalPredictor` contracts, deterministic `courtGeometry.ts` utilities, and dual-theme `CourtCanvas` BWF singles SVG shell at 73,257 bytes gzipped.
- Multi-touch PointerEvents court manipulation (`useCourtPointers`), central rally state (`useTacticalBoard`), `>=48px` interactive court pucks, and accessible `RadialStrokeWheel` for all 10 BWF strokes plus Serve Start
- Implemented `MockTacticalPredictor`, Top-3 Bezier `CourtOverlay`, `TopCornerControls`, multilingual `CoachingPeekBar` (`EN`/`ID`/`MS`/`TH`), and `SettingsDrawer` within an 88,171-byte gzipped production shell.
- Integrated `onnxruntime-web@^1.31.1` single-threaded Wasm inference inside a dedicated Web Worker (`onnxWorker.ts`) with exact Python `policy.py` feature-vector parity (`17`, `10+4`, `25`), latest-wins request coalescing (`OnnxTacticalPredictor`), and instant `MockTacticalPredictor` cold-boot fallback.
- Configured deterministic `sync-assets.mjs` prebuild syncing for ONNX models and Wasm runtime, `vite-plugin-pwa` (`generateSW`, `autoUpdate`) offline precaching (`dist/sw.js` + `dist/manifest.webmanifest`), and the 4-state `Offline Ready` + `XX ms` latency UI across `TopCornerControls`, `SettingsDrawer`, and `CoachingPeekBar`.
- Foundational Tier-2 FastAPI microservice with dynamic `models/onnx/manifest.json` registry, bounded zero-PII telemetry ring buffer, explicit CORS allowlist, and 12 passing `pytest` tests
- `POST /api/v1/video/upload-session` v2 staging endpoint with OpenAPI 3.1 verification, non-blocking `tier2Client.ts` sync adapter (`sendBeacon` + `AbortSignal.timeout`), and opt-in telemetry + Video Analysis (v2 Preview) UI in `SettingsDrawer.tsx`
- Full-stack automated verification passed (78 Python pytest, 55 Frontend Vitest, `tsc --noEmit`, Vite PWA build at 94,971 B gzipped main shell) and consolidated into `08-UAT.md` with a 360px–428px mobile audit
- Authored the formal UN SDG 4 & SDG 10 Impact Report (`.planning/reports/UN_SDG_IMPACT_REPORT.md`) and repository root `README.md` grounded strictly in verified manifests and `08-UAT.md`

---
