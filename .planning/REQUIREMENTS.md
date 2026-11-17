# Requirements: ShuttleCoach SEA

**Defined:** 2026-11-12  
**Core Value:** Deliver instant, high-accuracy tactical shot and landing zone recommendations that maximize point-winning probability directly on grassroots smartphones, functioning completely offline without expensive coaching staff or cloud computing overhead.

## v1 Requirements

Requirements for initial release, structured into systematic software engineering layers.

### Software Engineering & Design Diagrams (SPEC)

- [x] **SPEC-01**: Formal Software Requirements Specification (SRS) detailing Functional and Non-Functional Requirements.
- [x] **SPEC-02**: Comprehensive Use Case Diagram modeling Student Player, Rural School Coach, and System boundaries (online/offline).
- [x] **SPEC-03**: System Architecture Diagram & Component Diagram showing Data Pipeline, Model Engine, Client PWA, and FastAPI Backend.
- [x] **SPEC-04**: Sequence Diagrams & Data Flow Diagrams illustrating user interaction, offline tensor processing, and model inference flow.

### Regional Data & Preprocessing Pipeline (DATA)

- [x] **DATA-01**: Regional data extraction script filtering matches from both ShuttleSet and ShuttleSet22 for Indonesian (INA), Malaysian (MAS), and Thai (THA) players.
- [x] **DATA-02**: Homography projective transformation converting camera pixel space coordinates to standardized metric court meters ($13.4\text{m} \times 5.18\text{m}$).
- [x] **DATA-03**: Data cleaning pipeline dropping flawed rallies, removing unknown stroke types, and standardizing player names.
- [x] **DATA-04**: Feature engineering module constructing normalized state vectors $(x, y, ox, oy, \text{stroke}, \text{score}, \text{round})$.
- [x] **DATA-05**: Stratified dataset splitter generating reproducible train, validation, and test splits with parquet serialization.

### Tactical Machine Learning Models (MODEL)

- [x] **MODEL-01**: Tactical stroke classification model predicting probability distributions across 18 BWF stroke types.
- [x] **MODEL-02**: Landing zone prediction model predicting optimal destination court grid (1-9) and continuous landing coordinates.
- [x] **MODEL-03**: Rally win-probability estimator computing expected point conversion for candidate shots using temporal discount decay ($\gamma = 0.85-0.90$).
- [x] **MODEL-04**: Regional playstyle conditioning enabling tailored recommendations reflecting INA (deception/net), MAS (power attack), or THA (placement/rally) profiles.
- [x] **MODEL-05**: Model evaluation suite reporting Top-1 and Top-3 accuracy, log-loss, and Mean Reciprocal Rank (MRR) on held-out test matches.

### Model Optimization & ONNX Export (EXPORT)

- [x] **EXPORT-01**: Automated export pipeline converting trained models to open ONNX computational graph format.
- [x] **EXPORT-02**: INT8 dynamic quantization reducing the final model artifact size to $\le 10$ MB for fast mobile downloading.
- [x] **EXPORT-03**: Python vs ONNX parity test harness verifying numerical consistency within $\pm 1e-4$ tolerance.

### Interactive Tactical Court Board (BOARD)

- [x] **BOARD-01**: Responsive 2D SVG/Canvas badminton court rendered to exact official BWF singles line dimensions.
- [x] **BOARD-02**: Touch-enabled draggable or tap-to-set markers for "My Position" and "Opponent Position".
- [x] **BOARD-03**: Interactive stroke selector allowing user to designate opponent's incoming shot type.
- [x] **BOARD-04**: Visual tactical overlay displaying flight path trajectory arrows and target landing zones with color-coded confidence.
- [x] **BOARD-05**: Tactical coaching card presenting plain-language tactical advice and actionable coaching cues for youth players.

### Progressive Web App & Offline Execution (OFFLINE)

- [x] **OFFLINE-01**: Client-side in-browser inference using ONNX Runtime Web (`onnxruntime-web`) via WebAssembly.
- [x] **OFFLINE-02**: Sub-50ms inference latency for seamless, real-time recommendation updates on mobile devices.
- [x] **OFFLINE-03**: PWA manifest and Workbox Service Worker caching all static assets and ONNX weights for 100% offline usage.
- [x] **OFFLINE-04**: Visual connectivity and "Offline Ready" status indicator badge in the UI.

