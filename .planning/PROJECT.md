# ShuttleCoach SEA: AI Badminton Tactical Coaching PWA

## What This Is

ShuttleCoach SEA is an accessible, mobile-first Progressive Web App (PWA) and lightweight machine learning coaching system designed for grassroots badminton players and school coaches in rural Southeast Asia (Indonesia, Malaysia, Thailand). Trained on human-annotated stroke-level tactical sequences of elite Southeast Asian champions from the ShuttleSet dataset, it predicts optimal shot choices and court landing zones to maximize rally win probability from any court situation, democratizing elite sports coaching (supporting UN SDG 4 and SDG 10).

## Current State

**Current State: v2.0 shipped (2026-11-17)**

- **Codebase:** 19,187 LOC across Python (`src/`, `tests/`) and TypeScript/React (`frontend/src/`), 13 phases completed across `v1.0` (8 phases, 20 plans) and `v2.0` (5 phases, 9 plans).
- **ML & ONNX Engine:** 4-model offline ONNX bundle (`stroke_classifier.onnx`, `landing_mlp.onnx`, `win_predictor.onnx`, plus `437 KB` `kinematic_classifier.onnx` at 93.97% Top-3 accuracy) with `±1e-4` Python-vs-ONNX numerical parity.
- **On-Device Perception & Audio:** Pure TypeScript 8x8 DLT 4-point court calibration, lazy-loaded `@mediapipe/tasks-vision` `PoseLandmarker` Lite + 3-frame/Kalman shuttle hit detection feeding a live 2D court radar, and multilingual Web Speech API TTS (`EN`/`ID`/`MS`/`TH`) with iOS gesture unlock, 1.8s cooldown, and automatic visual/haptic fallback.
- **PWA Frontend & Offline:** Vite 6 + React 19 + TypeScript + Tailwind CSS 3.4 PWA (`99,171 B` gzipped main shell) with Workbox offline precaching, `onnxruntime-web` Web Worker inference, and offline 10-stroke x 9-zone personalized drill planner.
- **Backend & Video Analysis:** FastAPI Tier-2 service with model manifest registry, zero-PII telemetry ring buffer, disk-chunked MP4/H.264 upload endpoints (`PUT .../chunks/{idx}`, `POST .../finalize`, `GET .../sessions/{id}`), and bounded-memory streaming CV worker.

## Current Milestone: v2.1 Mobile UX Overhaul, Visual Redesign & Reliability

**Goal:** Audit and resolve all existing UI/state conflicts, eliminate mobile screen clipping, redesign ShuttleCoach SEA with an authentic BWF Tournament Court aesthetic and plain-language visual coaching (incoming + numbered/percentage return arrows), decouple Live Camera and Video Analysis into a persistent collapsible dock, and establish automated + real-device validation.

**Target features:**
- **In-Depth Codebase Audit & Conflict Resolution** — Systematic audit and resolution of layout overflows, modal teardown/state conflicts, and mobile interaction bugs across the frontend and perception/video pipelines.
- **Zero-Clipping Mobile Responsive Architecture** — Strict phone-viewport layout guarantees (360px–428px+, safe-area insets, zero horizontal/vertical clipping or control overlap).
- **Authentic BWF Tournament Court & Visual Redesign** — Rich green/teal tournament mat, crisp regulation lines, clearly divided & labeled tactical court zones, and clean slate/warm-neutral coaching chrome replacing generic AI styling.
- **Intuitive Shot Visualization & Plain-Language UX** — Distinct incoming shot arrow, numbered (`#1`, `#2`, `#3`) predicted return arrows with landing targets and win/confidence percentages, and human-friendly labels replacing cryptic acronyms across `EN`/`ID`/`MS`/`TH`.
- **Collapsible Split / Mini-Player Dock for Live Camera & Video** — Persistent dockable top strip/PIP so Live Camera and Video Analysis keep running and updating the tactical court live without blocking the board or breaking when minimized.
- **Automated & Real-Device Validation Suite** — Multi-viewport mobile clipping/overflow checks (Playwright), E2E dock-to-court state tests, and a real-phone validation protocol.

## Core Value

Deliver instant, high-accuracy tactical shot and landing zone recommendations that maximize point-winning probability directly on grassroots smartphones, functioning completely offline without expensive coaching staff or cloud computing overhead.

## Requirements

### Validated

<!-- Shipped and confirmed valuable. -->

