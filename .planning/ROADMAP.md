# Roadmap: ShuttleCoach SEA

## Overview

ShuttleCoach SEA is built through 8 structured, horizontal software engineering phases. Starting with rigorous Software Engineering specifications and diagrams, the project progresses through regional data engineering on ShuttleSet, lightweight tactical model training on Apple Silicon M1, INT8 ONNX quantization, mobile-first PWA interactive court development, client-side offline WebAssembly inference, dual-tier FastAPI backend staging, and comprehensive end-to-end verification with UN SDG impact analysis.

## Phases

- [x] **Phase 1: Software Engineering Specification & Architecture Diagrams** - Formal SRS, Use Case Diagrams, System Architecture, and Sequence/Data Flow Diagrams. (completed 2026-11-12)
- [x] **Phase 2: Regional Data Extraction & Preprocessing Pipeline** - Filter INA/MAS/THA from ShuttleSet & ShuttleSet22, homography projection to court meters, data cleaning, and feature tensors. (completed 2026-11-12)
- [x] **Phase 3: Tactical ML Model Development & Evaluation** - Train lightweight stroke classification, landing grid regression, and win-probability models with playstyle conditioning. (completed 2026-11-13)
- [x] **Phase 4: Model Optimization & ONNX Export** - Quantize models to INT8 ONNX (<10MB) and verify numerical equivalence with Python baselines. (completed 2026-11-13)
- [x] **Phase 5: Interactive Tactical Court Board & PWA UI** - Responsive 2D SVG/Canvas court, touch-to-set pucks, tactical flight arrows, and youth coaching advice cards. (completed 2026-11-17)
- [x] **Phase 6: In-Browser ONNX Web Integration & Offline Caching** - WebAssembly execution (<50ms latency), Workbox Service Worker caching, and 100% offline operation. (completed 2026-11-17)
- [x] **Phase 7: Dual-Tier Backend API & Video Upload Staging** - FastAPI service for model distribution, optional telemetry, and v2 video clip upload contracts. (completed 2026-11-17)
- [x] **Phase 8: System Verification, UAT & UN SDG Impact Report** - End-to-end integration testing, mobile responsiveness audit (360-428px), and UN SDG 4/10 impact reporting. (completed 2026-11-17)

## Phase Details

### Phase 1: Software Engineering Specification & Architecture Diagrams

**Goal**: Establish complete software engineering rigor before code implementation by producing formal SRS, Use Case diagrams, System Architecture diagrams, and Data Flow/Sequence models.  
**Depends on**: Nothing (Initial phase)  
**Requirements**: SPEC-01, SPEC-02, SPEC-03, SPEC-04  
**Success Criteria**:

1. Formal Software Requirements Specification (SRS) detailing Functional and Non-Functional Requirements is documented in `.planning/specs/SRS.md`.
2. Mermaid Use Case diagram explicitly defines Player, Rural Coach, and System boundaries (online vs offline modes).
3. System Architecture and Component diagram defines Data Pipeline, Model Engine, Client PWA, and FastAPI backend contracts.
4. Sequence and Data Flow diagrams trace the end-to-end coaching query flow from UI tap to offline tensor computation.

**Plans**: 3 plans

Plans:

- [x] 01-01: Author Software Requirements Specification (SRS) covering functional, non-functional, and constraint requirements.
- [x] 01-02: Design Use Case and User Interaction Diagrams with role-based flow specifications.
- [x] 01-03: Design System Architecture, Component Interfaces, Sequence, and Data Flow Diagrams.

---

### Phase 2: Regional Data Extraction & Preprocessing Pipeline

**Goal**: Build a deterministic data ingestion and transformation pipeline extracting Southeast Asian matches from both ShuttleSet and ShuttleSet22, performing homography projection to real court metric meters, and generating training tensors.  
**Depends on**: Phase 1  
**Requirements**: DATA-01, DATA-02, DATA-03, DATA-04, DATA-05  
**Success Criteria**:

