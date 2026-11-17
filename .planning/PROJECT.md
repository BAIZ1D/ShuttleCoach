# ShuttleCoach SEA: AI Badminton Tactical Coaching PWA

## What This Is

ShuttleCoach SEA is an accessible, mobile-first Progressive Web App (PWA) and lightweight machine learning coaching system designed for grassroots badminton players and school coaches in rural Southeast Asia (Indonesia, Malaysia, Thailand). Trained on human-annotated stroke-level tactical sequences of elite Southeast Asian champions from the ShuttleSet dataset, it predicts optimal shot choices and court landing zones to maximize rally win probability from any court situation, democratizing elite sports coaching (supporting UN SDG 4 and SDG 10).

## Current State

**Current State: v1.0 shipped (2026-11-17)**

- **Codebase:** 6,595 LOC across Python (`src/`, `tests/`) and TypeScript/React (`frontend/`), 8 phases / 20 plans / 35 tasks completed.
- **ML & ONNX Engine:** 3-model tactical pipeline (`stroke_classifier.onnx`, `landing_mlp.onnx`, `win_predictor.onnx`) totaling 3.821 MB with `±1e-4` Python-vs-ONNX numerical parity, 95.54% Top-3 stroke accuracy, 70.52% Top-2 zone accuracy, and 0.8419 terminal ROC-AUC.
- **PWA Frontend & Offline:** Vite 6 + React 19 + TypeScript + Tailwind CSS 3.4 PWA (94,971 B gzipped main shell) with Workbox offline precaching and `onnxruntime-web` Web Worker inference.
- **Backend & Verification:** FastAPI Tier-2 service with model manifest registry, zero-PII telemetry ring buffer, and v2 video upload staging; 78 Python `pytest` and 55 Frontend `vitest` tests passing.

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

### Active

<!-- Current scope. Building toward these. -->

## Current Milestone: v2.0 Perception, Audio & Drills

**Goal:** Extend ShuttleCoach SEA with live on-device camera perception for Singles (4-point homography, pose ankle projection, shuttle tracking, kinematic shot classification), server-side recorded clip analysis, multilingual voice coaching cues, and personalized on-court drill generation.

**Target features:**
- **Lightweight On-Device Perception Pipeline (Singles Live & Drill Mode):** 4-point manual court calibration ($3 \times 3$ homography $H$), lightweight pose ankle projection (`MediaPipe Pose Lite` / `YOLOv8n-pose`), shuttle trajectory & hit-inflection detection, `< 0.5 MB` kinematic 1D-CNN / LightGBM incoming-shot classifier with event-driven triggering, and live 2D court radar.
- **Voice-Assisted Coaching Cues (`AUDIO-01`):** Ultra-short, non-blocking TTS audio cues (`EN`/`ID`/`MS`/`TH`) for live earbud/speaker feedback during drills and sparring.
- **Server-Side Video Clip Analysis (`CV-01`):** Complete the Phase 7 `/api/v1/video/upload-session` pipeline for chunked MP4/H.264 clip upload and post-match stroke/coordinate extraction.
- **Personalized Training Drill Generator (`DRILL-01`):** Multi-week on-court drill plans generated from logged/observed tactical weaknesses.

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
*Last updated: 2026-11-17 after v2.0 milestone start*