- ✓ **Software Engineering Documentation & Diagrams**: Complete software engineering specification suite including Formal SRS, Use Case Diagram, System Architecture Diagram, Sequence Diagrams, and Data Flow Diagrams — v1.0 (Phase 1)
- ✓ **Regional Data Extraction & Preprocessing Pipeline**: Extract, filter, and clean stroke-level rally records and metric court-grid coordinates for Indonesian, Malaysian, and Thai players from `ShuttleSet` and `ShuttleSet22` — v1.0 (Phase 2)
- ✓ **Tactical Feature Engineering**: Construct normalized state vectors capturing player position $(x, y)$, opponent position $(x, y)$, incoming shot type, landing area grid, ball round, score, and rally outcome with stratified parquet splits — v1.0 (Phase 2)
- ✓ **Tactical Machine Learning Model**: Train lightweight predictive models (LightGBM + PyTorch Dual-Head `LandingMLP`) modeling stroke distribution, landing zone, and discounted rally win probability with INA/MAS/THA playstyle conditioning — v1.0 (Phase 3)
- ✓ **Model Optimization & ONNX Export**: Export tactical policy models to ONNX format (`3.821 MB` total bundle) with automated `±1e-4` Python-vs-ONNX numerical parity verification — v1.0 (Phase 4)
- ✓ **Interactive Tactical Court Board PWA**: Mobile-responsive Progressive Web App with BWF singles court SVG, multi-touch player pucks, Top-3 Bezier trajectory overlays, 4-language coaching cards (`EN`/`ID`/`MS`/`TH`), and Workbox offline caching via `onnxruntime-web` — v1.0 (Phases 5-6)
- ✓ **Dual-Tier System Architecture**: Local-first client-side inference engine paired with a modular FastAPI backend service for model distribution and zero-PII telemetry sync — v1.0 (Phase 7)
- ✓ **Smartphone Video Upload Roadmap Staging**: Clean software interface abstraction and `POST /api/v1/video/upload-session` API contract for future v2 video clip stroke tracking — v1.0 (Phase 7)
- ✓ **4-Point DLT Homography & Kinematic Shot Classifier**: Pure TypeScript 8x8 DLT court calibration (`0 KB` OpenCV.js) and `437 KB` ONNX kinematic incoming-shot classifier (`CAM-01`, `CAM-04`) — v2.0 (Phase 9)
- ✓ **On-Device Live Perception Engine & 2D Radar**: Lazy-loaded `@mediapipe/tasks-vision` `PoseLandmarker` Lite ankle/wrist projection and 3-frame + Kalman shuttle hit-inflection detection driving a live 2D court radar (`CAM-02`, `CAM-03`) — v2.0 (Phase 10)
- ✓ **Voice-Assisted Coaching Cues (TTS)**: Multilingual (`EN`/`ID`/`MS`/`TH`) Web Speech API callouts with iOS gesture unlock, 1.8s cooldown, and automatic visual/haptic offline fallback (`AUDIO-01`, `AUDIO-02`, `AUDIO-03`) — v2.0 (Phase 11)
- ✓ **Server-Side Video Clip Analysis**: Disk-chunked FastAPI MP4/H.264 upload endpoints, bounded-memory streaming CV worker, and lazy-loaded `VideoAnalysisModal` with offline sample timeline fallback (`CV-01`, `CV-02`, `CV-03`) — v2.0 (Phase 12)
- ✓ **Personalized Drill Generator & v2.0 Verification**: Local-first 10-stroke x 9-zone weakness profiler, multi-week drill planner integrated with Drill Mode and audio cues, and automated v2.0 verification (`DRILL-01`, `DRILL-02`, `EVAL2-01`) — v2.0 (Phase 13)
- ✓ **Codebase Reliability Fixes & Zero-Clipping Mobile Shell**: Aligned drill stroke callouts with `policy_config.json`, wired atomic `applyRadarUpdate` with separate shuttle coordinates and 600ms debounced weakness profiling, eliminated `AUDIO-01` / staging-handshake / duplicate-trigger UI conflicts, and established a 4-row `h-[100dvh]` safe-area mobile shell with responsive modals/sheets/toasts (`FIX-01`–`FIX-04`, `LAY-01`–`LAY-03`) — v2.1 (Phase 14)
- ✓ **Persistent Collapsible Split / Mini-Player Media Dock**: Lifted Live Camera and Video Analysis into a lazy-mounted `PersistentMediaDockHost` controlled by `useMediaDockController` (`108.10 kB` gzipped main shell ≤ `200 KB`), preserving a single `<video playsInline muted>` node across expanded/minimized transitions and collapsing Video Analysis into a 56px `< Prev | Shot N/M | Next >` rally stepper (`DOCK-01`, `DOCK-02`, `DOCK-03`) — v2.1 (Phase 17)
- ✓ **Automated Multi-Viewport Playwright Suite & Real-Device Validation**: Installed Playwright Chromium with Vitest `e2e/**` isolation, verified 256 Full Cartesian states (4 phone viewports × 4 languages × 2 themes × 8 surfaces + dual safe-area profiles), Live Camera `<video>` MediaStream & Video Analysis stepper persistence, 32 rendered zero-jargon sweeps, `110.55 KB gz` (`<= 200 KB`) bundle-budget guardrail with isolated lazy chunks, `preview:lan` script, and 6-section `REAL-DEVICE-QA-PROTOCOL.md` (`QA-01`, `QA-02`, `QA-03`) — v2.1 (Phase 18)

### Active

<!-- Current scope. Building toward these. -->

- [ ] Authentic BWF Tournament Court visual redesign with clearly divided tactical zones and non-generic coaching chrome (remove AI-like icons such as thunderbolt/barbell/sparkle and pill badges; use clean, tried-and-tested sports app UI patterns)
- [ ] Intuitive incoming-shot + numbered/percentage return-shot arrow visualization and plain-language UI copy (replacing cryptic acronyms)