1. Data extraction module isolates all singles matches featuring Indonesian, Malaysian, and Thai players from both ShuttleSet and ShuttleSet22.
2. Homography matrix projection converts raw camera pixel landing points into standardized metric court meters ($[0, 5.18\text{m}] \times [0, 13.4\text{m}]$).
3. Data cleaning successfully eliminates flawed rallies and unknown stroke types with zero unhandled null values.
4. Feature engineering module produces normalized state vectors and target tensors serialized as parquet with reproducible train/val/test splits.

**Plans**: 3 plans

Plans:
**Wave 1**

- [x] 02-01: Implement dual ShuttleSet & ShuttleSet22 regional filtering and tournament match metadata parsing.

**Wave 2** *(blocked on Wave 1 completion)*

- [x] 02-02: Implement metric court homography projection transformation and coordinate normalization.

**Wave 3** *(blocked on Wave 2 completion)*

- [x] 02-03: Implement rally cleaning, state feature engineering, and stratified train/val/test split generation.

---

### Phase 3: Tactical ML Model Development & Evaluation

**Goal**: Train lightweight tactical classification, landing grid prediction, and win-probability models on Apple Silicon M1 (MPS/LightGBM) with regional playstyle conditioning.  
**Depends on**: Phase 2  
**Requirements**: MODEL-01, MODEL-02, MODEL-03, MODEL-04, MODEL-05  
**Success Criteria**:

1. Tactical stroke prediction model achieves $>65\%$ Top-3 accuracy across 18 BWF stroke classes with class-weighted loss.
2. Landing zone model predicts 9-grid court area and continuous $(x, y)$ landing coordinate within acceptable spatial error.
3. Win-probability estimator computes expected point conversion utilizing temporal discount decay ($\gamma = 0.85-0.90$).
4. Regional playstyle conditioning switch successfully tailors recommendations for INA, MAS, and THA tactical profiles.

**Plans**: 3 plans

Plans:

- [x] 03-01: Build baseline LightGBM / compact PyTorch tactical stroke classifier with class-balanced weighting.
- [x] 03-02: Implement landing zone prediction head and rally win-probability model with temporal discount decay.
- [x] 03-03: Implement regional style conditioning (INA, MAS, THA) and run comprehensive validation evaluation suite.

---

### Phase 4: Model Optimization & ONNX Export

**Goal**: Export trained models into open ONNX format, apply INT8 dynamic quantization for minimal asset size ($\le 10$ MB), and verify numerical parity.  
**Depends on**: Phase 3  
**Requirements**: EXPORT-01, EXPORT-02, EXPORT-03  
**Success Criteria**:

1. Automated export script converts PyTorch/LightGBM models into valid ONNX computational graphs.
2. INT8 dynamic quantization reduces total model size to $\le 10$ MB for fast mobile loading.
3. Automated test harness confirms predictions between native Python models and ONNX match within $\pm 1e-4$ numerical tolerance.

**Plans**: 2 plans

Plans:

**Wave 1**

- [x] 04-01: Implement ONNX graph export and INT8 dynamic quantization pipeline.

**Wave 2** *(blocked on Wave 1 completion)*

- [x] 04-02: Build automated parity test harness validating Python vs ONNX numerical outputs.

---

### Phase 5: Interactive Tactical Court Board & PWA UI

**Goal**: Build the responsive 2D badminton court interface using React, TypeScript, and Tailwind CSS, featuring touch-friendly player pucks, trajectory arrows, and youth coaching cards.  
**Depends on**: Phase 1  
**Requirements**: BOARD-01, BOARD-02, BOARD-03, BOARD-04, BOARD-05  
**Success Criteria**:

1. 2D court SVG/Canvas accurately renders official BWF singles line dimensions with responsive scaling on mobile screens.
2. Touch/tap interactions seamlessly position "My Position" and "Opponent Position" markers with instantaneous visual feedback.
3. Tactical recommendation overlay renders flight trajectory arrows, color-coded landing grids, and confidence scores.
4. Coaching card delivers actionable, plain-language tactical guidance tailored for rural student-athletes.

**Plans**: 3 plans

Plans:

- [x] 05-01: Initialize Vite React TypeScript PWA project with Tailwind CSS and court geometry layout.
- [x] 05-02: Build interactive 2D court canvas with touch-to-set player markers and incoming stroke selector.
- [x] 05-03: Implement visual tactical overlay (trajectory arrows, landing target highlights) and coaching advice card.

