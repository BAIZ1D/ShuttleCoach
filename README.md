# ShuttleCoach SEA

[![Deploy PWA to GitHub Pages](https://github.com/BAIZ1D/ShuttleCoach/actions/workflows/deploy-pages.yml/badge.svg)](https://github.com/BAIZ1D/ShuttleCoach/actions/workflows/deploy-pages.yml)
[![Test & Sync Tier-2 API to Hugging Face Space](https://github.com/BAIZ1D/ShuttleCoach/actions/workflows/sync-hf-space.yml/badge.svg)](https://github.com/BAIZ1D/ShuttleCoach/actions/workflows/sync-hf-space.yml)
[![Hugging Face Space](https://img.shields.io/badge/Hugging%20Face-BA1Z1D%2Fshuttlecoach--api-FFD21E?logo=huggingface&logoColor=black)](https://huggingface.co/spaces/BA1Z1D/shuttlecoach-api)
[![UN SDG 4](https://img.shields.io/badge/UN%20SDG%204-Quality%20Education-C5192D)](#un-sdg-4--10-social-impact)
[![UN SDG 10](https://img.shields.io/badge/UN%20SDG%2010-Reduced%20Inequalities-DD1367)](#un-sdg-4--10-social-impact)

**Offline-first AI badminton tactical coaching Progressive Web App (PWA) for grassroots players and school coaches across Southeast Asia.**

- **Live Offline-First PWA:** [https://baizidalhamid.dpdns.org/ShuttleCoach/](https://baizidalhamid.dpdns.org/ShuttleCoach/)
- **Tier-2 Cloud API Space:** [https://huggingface.co/spaces/BA1Z1D/shuttlecoach-api](https://huggingface.co/spaces/BA1Z1D/shuttlecoach-api)
- **Interactive API Docs (Swagger):** [https://ba1z1d-shuttlecoach-api.hf.space/docs](https://ba1z1d-shuttlecoach-api.hf.space/docs)
- **Deployment & Self-Hosting Runbook:** [docs/DEPLOYMENT_GUIDE.md](docs/DEPLOYMENT_GUIDE.md)

Trained on human-annotated stroke-level tactical sequences of elite Southeast Asian champions from the ShuttleSet dataset, ShuttleCoach SEA runs **100% locally in mobile browsers** via `onnxruntime-web` (WebAssembly) — delivering instant shot choices, landing zone targets, and rally win-probability estimates with zero cloud cost and zero internet dependency on court.

---

## Feature Highlights

- **Interactive BWF Singles Court (`13.4m × 5.18m`)**: Multi-touch draggable player and opponent pucks across 9 tactical zones, with numbered **`#1` / `#2` / `#3`** curved return arrows and landing-zone highlights.
- **10-Class Shot Picker**: Fast 1-tap inline quick shot strip synced with a full 10-class bottom-sheet picker plus Serve Start (`net shot`, `lob`, `defensive shot`, `smash`, `drop`, `short service`, `clear`, `push/rush`, `drive`, `long service`).
- **Regional Playstyle Conditioning**: Compare tactical recommendations conditioned on **`INA`** (Indonesia), **`MAS`** (Malaysia), **`THA`** (Thailand), or **`Neutral`** elite playstyles.
- **4-Language Plain-Language & Voice Coaching**: Zero-jargon coaching cues and Web Speech API voice prompts in **English (`EN`)**, **Bahasa Indonesia (`ID`)**, **Bahasa Melayu (`MS`)**, and **Thai (`TH`)** with iOS gesture unlock and visual/haptic fallback.
- **Persistent Collapsible Media Dock (Live Camera & Video Analysis)**:
  - **On-Device Live Camera**: 4-point DLT court calibration, lazy-loaded MediaPipe `PoseLandmarker` Lite, temporal-differencing + Kalman shuttle tracking, and on-device kinematic shot classification.
  - **Video Clip Analysis**: Upload smartphone rally clips (`<= 50 MB` MP4/MOV) or step through an offline sample rally with synchronized court puck playback and camera-angle projection.
- **Offline ONNX Web Worker (`< 50 ms`, `4.24 MB` total)**: Runs 4 quantized/FP32 ONNX models off the main UI thread inside a Workbox-precached Service Worker.
- **Personalized Drill Plans**: Offline `localStorage` 10-stroke × 9-zone weakness profiler generating progressive 2–4 week practice plans with 1-tap launch into Drill Mode.

---

## Dual-Tier Architecture

1. **Tier-1 — 100% Offline Tactical PWA (`frontend/`, GitHub Pages)**
   - React + TypeScript + Vite + Tailwind CSS + `vite-plugin-pwa` (Workbox `generateSW`), keeping the gzipped main-shell bundle well under the `200 KB` rural-network budget (`112.60 KB gz`).
   - All core tactical coaching, ONNX inference (`stroke_classifier.onnx`, `landing_mlp.onnx`, `win_predictor.onnx`, `kinematic_classifier.onnx`), multilingual voice cues, and drill planning operate completely offline.
2. **Tier-2 — Optional Cloud Video CV & Sync API (`src/api/`, Hugging Face Spaces)**
   - Slim FastAPI + OpenCV (`opencv-python-headless`) service mounted onto a lightweight Gradio status page (`deploy/hf_space/app.py`, port `7860` on Hugging Face Spaces; pinned to `127.0.0.1:6251` locally).
   - Provides `/api/v1/health`, `/api/v1/model/*`, opt-in `/api/v1/telemetry`, and disk-chunked `/api/v1/video/*` rally analysis.
   - **Graceful Cold-Start UX**: Automatically detects Hugging Face free-tier sleep (`503`/timeout), displays a localized *"Waking up cloud analyzer…"* status (`EN`/`ID`/`MS`/`TH`), and retries seamlessly within a 45-second wake-up budget — while Tier-1 offline coaching remains uninterrupted.

---

## Verified Benchmarks

All metrics below are sourced directly from committed repository manifests:

| Category | Metric | Verified Result | Source |
|---|---|---|---|
| **Dataset** | Total matches (train / val / test) | `42` (`30` / `6` / `6`) | [`data/processed/manifest.json`](data/processed/manifest.json) |
| **Dataset** | Total strokes (train / val / test) | `27,190` (`19,295` / `4,642` / `3,253`) | [`data/processed/manifest.json`](data/processed/manifest.json) |
| **Dataset** | Standardized classes & regional rows | `10` classes; `THA` 5,936 / `INA` 5,202 / `MAS` 4,016 / `OTHER` 12,036 | [`data/processed/manifest.json`](data/processed/manifest.json) |
| **Stroke Classifier** | Top-1 / Top-3 / Macro-F1 / MRR | `54.47%` / `95.54%` / `0.5215` / `0.7326` (`gate_passed: true`) | [`models/eval_report.json`](models/eval_report.json) |
| **Landing MLP** | Mean Euclidean Error / Top-2 Zone Acc | `1.5393m` / `69.17%` (`gate_passed: true`) | [`models/eval_report.json`](models/eval_report.json) |
| **Win Predictor** | Terminal ROC-AUC / Pearson r / MSE | `0.8419` / `0.5135` / `0.0725` (`gate_passed: true`) | [`models/eval_report.json`](models/eval_report.json) |
| **ONNX Footprint** | Total ONNX bundle (`4` models, opset 17) | `4.2379 MB` (`4,443,807` B vs `10.0 MB` budget) | [`models/onnx/manifest.json`](models/onnx/manifest.json) |
| **PWA Main Shell** | Gzipped Entry JS + CSS | `112.60 KB gz` vs `200 KB gz` strict CI budget | `frontend/scripts/check-bundle-budget.mjs` |

---

## Local Development Quickstart

### 1. Tier-1 Frontend PWA (Vite)

```bash
cd frontend
npm ci
npm run dev
```

To build and preview the production offline PWA locally (syncs `.onnx` and WebAssembly assets and verifies the `<= 200 KB gz` budget):

```bash
cd frontend
npm run build
npm run preview
```

### 2. Tier-2 FastAPI Backend (Pinned to `127.0.0.1:6251`)

> Local backend development is permanently pinned to **`127.0.0.1:6251`** (never port `8000`). Vite's `/api` proxy forwards directly to `http://127.0.0.1:6251`.

```bash
uv run uvicorn src.api.main:app --host 127.0.0.1 --port 6251 --reload
# or:
uv run python -m src.api.main
```

### 3. Automated Verification Suites

**Frontend (TypeScript, Vitest, subpath build, strict bundle budget, Chromium Playwright E2E):**

```bash
cd frontend
npm run typecheck
npm test
VITE_BASE_PATH=/ShuttleCoach/ npm run build
VITE_BASE_PATH=/ShuttleCoach/ node scripts/check-bundle-budget.mjs --strict
VITE_BASE_PATH=/ShuttleCoach/ npx playwright test
```

**Backend & ML Pipeline (`pytest`):**

```bash
.venv/bin/pytest tests/test_api.py tests/test_cv_worker.py -q
.venv/bin/pytest tests/test_models.py tests/test_onnx_export.py -q
```

For GitHub Pages and Hugging Face Spaces deployment instructions, see **[docs/DEPLOYMENT_GUIDE.md](docs/DEPLOYMENT_GUIDE.md)**.

---

## UN SDG 4 & 10 Social Impact

- **UN SDG 4 — Quality Education:** Turns elite tactical data from Southeast Asian badminton champions into plain-language visual, voice, and progressive drill instruction accessible to school coaches and youth academies without specialized sports-science training.
- **UN SDG 10 — Reduced Inequalities:** Eliminates the cost and connectivity barriers of commercial video-analytics suites by running full tactical inference locally on affordable Android/iOS smartphones over offline PWA caches (`< 115 KB gz` shell, `4.24 MB` ONNX models) in local Southeast Asian languages (`EN`, `ID`, `MS`, `TH`).