### Out of Scope

<!-- Explicit boundaries. Includes reasoning to prevent re-adding. -->

- **Native App Store Binaries (iOS/Android)** — PWA eliminates app store friction, download barriers, and device storage overhead for rural students with entry-level smartphones.
- **Heavy Deep RL / Large Foundation Models** — High compute and memory footprint violate MacBook M1 (8GB RAM) and mobile browser constraints.
- **Doubles Match Tactical Modeling (`DOUBLES-01`)** — Deferred to `v2.1` so `v2.0` focuses cleanly on Singles CV perception, audio coaching, and drills.

## Context

- **Problem Space**: Badminton is a cornerstone sport in Southeast Asia, but rural schools suffer from a severe scarcity of certified coaches, entrenching disparities against well-funded urban academies.
- **Dataset Foundation**: Dual CoachAI corpora comprising `ShuttleSet` (KDD 2023, 2018-2021 matches, 36,492 strokes) and the expanded `ShuttleSet22` (IJCAI 2023, 2022 matches, 33,612 strokes), combining for over 70,000 human-annotated strokes with synchronized homography matrices and metric court coordinates.
- **Target Champions**: Key Southeast Asian singles players across both datasets, notably Anthony Sinisuka Ginting (INA), Jonatan Christie (INA), Chico Aura Dwi Wardoyo (INA), Gregoria Mariska Tunjung (INA), Lee Zii Jia (MAS), Liew Daren (MAS), Kunlavut Vitidsarn (THA), Ratchanok Intanon (THA), Busanan Ongbamrungphan (THA), and Pornpawee Chochuwong (THA).
- **Global Goals**: Directly supports UN SDG 4 (Quality Education through sports pedagogy) and SDG 10 (Reduced Inequalities by closing the urban-rural coaching divide); documented in `.planning/reports/UN_SDG_IMPACT_REPORT.md`.

## Constraints

- **Compute / Hardware**: Must train and evaluate smoothly on Apple Silicon (MacBook M1, 8GB RAM, MPS acceleration) without out-of-memory errors.
- **Client Performance**: Inference in the PWA must execute under 50ms locally on mobile browsers using ONNX Runtime Web / WebAssembly.
- **Connectivity**: Primary tactical board and coaching advice must function 100% offline via Service Worker and local model assets.
- **Engineering Rigor**: Full software development lifecycle documentation with standard UML/Mermaid diagrams.

## Key Decisions

| Decision | Rationale | Outcome |
|----------|-----------|---------|
| Hybrid Win-Rate Policy | Pure imitation learning mimics suboptimal shots played under pressure; pure RL suffers off-policy instability on observational data. Hybrid scoring evaluates elite shot distributions against win conversion. | ✓ Good |
| Interactive Court Board for v1 | Immediate, intuitive, zero-latency input for players and school coaches that works on any budget smartphone without CV overhead. | ✓ Good |
| Dual-Tier Local-First Architecture | Local in-browser ONNX inference provides offline reliability in rural schools; optional FastAPI backend enables sync and advanced roadmap features. | ✓ Good |
| Progressive Web App (PWA) | Instant access via URL/QR code, zero installation barrier, works across iOS and Android with offline caching. | ✓ Good |
| Pure TypeScript 8x8 DLT Homography | Eliminates OpenCV.js WASM overhead while projecting camera pixels to BWF singles meters (`[0, 5.18m] x [0, 13.40m]`). | ✓ Good |
| Compact LightGBM Kinematic Classifier | `max_depth=5, n_estimators=40, num_leaves=15` keeps `kinematic_classifier.onnx` at `437 KB` (`<= 512 KB`) with 93.97% Top-3 accuracy. | ✓ Good |
| Lazy-Loaded Perception & Modal Code Splitting | Keeps initial PWA main-shell gzipped bundle at `99,171 B` (`<= 200 KB`) while loading MediaPipe PoseLandmarker and modals on demand. | ✓ Good |
| Disk-Backed Chunked Video CV Worker | Streams 1 MB chunks to `tempfile.mkdtemp` and reads frames via `cv2.VideoCapture` from disk path with `try/finally` cleanup to stay within M1 8GB RAM. | ✓ Good |

## Evolution

This document evolves at phase transitions and milestone boundaries.

**After each phase transition** (via `/gsd-transition`):
1. Requirements invalidated? → Move to Out of Scope with reason
2. Requirements validated? → Move to Validated with phase reference
3. New requirements emerged? → Add to Active
4. Decisions to log? → Add to Key Decisions
5. "What This Is" still accurate? → Update if drifted

**After each milestone** (via `/gsd-complete-milestone`):
1. Full review of all sections
2. Core Value check — still the right priority?
3. Audit Out of Scope — reasons still valid?
4. Update Context with current state

---
*Last updated: 2026-12-08 after Phase 18 completion (Automated Multi-Viewport Playwright Suite & Real-Device Validation)*