---

### Phase 6: In-Browser ONNX Web Integration & Offline Caching

**Goal**: Connect in-browser `onnxruntime-web` Wasm inference to the court state manager and implement Workbox Service Worker caching for 100% offline usage.  
**Depends on**: Phase 4, Phase 5  
**Requirements**: OFFLINE-01, OFFLINE-02, OFFLINE-03, OFFLINE-04  
**Success Criteria**:

1. Tactical recommendations execute entirely in-browser via `onnxruntime-web` Wasm with zero network requests.
2. Inference latency remains strictly under 50ms on mobile viewports.
3. Workbox Service Worker pre-caches all PWA assets and model weights, enabling full operation in Airplane Mode.
4. UI displays an explicit "Offline Ready" badge reflecting network and cache status.

**Plans**: 2 plans

Plans:

- [x] 06-01: Integrate `onnxruntime-web` Web Worker with court state store for real-time sub-50ms inference.
- [x] 06-02: Configure Workbox Service Worker caching for complete offline operation and add offline status indicator.

---

### Phase 7: Dual-Tier Backend API & Video Upload Staging

**Goal**: Implement the lightweight FastAPI service for model distribution, optional telemetry, and architectural staging of the v2 video clip upload contract.  
**Depends on**: Phase 1  
**Requirements**: TIER2-01, TIER2-02, TIER2-03  
**Success Criteria**:

1. FastAPI service provides `/api/v1/model/latest` with versioning and health check endpoints.
2. Telemetry endpoint accepts optional, anonymous scenario logs without blocking client UX.
3. Video staging API contract (`/api/v1/video/upload-session`) and frontend UI stub are fully documented and ready for v2 CV integration.

**Plans**: 2 plans

Plans:

- [x] 07-01: Implement FastAPI model distribution, health check, and anonymous telemetry sync endpoints.
- [x] 07-02: Define v2 video clip upload contract, API endpoints, and frontend staging placeholder.

---

### Phase 8: System Verification, UAT & UN SDG Impact Report

**Goal**: Conduct comprehensive end-to-end testing, mobile viewport responsiveness validation, and deliver formal documentation of UN SDG 4 and 10 impact.  
**Depends on**: Phase 6, Phase 7  
**Requirements**: EVAL-01, EVAL-02, EVAL-03  
**Success Criteria**:

1. Automated test suite passes for data pipeline, model export, backend endpoints, and frontend components.
2. Mobile responsiveness verified across target mobile viewports (360px - 428px) with zero layout overflow.
3. Comprehensive UN SDG 4 & 10 impact report completed, documenting the project's educational pedagogy and grassroots democratization value.

**Plans**: 2 plans

Plans:

- [x] 08-01: Execute automated end-to-end integration tests and mobile viewport responsiveness audits.
- [x] 08-02: Compile formal UN SDG 4 & 10 Impact Report and comprehensive project handoff documentation.

## Progress

**Execution Order:**
Phases execute in numeric order: 1 → 2 → 3 → 4 → 5 → 6 → 7 → 8

| Phase | Plans Complete | Status | Completed |
|-------|----------------|--------|-----------|
| 1. Software Engineering Specification & Architecture Diagrams | 3/3 | Complete   | 2026-11-12 |
| 2. Regional Data Extraction & Preprocessing Pipeline | 3/3 | Complete   | 2026-11-12 |
| 3. Tactical ML Model Development & Evaluation | 3/3 | Complete   | 2026-11-13 |
| 4. Model Optimization & ONNX Export | 2/2 | Complete   | 2026-11-13 |
| 5. Interactive Tactical Court Board & PWA UI | 3/3 | Complete    | 2026-11-17 |
| 6. In-Browser ONNX Web Integration & Offline Caching | 2/2 | Complete    | 2026-11-17 |
| 7. Dual-Tier Backend API & Video Upload Staging | 2/2 | Complete    | 2026-11-17 |
| 8. System Verification, UAT & UN SDG Impact Report | 2/2 | Complete    | 2026-11-17 |
