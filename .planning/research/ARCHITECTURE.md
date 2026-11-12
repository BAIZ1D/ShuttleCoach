# Architecture Research: ShuttleCoach SEA

**Domain:** Sports AI, Machine Learning Pipeline & Mobile Progressive Web Application  
**Researched:** 2026-11-12  
**Confidence:** HIGH

## System Architecture

```mermaid
flowchart TD
    subgraph DataPipeline["1. Offline Data & Preprocessing Pipeline (Python/uv)"]
        ShuttleSet[("CoachAI ShuttleSet\n(36,492 strokes, 44 matches)")] --> FilterSEA["Regional Filter\n(INA, MAS, THA matches)"]
        FilterSEA --> HomographyTransform["Homography Projection\n(Screen pixel -> Real Court Meters)"]
        HomographyTransform --> FeatureEngineering["Tactical Feature Extraction\n(Pos, Opponent Pos, Stroke, Outcome)"]
        FeatureEngineering --> TrainDataset[("Processed Training Dataset\n(Parquet / CSV)")]
    end

    subgraph MLModeling["2. Model Training & Export (PyTorch / LightGBM)"]
        TrainDataset --> TacticalPolicyModel["Tactical Policy & Win Probability Model\n(LightGBM / PyTorch MLP)"]
        TacticalPolicyModel --> ValidationEval["Cross-Validation & Accuracy Gate\n(Accuracy, Log-Loss, Top-3 Recall)"]
        ValidationEval --> ONNXExport["ONNX Export & INT8 Quantization\n(<10MB model file)"]
    end

    subgraph BackendAPI["3. Backend API Tier (FastAPI / Modular Service)"]
        ONNXExport --> ModelRegistry["Model Distribution & Metadata API"]
        ModelRegistry --> SyncEndpoint["Sync & Telemetry Endpoint"]
        VideoStaging["Video Staging & Upload Endpoint (v2 Hook)"]
    end

    subgraph ClientPWA["4. Client PWA Tier (React + Vite + ONNX Runtime Web)"]
        ServiceWorker["Service Worker (Workbox)\nOffline Cache (App Shell + Model)"] --> PWAStorage[("CacheStorage / IndexedDB\nLocal Model File")]
        PWAStorage --> ONNXWorker["In-Browser ONNX Runtime Web\n(WebAssembly Execution)"]
        
        UIInput["Tactical Court Board (2D Canvas/SVG)\nTap Player & Opponent Positions"] --> RallyStateStore["Rally State Store\n(Current State & History)"]
        RallyStateStore --> ONNXWorker
        ONNXWorker --> TacticalOverlay["Tactical Recommendation Overlay\n- Top 3 Shots with Win %\n- Optimal Landing Grid\n- Grassroots Coaching Advice"]
        TacticalOverlay --> UIInput
    end

    ModelRegistry -.->|Optional Online Sync| PWAStorage
    RallyStateStore -.->|Optional Telemetry| SyncEndpoint
```

## Component Boundaries & Responsibilities

### 1. Data Ingestion & Homography Projection Pipeline
- **Input**: Raw ShuttleSet CSVs (`match.csv`, `homography.csv`, `set/*.csv`).
- **Processing**:
  - Filter by national team affiliation: Indonesia (Anthony Sinisuka Ginting, Jonatan Christie), Malaysia (Lee Zii Jia, Liew Daren), Thailand (Ratchanok Intanon, Busanan Ongbamrungphan, Pornpawee Chochuwong, Supanida Katethong).
  - Apply projective transformation matrix $H$:
    $$\begin{bmatrix} x_{real} \\ y_{real} \\ 1 \end{bmatrix} = \frac{1}{w} H \begin{bmatrix} x_{pixel} \\ y_{pixel} \\ 1 \end{bmatrix}$$
  - Map player locations and shuttle landing coordinates to standard BWF metric court dimensions (13.4m $\times$ 5.18m for singles).
  - Normalize rally states: Player Position $(x_t, y_t)$, Opponent Position $(ox_t, oy_t)$, Incoming Stroke Type, Ball Round, Score Differential, Previous Stroke History.
- **Output**: Cleaned, partitioned dataset ready for training.

