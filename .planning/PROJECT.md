# ShuttleCoach SEA: AI Badminton Tactical Coaching PWA

## What This Is

ShuttleCoach SEA is an accessible, mobile-first Progressive Web App (PWA) and lightweight machine learning coaching system designed for grassroots badminton players and school coaches in rural Southeast Asia (Indonesia, Malaysia, Thailand). Trained on human-annotated stroke-level tactical sequences of elite Southeast Asian champions from the ShuttleSet dataset, it predicts optimal shot choices and court landing zones to maximize rally win probability from any court situation, democratizing elite sports coaching (supporting UN SDG 4 and SDG 10).

## Core Value

Deliver instant, high-accuracy tactical shot and landing zone recommendations that maximize point-winning probability directly on grassroots smartphones, functioning completely offline without expensive coaching staff or cloud computing overhead.

## Requirements

### Validated

<!-- Shipped and confirmed valuable. -->

(None yet — ship to validate)

### Active

<!-- Current scope. Building toward these. -->

- [ ] **Regional Data Extraction & Preprocessing Pipeline**: Extract, filter, and clean stroke-level rally records and court-grid coordinates for Indonesian, Malaysian, and Thai players from both the original `ShuttleSet` and expanded `ShuttleSet22` datasets (`CoachAI-Projects`).
- [ ] **Tactical Feature Engineering**: Construct state representations capturing current player position $(x, y)$, opponent position $(x, y)$, incoming shot type, landing area grid, ball round, score, and rally outcome.
- [ ] **Tactical Machine Learning Model**: Train lightweight predictive models (LightGBM / XGBoost / PyTorch MLP) modeling win probability conditioned on shot selection and court landing zone.
- [ ] **Model Optimization & ONNX Export**: Quantize and export the tactical policy engine to ONNX format for efficient, sub-50ms client-side inference on mobile web browsers.
- [ ] **Interactive Tactical Court Board PWA**: Build a mobile-responsive Progressive Web App with an interactive badminton court grid for intuitive rally input, immediate visual tactical overlay, and offline caching via Service Workers.
- [ ] **Dual-Tier System Architecture**: Local-first client-side inference engine paired with a modular FastAPI backend service for model updates, telemetry, and future heavy processing.
- [ ] **Smartphone Video Upload Roadmap Staging**: Clean software interface abstraction and API contract for future video clip stroke tracking (v2) without complicating v1.
- [ ] **Software Engineering Documentation & Diagrams**: Complete software engineering specification suite including Functional/Non-Functional Requirements, Use Case Diagram, System Architecture Diagram, Sequence Diagrams, and Data Flow Diagrams.

### Out of Scope

<!-- Explicit boundaries. Includes reasoning to prevent re-adding. -->

- **Native App Store Binaries (iOS/Android)** — PWA eliminates app store friction, download barriers, and device storage overhead for rural students with entry-level smartphones.
- **Client-Side Heavy Video Pose/Shuttle Tracking in v1** — Frame-by-frame deep learning CV models (TrackNet, YOLOv8 pose) exceed low-end smartphone browser limits; staged for v2 backend processing.
- **Heavy Deep RL / Large Foundation Models** — High compute and memory footprint violate MacBook M1 (8GB RAM) and mobile browser constraints.
- **Doubles Match Analysis in v1** — ShuttleSet singles dataset provides the verified baseline; doubles involves distinct 4-player coordination dynamics deferred to future milestones.

## Context

- **Problem Space**: Badminton is a cornerstone sport in Southeast Asia, but rural schools suffer from a severe scarcity of certified coaches, entrenching disparities against well-funded urban academies.
- **Dataset Foundation**: Dual CoachAI corpora comprising `ShuttleSet` (KDD 2023, 2018-2021 matches, 36,492 strokes) and the expanded `ShuttleSet22` (IJCAI 2023, 2022 matches, 33,612 strokes), combining for over 70,000 human-annotated strokes with synchronized homography matrices and metric court coordinates.
- **Target Champions**: Key Southeast Asian singles players across both datasets, notably Anthony Sinisuka Ginting (INA), Jonatan Christie (INA), Chico Aura Dwi Wardoyo (INA), Gregoria Mariska Tunjung (INA), Lee Zii Jia (MAS), Liew Daren (MAS), Kunlavut Vitidsarn (THA), Ratchanok Intanon (THA), Busanan Ongbamrungphan (THA), and Pornpawee Chochuwong (THA).
- **Global Goals**: Directly supports UN SDG 4 (Quality Education through sports pedagogy) and SDG 10 (Reduced Inequalities by closing the urban-rural coaching divide).

## Constraints

- **Compute / Hardware**: Must train and evaluate smoothly on Apple Silicon (MacBook M1, 8GB RAM, MPS acceleration) without out-of-memory errors.
- **Client Performance**: Inference in the PWA must execute under 50ms locally on mobile browsers using ONNX Runtime Web / WebAssembly.
- **Connectivity**: Primary tactical board and coaching advice must function 100% offline via Service Worker and local model assets.
- **Engineering Rigor**: Full software development lifecycle documentation with standard UML/Mermaid diagrams.

## Key Decisions

| Decision | Rationale | Outcome |
|----------|-----------|---------|
| Hybrid Win-Rate Policy | Pure imitation learning mimics suboptimal shots played under pressure; pure RL suffers off-policy instability on observational data. Hybrid scoring evaluates elite shot distributions against win conversion. | — Pending |
| Interactive Court Board for v1 | Immediate, intuitive, zero-latency input for players and school coaches that works on any budget smartphone without CV overhead. | — Pending |
| Dual-Tier Local-First Architecture | Local in-browser ONNX inference provides offline reliability in rural schools; optional FastAPI backend enables sync and advanced roadmap features. | — Pending |
| Progressive Web App (PWA) | Instant access via URL/QR code, zero installation barrier, works across iOS and Android with offline caching. | — Pending |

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
*Last updated: 2026-11-12 after initialization*
