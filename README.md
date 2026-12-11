# ShuttleCoach SEA

**Offline-first AI badminton tactical coaching Progressive Web App (PWA) for grassroots players and school coaches across Southeast Asia**, supporting **UN SDG 4 (Quality Education)** and **UN SDG 10 (Reduced Inequalities)**.

ShuttleCoach SEA trains on human-annotated stroke-level sequences from elite Southeast Asian champions in the ShuttleSet dataset and runs **100% locally in mobile browsers** via `onnxruntime-web` (WebAssembly)—delivering real-time shot recommendations, landing zone predictions, and rally win-probability estimates without cloud compute, paid subscriptions, or internet connectivity.

---

## Architecture Overview

ShuttleCoach SEA uses a **Dual-Tier Architecture** (see [SRS.md](.planning/specs/SRS.md) and [DIAGRAMS.md](.planning/specs/DIAGRAMS.md)):

1. **Tier-1: 100% Offline Tactical PWA (`frontend/`)**
   - Built with React, TypeScript, Vite, Tailwind CSS, and `vite-plugin-pwa` (Workbox `generateSW`, precaching `30 entries` / `19820.44 KiB`).
   - Interactive 2D BWF singles court (`13.4m × 5.18m`) with multi-touch draggable player/opponent pucks, a 10-class `RadialStrokeWheel`, regional playstyle conditioning (`Neutral`, `INA`, `MAS`, `THA`), and plain-language youth coaching cues in **English (`EN`)**, **Bahasa Indonesia (`ID`)**, **Bahasa Melayu (`MS`)**, and **Thai (`TH`)**.
   - Executes four ONNX models (`stroke_classifier.onnx`, `landing_mlp.onnx`, `win_predictor.onnx`, `kinematic_classifier.onnx` — `4.2379 MB` total) inside an off-main-thread Web Worker (`onnxWorker`) via WebAssembly.
   - **v2.0 On-Device Live Perception (`CAM-01..04`)**: 4-point DLT court calibration, lazy-loaded MediaPipe `PoseLandmarker` Lite (`numPoses: 2` Live / `1` Drill), temporal-differencing + Kalman shuttle tracker, and lightweight `< 0.5 MB` kinematic incoming-shot classifier ONNX model feeding the 2D court radar.
   - **v2.0 Multilingual Voice Coaching (`AUDIO-01..03`)**: Web Speech API (`EN`, `ID`, `MS`, `TH`) with iOS gesture unlock, queue-flushing (`cancel()`), 1.8s rate-limiting, and automatic visual/haptic fallback.
   - **v2.0 Personalized Drill Generator (`DRILL-01..02`)**: Offline `localStorage` 10-stroke × 9-zone weakness profiler and progressive 2–4 week drill plans with 1-tap `"Start in Drill Mode"` + `AUDIO-01` cues.

2. **Tier-2: Optional FastAPI Sync & Video CV Pipeline (`src/api/`)**
   - Lightweight FastAPI service (`src/api/main.py`) exposing `/api/v1/health`, model manifest/versioning (`/api/v1/model/*`), opt-in anonymous rally telemetry (`/api/v1/telemetry`), and **v2.0 Server-Side Video Clip Analysis (`CV-01..03`)** (`/api/v1/video/*`) with disk-chunked upload (`<= 50 MB` MP4/MOV), bounded-memory `cv2.VideoCapture` streaming worker, and interactive timeline playback on the 2D board.
   - Completely optional: when offline or unconfigured, Tier-1 coaching remains 100% functional.

For the formal impact analysis, see the [UN SDG 4 & 10 Impact Report](.planning/reports/UN_SDG_IMPACT_REPORT.md).

---

## Verified Benchmarks

All metrics below are verified directly from committed manifests (`data/processed/manifest.json`, `models/eval_report.json`, `models/onnx/manifest.json`) and [13-UAT.md](.planning/phases/13-personalized-drill-generator-v2-0-verification/13-UAT.md):

