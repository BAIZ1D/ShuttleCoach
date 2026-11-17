# Milestones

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