### 2. Tactical Machine Learning Engine
- **Model Architecture**:
  - **Option A (LightGBM Multi-output / Multi-class)**: Extremely fast, lightweight, high interpretability, low memory footprint.
  - **Option B (PyTorch MLP with Dual Heads)**:
    - Shared representation layer (Embedding for stroke type + dense layers for $(x, y)$ coordinates).
    - Head 1: Probability distribution over 18 shot types (Cross-Entropy).
    - Head 2: Probability distribution over court grid landing zones (1-9 court grid or continuous Gaussian coordinate regression).
    - Head 3: Rally win probability score $\in [0, 1]$ given candidate shot.
- **Export**: Exported to `.onnx` and quantized to INT8 to achieve file sizes $<10$ MB for rapid mobile web loading.

### 3. Client-Side Progressive Web App (PWA)
- **Technology**: React 18/19, TypeScript, Vite, Tailwind CSS.
- **Offline First**: Service Worker caches HTML, CSS, JavaScript chunks, icons, and the `.onnx` model weights. Once loaded, zero internet connection is required.
- **Interactive Court Grid**:
  - Interactive SVG/HTML5 Canvas displaying standard badminton court lines.
  - Dual drag/tap pucks representing "My Position" and "Opponent Position".
  - Stroke selector dropdown / button grid.
- **Inference Execution**:
  - `onnxruntime-web` running via WebAssembly (`wasm`).
  - Prediction latency $<50$ ms on modern mobile CPUs (Apple A13+, Snapdragon 700+, Helio G90+).
- **Tactical Feedback**:
  - Visual arrows showing recommended flight path.
  - Heatmap or target marker on the court landing grid.
  - Step-by-step coaching tips in conversational language for youth players.

### 4. Dual-Tier Backend API (FastAPI)
- **Role**: Lightweight cloud service for optional features.
- **Endpoints**:
  - `GET /api/v1/model/latest`: Returns current model version and CDN download URL.
  - `POST /api/v1/telemetry`: Anonymous logging of rally scenario distributions (opt-in).
  - `POST /api/v1/video/upload-session`: Architectural staging endpoint for v2 video clip upload.
- **Deployment**: Can be containerized via Docker or run on standard lightweight PaaS (Railway/Cloud Run/local).

## Data Flow for a Coaching Interaction

```mermaid
sequenceDiagram
    autonumber
    actor Player as Rural Badminton Student / Coach
    participant CourtUI as PWA Court Board
    participant StateMgr as Rally State Manager
    participant ONNXEngine as ONNX Web Runtime (Local)
    participant FeedbackUI as Coaching Overlay

    Player->>CourtUI: Tap court grid for "My Position"
    Player->>CourtUI: Tap court grid for "Opponent Position"
    Player->>CourtUI: Select "Opponent's Incoming Stroke" (e.g. Smash to backhand)
    CourtUI->>StateMgr: Dispatch updateRallyState(positions, stroke)
    StateMgr->>ONNXEngine: Execute inference(tensorState)
    Note over ONNXEngine: Local Wasm execution (<50ms, offline)
    ONNXEngine-->>StateMgr: Return { topShots: [...], landingGrids: [...], winProbability: 0.68 }
    StateMgr->>FeedbackUI: Render tactical recommendations
    FeedbackUI->>Player: Highlight target grid, show flight path arrow & coaching advice
```

## Suggested Build Order

1. **Phase 1: Requirements Specification & System Design Diagrams**
   - Formalize SRS (Software Requirements Specification), Use Case diagrams, Class diagrams, and System Architecture.
2. **Phase 2: Data Pipeline & Regional ShuttleSet Preprocessing**
   - Build homography projection, SEA filter (INA, MAS, THA), clean flaw rallies, create feature tensors.
3. **Phase 3: Tactical ML Model Development & Evaluation**
   - Train tactical policy & win-probability models on MacBook M1 (MPS/LightGBM), validate top-k accuracy.
4. **Phase 4: ONNX Model Export & Quantization**
   - Convert models to ONNX INT8, write Python and Node test harnesses to verify numerical equivalence.
5. **Phase 5: Interactive Tactical Court Board & PWA Frontend**
   - Develop responsive court canvas, touch controls, state store, and visual tactical overlays.
6. **Phase 6: In-Browser ONNX Integration & Offline Service Worker**
   - Integrate `onnxruntime-web`, bundle offline caching via Workbox, achieve end-to-end client-side inference.
7. **Phase 7: Backend Sync Service & Video Staging Architecture (Dual-Tier)**
   - FastAPI server for model metadata, telemetry sync, and v2 video upload interface contract.
8. **Phase 8: Verification, UAT & Documentation Finalization**
   - End-to-end testing, responsive mobile validation, documentation of UN SDG impact and user guide.