| Category | Metric | Verified Result | Source |
|---|---|---|---|
| **Dataset** | Total matches (train / val / test) | `42` (`30` / `6` / `6`) | `data/processed/manifest.json` |
| **Dataset** | Total strokes (train / val / test) | `27,190` (`19,295` / `4,642` / `3,253`) | `data/processed/manifest.json` |
| **Dataset** | Standardized classes & regional rows | `10` classes; `THA` 5,936 / `INA` 5,202 / `MAS` 4,016 / `OTHER` 12,036 | `data/processed/manifest.json` |
| **Stroke Classifier** | Top-1 / Top-3 / Macro-F1 / MRR | `54.47%` / `95.54%` / `0.5215` / `0.7326` (`gate_passed: true`) | `models/eval_report.json` |
| **Landing MLP** | Mean Euclidean Error / Top-2 Zone Acc | `1.5393m` / `69.17%` (`gate_passed: true`) | `models/eval_report.json` |
| **Win Predictor** | Terminal ROC-AUC / Pearson r / MSE | `0.8419` / `0.5135` / `0.0725` (`gate_passed: true`) | `models/eval_report.json` |
| **ONNX Footprint** | Total ONNX bundle (`4` models, FP32) | `4.2379 MB` (`4,443,807` B vs `10.0 MB` budget) | `models/onnx/manifest.json` |
| **PWA Main Shell** | Gzipped JS+CSS (`+index.html`) | `102,383` B (`102,828` B) vs `204,800` B budget | `13-UAT.md` |
| **Test Suites** | Python `pytest` / Frontend `vitest` | `92 passed` (`12.78s`) / `105 passed` (`24` files, `39.49s`) | `13-UAT.md` |

---

## Quickstart

### 1. Offline PWA (Tier-1 Frontend)

Run the production PWA locally (builds, syncs `.onnx` and Wasm assets, and serves the Service Worker):

```bash
cd frontend && npm install && npm run build && npm run preview
```

For hot-reload development:

```bash
cd frontend && npm run dev
```

### 2. Optional Tier-2 FastAPI Service

Start the optional backend API from the repository root:

```bash
uv run uvicorn src.api.main:app --host 127.0.0.1 --port 6251 --reload
# or:
uv run python -m src.api.main
```

### 3. Run Full Automated Test Suites

**Python ML, ONNX parity, and FastAPI suite:**

```bash
.venv/bin/pytest -q
```

**Frontend TypeScript, Vitest, and production PWA build:**

```bash
cd frontend && npx tsc --noEmit && npx vitest run && npm run build
```

---

## v2.0 Completion & v2.1+ Roadmap

- **v2.0 Completed:**
  - **`CAM-01..04` (On-Device Live Perception):** 4-point DLT court calibration, lazy-loaded MediaPipe `PoseLandmarker` Lite, temporal-differencing + Kalman shuttle tracker, and `< 0.5 MB` kinematic incoming-shot classifier ONNX model.
  - **`AUDIO-01..03` (Multilingual Voice Coaching):** Web Speech API (`EN`, `ID`, `MS`, `TH`) with iOS gesture unlock, queue-flushing `cancel()`, 1.8s rate-limiting, and visual/haptic fallback.
  - **`CV-01..03` (Server-Side Video Clip Analysis):** Disk-chunked FastAPI upload (`<= 50 MB` MP4/MOV), bounded-memory `cv2.VideoCapture` streaming worker, and interactive timeline playback on the 2D board.
  - **`DRILL-01..02` (Personalized Drill Generator):** Offline `localStorage` 10-stroke × 9-zone weakness profiler and progressive 2–4 week drill plans with 1-tap `"Start in Drill Mode"` + `AUDIO-01` cues.
- **v2.1+ Roadmap:**
  - **`DOUBLES-01` (Doubles Tactical Modeling):** Extend tactical prediction and court formations to men's, women's, and mixed doubles.