### Dual-Tier Backend API & Staging (TIER2)

- [x] **TIER2-01**: FastAPI service exposing model versioning, health check, and metadata distribution endpoints.
- [x] **TIER2-02**: Optional lightweight telemetry endpoint for recording anonymous rally scenario frequency.
- [x] **TIER2-03**: Video clip upload staging endpoint and API contract for future v2 computer vision stroke tracking.

### Quality Assurance, Testing & SDG Impact (EVAL)

- [x] **EVAL-01**: Automated test suite covering pipeline, model inference, and frontend components.
- [x] **EVAL-02**: Mobile viewport responsiveness audit validating usability across 360px to 428px smartphone screens.
- [x] **EVAL-03**: UN SDG Impact Report documenting contributions to SDG 4 (Quality Education) and SDG 10 (Reduced Inequalities).

## v2 Requirements

Deferred to future releases. Tracked but not in initial release scope:

- **CV-01**: Server-side computer vision pipeline processing uploaded smartphone video clips (TrackNet + YOLOv8-pose) to automatically extract stroke type and player coordinates.
- **DOUBLES-01**: Tactical modeling extended to men's, women's, and mixed doubles 4-player court formations.
- **AUDIO-01**: Voice-assisted coaching cues synthesized in Indonesian, Malay, and Thai.
- **DRILL-01**: Personalized multi-week on-court training drill generator based on logged tactical deficiencies.

## Out of Scope

Explicitly excluded to protect project feasibility, performance, and accessibility:

| Feature | Reason |
|---------|--------|
| **Native iOS/Android App Store Distribution** | Introduces app store review barriers, device storage overhead, and platform lock-in; PWA ensures universal, frictionless access. |
| **In-Browser Real-Time Video Computer Vision** | Excessive CPU/GPU load causes memory crashes and thermal throttling on entry-level Android devices. |
| **Heavy Cloud GPUs or Mandatory Server Dependencies** | Rural school courts frequently lack internet; system must be fully self-contained offline. |
| **Doubles Match Tactical Advice in v1** | ShuttleSet singles dataset lacks doubles coordinates; extrapolating would cause inaccurate recommendations. |

## Traceability

Which phases cover which requirements. Updated during roadmap creation.

| Requirement | Phase | Status |
|-------------|-------|--------|
| SPEC-01 | Phase 1 | Complete |
| SPEC-02 | Phase 1 | Complete |
| SPEC-03 | Phase 1 | Complete |
| SPEC-04 | Phase 1 | Complete |
| DATA-01 | Phase 2 | Complete |
| DATA-02 | Phase 2 | Complete |
| DATA-03 | Phase 2 | Complete |
| DATA-04 | Phase 2 | Complete |
| DATA-05 | Phase 2 | Complete |
| MODEL-01 | Phase 3 | Complete |
| MODEL-02 | Phase 3 | Complete |
| MODEL-03 | Phase 3 | Complete |
| MODEL-04 | Phase 3 | Complete |
| MODEL-05 | Phase 3 | Complete |
| EXPORT-01 | Phase 4 | Complete |
| EXPORT-02 | Phase 4 | Complete |
| EXPORT-03 | Phase 4 | Complete |
| BOARD-01 | Phase 5 | Complete |
| BOARD-02 | Phase 5 | Complete |
| BOARD-03 | Phase 5 | Complete |
| BOARD-04 | Phase 5 | Complete |
| BOARD-05 | Phase 5 | Complete |
| OFFLINE-01 | Phase 6 | Complete |
| OFFLINE-02 | Phase 6 | Complete |
| OFFLINE-03 | Phase 6 | Complete |
| OFFLINE-04 | Phase 6 | Complete |
| TIER2-01 | Phase 7 | Complete |
| TIER2-02 | Phase 7 | Complete |
| TIER2-03 | Phase 7 | Complete |
| EVAL-01 | Phase 8 | Complete |
| EVAL-02 | Phase 8 | Complete |
| EVAL-03 | Phase 8 | Complete |

**Coverage:**
- v1 requirements: 30 total
- Mapped to phases: 30
- Unmapped: 0 ✓

---
*Requirements defined: 2026-11-12*
*Last updated: 2026-11-12 after initialization*
