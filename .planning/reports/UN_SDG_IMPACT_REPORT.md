# ShuttleCoach SEA: UN SDG 4 & SDG 10 Impact Report

**Project:** ShuttleCoach SEA — Offline-First AI Badminton Tactical Coaching PWA  
**Date:** 2026-11-17  
**Version:** `1.0.0`  
**Alignment:** United Nations Sustainable Development Goals **SDG 4 (Quality Education)** & **SDG 10 (Reduced Inequalities)**  

---

## 1. Executive Summary

Across Southeast Asia, badminton is a flagship school and community sport, yet structured tactical coaching remains heavily concentrated in urban national training centers and private academies in Indonesia (`INA`), Malaysia (`MAS`), and Thailand (`THA`). Rural schools and grassroots clubs frequently operate without certified tactical coaches, reliable broadband internet, or access to paid analytics software.

**ShuttleCoach SEA** bridges this divide by packaging elite championship tactical intelligence—trained on 42 human-annotated matches (`27,190` strokes) from the ShuttleSet dataset—into a **100% offline Progressive Web App (PWA)**. By executing three ONNX models (`3.821 MB` total ONNX weight footprint) directly inside mobile browsers via WebAssembly (`onnxruntime-web`), the system delivers real-time shot recommendations (`95.54%` Top-3 accuracy, `0.7326` MRR), court landing predictions (`1.5393m` mean error, `69.17%` Top-2 zone accuracy), and rally win-probability estimates (`0.8419` terminal ROC-AUC) with zero server compute, zero subscription fees, and a `94,971` byte (`95,416` bytes including `index.html`) gzipped main shell.

---

## 2. UN SDG 4 Alignment — Quality Education

**SDG 4 Target Focus:** *Ensure inclusive and equitable quality education and promote lifelong learning opportunities for all* (specifically equitable physical education pedagogy, youth skill acquisition, and accessible learning tools).

### 2.1 How ShuttleCoach SEA Advances SDG 4

| Educational Barrier in Grassroots Sports | ShuttleCoach SEA Solution | Verified Evidence / Artifact |
|---|---|---|
| **Absence of tactical literacy in school PE** | Interactive 2D BWF singles court board (`CourtCanvas.tsx`) visualizes flight trajectories, target landing zones, and expected rally win-probability shifts in real time. | `frontend/src/components/CourtCanvas.tsx`, `CourtOverlay.tsx` |
| **Technical jargon & language barriers** | Plain-language youth coaching cues localized across **4 languages** (`EN` English, `ID` Bahasa Indonesia, `MS` Bahasa Melayu, `TH` ภาษาไทย) via `CoachingPeekBar.tsx`. | `08-UAT.md` Section 4.2, `frontend/src/i18n/` |
| **Lack of region-relevant pedagogy** | Playstyle conditioning (`Neutral`, `INA` deception/net, `MAS` power attack, `THA` placement/rally) teaches students distinct tactical archetypes from Southeast Asian champions. | `data/processed/manifest.json` (`THA` 5,936; `INA` 5,202; `MAS` 4,016 rows) |
| **Passive vs. experiential learning** | Multi-touch draggable player/opponent pucks and a 10-class `RadialStrokeWheel` allow coaches and students to test "what-if" court scenarios directly on court. | `08-UAT.md` Section 3 (`>= 48px` touch targets) |

### 2.2 Tactical Accuracy & Pedagogical Reliability

For a coaching aid to be educationally trustworthy, its top recommendations must reflect genuine high-percentage championship decisions rather than random heuristics. Evaluated on the held-out test split (`data/processed/test.parquet`: 6 unseen matches, `3,253` stroke rows, `929` terminal rows) in `models/eval_report.json`:

- **Stroke Classifier (10 standardized classes):**
  - **Top-3 Accuracy:** `0.955426` (**95.54%**) — in over 19 out of 20 rally states, the ground-truth elite shot appears among the top 3 suggested tactical options.
  - **Top-1 Accuracy:** `0.544728` (**54.47%**)
  - **Mean Reciprocal Rank (MRR):** `0.732613`
  - **Macro-F1:** `0.521506` | **Log-Loss:** `1.066129`
- **Landing Zone & Coordinate Predictor (`landing_mlp`):**
  - **Mean Euclidean Error:** `1.539331m` across the standardized BWF singles court (`13.4m × 5.18m`).
  - **Top-2 Zone Accuracy:** `0.691669` (**69.17%**)
- **Rally Win-Probability Estimator (`win_predictor`, `gamma = 0.9`, `horizon_cap = 20`):**
  - **Terminal ROC-AUC:** `0.841858`
  - **Pearson r:** `0.513462` | **MSE:** `0.072524`
- **Automated Gate Status:** `all_gates_passed: true`

---

## 3. UN SDG 10 Alignment — Reduced Inequalities

**SDG 10 Target Focus:** *Reduce inequality within and among countries* by removing socioeconomic, geographic, and digital-infrastructure barriers to elite sports technology.

### 3.1 Removing Infrastructure & Cost Barriers

1. **Zero-Cost, Zero-Cloud-Dependency Architecture (Tier-1 Offline PWA):**
   - Rural school courts frequently lack cellular data or Wi-Fi. Using `vite-plugin-pwa` (`PWA v2.0.0`, `mode: generateSW`), all 22 application and ML assets (`19170.19 KiB` total precache, including the Wasm runtime and all 3 `.onnx` models) are cached locally in the browser for 100% offline execution.
   - An optional Tier-2 FastAPI backend (`src/api/main.py`) exists strictly for non-blocking model metadata, opt-in anonymous telemetry, and v2 video upload staging; when offline or unconfigured, core coaching continues uninterrupted.

