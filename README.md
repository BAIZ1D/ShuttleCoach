# ShuttleCoach SEA

**Offline-first AI badminton tactical coaching Progressive Web App (PWA) for grassroots players and school coaches across Southeast Asia**, supporting **UN SDG 4 (Quality Education)** and **UN SDG 10 (Reduced Inequalities)**.

ShuttleCoach SEA trains on human-annotated stroke-level sequences from elite Southeast Asian champions in the ShuttleSet dataset and runs **100% locally in mobile browsers** via `onnxruntime-web` (WebAssembly)—delivering real-time shot recommendations, landing zone predictions, and rally win-probability estimates without cloud compute, paid subscriptions, or internet connectivity.

---

## Architecture Overview

ShuttleCoach SEA uses a **Dual-Tier Architecture** (see [SRS.md](.planning/specs/SRS.md) and [DIAGRAMS.md](.planning/specs/DIAGRAMS.md)):

1. **Tier-1: 100% Offline Tactical PWA (`frontend/`)**
   - Built with React, TypeScript, Vite, Tailwind CSS, and `vite-plugin-pwa` (Workbox `generateSW`, precaching `22 entries` / `19170.19 KiB`).
   - Interactive 2D BWF singles court (`13.4m × 5.18m`) with multi-touch draggable player/opponent pucks, a 10-class `RadialStrokeWheel`, regional playstyle conditioning (`Neutral`, `INA`, `MAS`, `THA`), and plain-language youth coaching cues in **English (`EN`)**, **Bahasa Indonesia (`ID`)**, **Bahasa Melayu (`MS`)**, and **Thai (`TH`)**.
   - Executes three ONNX models (`stroke_classifier.onnx`, `landing_mlp.onnx`, `win_predictor.onnx` — `3.821 MB` total) inside an off-main-thread Web Worker (`onnxWorker`) via WebAssembly.

2. **Tier-2: Optional FastAPI Sync & Staging API (`src/api/`)**
   - Lightweight FastAPI service (`src/api/main.py`) exposing `/api/v1/health`, model manifest/versioning (`/api/v1/model/*`), opt-in anonymous rally telemetry (`/api/v1/telemetry`), and v2 video upload staging (`/api/v1/video/*`).
   - Completely optional: when offline or unconfigured, Tier-1 coaching remains 100% functional.

For the formal impact analysis, see the [UN SDG 4 & 10 Impact Report](.planning/reports/UN_SDG_IMPACT_REPORT.md).

---

## Verified Benchmarks

All metrics below are verified directly from committed manifests (`data/processed/manifest.json`, `models/eval_report.json`, `models/onnx/manifest.json`) and [08-UAT.md](.planning/phases/08-system-verification-uat-un-sdg-impact-report/08-UAT.md):

| Category | Metric | Verified Result | Source |
|---|---|---|---|
| **Dataset** | Total matches (train / val / test) | `42` (`30` / `6` / `6`) | `data/processed/manifest.json` |
| **Dataset** | Total strokes (train / val / test) | `27,190` (`19,295` / `4,642` / `3,253`) | `data/processed/manifest.json` |
| **Dataset** | Standardized classes & regional rows | `10` classes; `THA` 5,936 / `INA` 5,202 / `MAS` 4,016 / `OTHER` 12,036 | `data/processed/manifest.json` |
| **Stroke Classifier** | Top-1 / Top-3 / Macro-F1 / MRR | `54.47%` / `95.54%` / `0.5215` / `0.7326` (`gate_passed: true`) | `models/eval_report.json` |
| **Landing MLP** | Mean Euclidean Error / Top-2 Zone Acc | `1.5393m` / `69.17%` (`gate_passed: true`) | `models/eval_report.json` |
| **Win Predictor** | Terminal ROC-AUC / Pearson r / MSE | `0.8419` / `0.5135` / `0.0725` (`gate_passed: true`) | `models/eval_report.json` |
| **ONNX Footprint** | Total ONNX bundle (`3` models, FP32) | `3.821 MB` (`4,006,586` B vs `10.0 MB` budget) | `models/onnx/manifest.json` |
| **PWA Main Shell** | Gzipped JS+CSS (`+index.html`) | `94,971` B (`95,416` B) vs `204,800` B budget | `08-UAT.md` |
| **Test Suites** | Python `pytest` / Frontend `vitest` | `78 passed` (`13.17s`) / `55 passed` (`12` files, `8.68s`) | `08-UAT.md` |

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
.venv/bin/uvicorn src.api.main:app --reload --port 8000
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

## v2 Roadmap

Tracked in [REQUIREMENTS.md](.planning/REQUIREMENTS.md) for future releases beyond the v1 offline singles core:

- **`CV-01` (Server-Side Video Pipeline):** TrackNet + YOLOv8-pose processing of uploaded smartphone clips to automatically extract shuttle trajectories, stroke types, and player coordinates.
- **`DOUBLES-01` (Doubles Tactical Modeling):** Extend tactical prediction and court formations to men's, women's, and mixed doubles.
- **`AUDIO-01` (Multilingual Voice Cues):** Synthesized voice-assisted coaching cues in Indonesian (`ID`), Malay (`MS`), and Thai (`TH`).
- **`DRILL-01` (Personalized Drill Generator):** Multi-week on-court training drills generated from logged tactical deficiencies.