2. **2G/3G-Friendly Main Shell & Compact ONNX Footprint:**
   - **Main-Shell Gzipped Bundle:** `94,971` bytes JS + CSS (`46.37%` of the `204,800`-byte / 200 KiB budget), or `95,416` bytes including `index.html` (`46.59%` of budget).
   - **ONNX Model Bundle (`models/onnx/manifest.json`):** `4,006,586` bytes (**3.821 MB**) total across 3 FP32 models—well below the `10.0 MB` mobile download budget even without INT8 quantization:
     - `stroke_classifier.onnx`: `2,774,279` bytes
     - `landing_mlp.onnx`: `305,170` bytes
     - `win_predictor.onnx`: `927,137` bytes
     - `policy_config.json`: `6,503` bytes

3. **Entry-Level Smartphone Accessibility:**
   - Verified via static CSS/DOM and Tailwind layout inspection (`08-UAT.md` Section 3) across `360×640`, `390×844`, and `428×926` smartphone viewports with zero horizontal overflow and `>= 48px` touch targets on primary interactive controls (pucks, `RadialStrokeWheel`, `CoachingPeekBar`, and `SettingsDrawer`).
   - Off-main-thread Web Worker (`onnxWorker-CoqPwzz0.js`, `119,653` B gzipped) isolates Wasm inference from UI touch gestures.

---

## 4. Verified Technical Benchmarks Summary

All figures below are sourced directly from committed repository artifacts (`data/processed/manifest.json`, `models/eval_report.json`, `models/onnx/manifest.json`, and `.planning/phases/08-system-verification-uat-un-sdg-impact-report/08-UAT.md`):

| Domain | Metric | Observed Value | Target / Budget | Source Artifact |
|---|---|---|---|---|
| **Dataset** | Total matches (train / val / test) | `42` (`30` / `6` / `6`) | — | `data/processed/manifest.json` |
| **Dataset** | Total strokes (train / val / test) | `27,190` (`19,295` / `4,642` / `3,253`) | — | `data/processed/manifest.json` |
| **Dataset** | Standardized stroke classes | `10` classes | — | `data/processed/manifest.json` |
| **Dataset** | Regional stroke rows | `THA`: 5,936; `INA`: 5,202; `MAS`: 4,016; `OTHER`: 12,036 | — | `data/processed/manifest.json` |
| **ML Eval** | Stroke Top-1 / Top-3 / MRR | `54.47%` / `95.54%` / `0.7326` | `gate_passed: true` | `models/eval_report.json` |
| **ML Eval** | Landing Euclidean Error / Top-2 Zone | `1.5393m` / `69.17%` | `gate_passed: true` | `models/eval_report.json` |
| **ML Eval** | Win Prob Terminal ROC-AUC / Pearson r | `0.8419` / `0.5135` | `gate_passed: true` | `models/eval_report.json` |
| **ONNX** | Total ONNX model size | `3.821 MB` (`4,006,586` B) | `<= 10.0 MB` | `models/onnx/manifest.json` |
| **PWA** | Main-shell gzipped size (JS+CSS / +HTML) | `94,971` B / `95,416` B | `<= 204,800` B | `08-UAT.md` |
| **QA** | Python `pytest` suite | `78 passed, 1 warning` (`13.17s`) | 0 failures | `08-UAT.md` |
| **QA** | Frontend `tsc` + `vitest` + `vite build` | `0` TS errors; `55/55` tests (`12` files) | 0 failures | `08-UAT.md` |

---

## 5. Limitations & Responsible AI

To maintain scientific transparency and prevent misuse in grassroots coaching:

1. **Singles-Only Scope (v1):** The ShuttleSet training corpus (`27,190` strokes) consists exclusively of singles matches. Doubles formations (`DOUBLES-01`) are deferred to v2 to avoid extrapolating invalid 4-player positioning.
2. **10 Standardized Stroke Classes:** Original fine-grained ShuttleSet labels were consolidated into 10 standardized tactical stroke classes (`net shot`, `lob`, `defensive shot`, `smash`, `drop`, `short service`, `clear`, `push/rush`, `drive`, `long service`) to ensure robust class support and reliable mobile calibration.
3. **FP32 Unquantized ONNX Export:** `models/onnx/manifest.json` records `quantized: false` because the FP32 bundle (`3.821 MB`) already fits well inside the `10.0 MB` budget while preserving exact Python-to-ONNX numerical parity.
4. **Verification Scope Note:** Automated verification (`78` Python tests, `55` Vitest tests, `tsc`, `vite build`, and gzipped bundle measurement) passed in full. Because Playwright/Chromium was unavailable in the verification environment (`NO_PLAYWRIGHT`), mobile responsiveness was audited via structured static CSS/DOM inspection, while live physical-device Airplane Mode reload and steady-state `< 50ms` Wasm latency checks are documented in the manual UAT checklist (`08-UAT.md` Section 4).
5. **Advisory Role & Staged v2 Roadmap:** Tactical recommendations are decision-support aids for coaches and players, not deterministic guarantees. Future v2 work (`CV-01` server-side TrackNet + YOLOv8-pose video analysis, `AUDIO-01` ID/MS/TH voice cues, `DRILL-01` personalized drill generation) will expand accessibility without compromising v1's offline-first core.
