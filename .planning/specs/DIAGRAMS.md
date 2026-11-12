# ShuttleCoach SEA: Formal UML 2.0 Architectural Diagrams Suite

**Standard:** UML 2.0 Specification & Classic Monochrome Notation  
**Project:** ShuttleCoach SEA (AI Badminton Tactical Coaching Progressive Web App)  
**Version:** 1.0.0-RELEASE  
**Date:** 2026-11-12  
**Status:** Approved Architectural Baseline  

---

## 1.0 Overview & Classic Monochrome UML Styling Directives

All architectural diagrams in this specification adhere strictly to **Classic Monochrome UML 2.0 notation**:
- **Palette**: Clean black-and-white vector aesthetics with solid black lines (`#000000`), white fills (`#ffffff`), and light monochrome accents (`#f4f4f4`).
- **Stereotypes**: Formal UML stereotypes (`<<subsystem>>`, `<<actor>>`, `<<interface>>`, `<<include>>`, `<<extend>>`, `<<service>>`).
- **Sanitization**: All node labels and message text are sanitized alphanumeric strings enclosed in double quotes; raw HTML tags are strictly prohibited to prevent cross-site scripting and parser compilation failures.

---

## 2.0 Use Case Diagram (SPEC-02)

### 2.1 Diagram Description & Boundary Architecture
The UML 2.0 Use Case Model formally maps the functional capabilities of ShuttleCoach SEA across two system boundaries:
1. `<<subsystem>> ShuttleCoach SEA (Offline PWA Core)`: The primary, autonomous client boundary encapsulating all offline on-court coaching, tactical inference, coordinate validation, and local storage operations.
2. `<<subsystem>> Optional Cloud Sync Tier`: The secondary, non-blocking cloud boundary providing background model version synchronization, anonymous telemetry ingestion, and future video staging contracts.

The diagram models four system actors:
- **Grassroots Youth Player** (`<<actor>>` Human): Executes tactical queries, receives visual trajectory advice, and simulates mini-rally sequences.
- **Rural Physical Education Coach** (`<<actor>>` Human): Configures regional playstyles, conducts group demonstrations, utilizes rapid drill reset, and stages video clips.
- **Client PWA Runtime** (`<<actor>>` Software Daemon): Orchestrates offline asset pre-caching, verifies SHA-256 model checksums, executes in-browser Wasm SIMD tensor inference, and monitors network state.
- **Backend Service** (`<<actor>>` Cloud Daemon): Serves model version metadata and ingests batched anonymous telemetry.

### 2.2 Formal Mermaid Source (`use-case-system`)

```mermaid
%%{init: {'theme': 'base', 'themeVariables': {'primaryColor': '#ffffff', 'primaryBorderColor': '#000000', 'primaryTextColor': '#000000', 'lineColor': '#000000', 'tertiaryColor': '#ffffff'}}}%%
flowchart TB
    %% Actors
    subgraph HumanActors ["Human Actors (Field)"]
        Player["<<actor>>\nGrassroots Youth Player"]
        Coach["<<actor>>\nRural Physical Education Coach"]
    end

    subgraph SystemActors ["Automated System Actors"]
        Runtime["<<actor>>\nClient PWA Runtime"]
        CloudBackend["<<actor>>\nBackend Service"]
    end

    %% Subsystem 1: Offline PWA Core
    subgraph CorePWA ["<<subsystem>> ShuttleCoach SEA (Offline PWA Core)"]
        direction TB
        UC01(["UC-01: Query Tactical Shot &\nOptimal Landing Zone"])
        UC02(["UC-02: Configure Regional\nPlaystyle Conditioning"])
        UC03(["UC-03: Simulate Interactive\nMini-Rally Chaining"])
        UC04(["UC-04: View Youth Tactical\nCoaching Cues & Footwork"])
        UC05(["UC-05: Pre-cache Assets &\nONNX Model Weights"])
        UC06(["UC-06: Verify Offline Cache\nIntegrity via SHA-256"])
        UC07(["UC-07: Execute In-Browser\nWasm SIMD Tensor Inference"])
        UC08(["UC-08: Validate Court Metric\nCoordinates & Clamping"])
    end

    %% Subsystem 2: Optional Cloud Sync Tier
    subgraph CloudSync ["<<subsystem>> Optional Cloud Sync Tier"]
        direction TB
        UC09(["UC-09: Check Cloud Model\nVersion Update (Non-blocking)"])
        UC10(["UC-10: Flush Ephemeral\nAnonymous Telemetry"])
        UC11(["UC-11: Stage Smartphone\nVideo Clip for Cloud (v2 Preview)"])
    end

    %% Actor to Use Case Associations
    Player --- UC01
    Player --- UC03
    Coach --- UC01
    Coach --- UC02
    Coach --- UC11
    Runtime --- UC05
    Runtime --- UC07

    %% Include Relationships
    UC01 -. "<<include>>" .-> UC08
    UC01 -. "<<include>>" .-> UC07
    UC01 -. "<<include>>" .-> UC04
    UC02 -. "<<include>>" .-> UC07
    UC05 -. "<<include>>" .-> UC06
    UC07 -. "<<include>>" .-> UC06

    %% Extend Relationships
    UC03 -. "<<extend>>" .-> UC01
    UC11 -. "<<extend>>" .-> UC01
    UC09 -. "<<extend>>" .-> UC05
    UC10 -. "<<extend>>" .-> UC01

    %% Cloud Associations
    UC09 --- CloudBackend
    UC10 --- CloudBackend
    UC11 --- CloudBackend

    %% Styling Directives (Classic Monochrome)
    classDef actorStyle fill:#ffffff,stroke:#000000,stroke-width:1.5px,color:#000000;
    classDef ucStyle fill:#ffffff,stroke:#000000,stroke-width:1.5px,color:#000000;
    classDef subStyle fill:#ffffff,stroke:#000000,stroke-width:1.5px,stroke-dasharray: 4 4,color:#000000;

    class Player,Coach,Runtime,CloudBackend actorStyle;
    class UC01,UC02,UC03,UC04,UC05,UC06,UC07,UC08,UC09,UC10,UC11 ucStyle;
    class CorePWA,CloudSync subStyle;
```


---

## 3.0 System Architecture & Component Diagram (SPEC-03)

### 3.1 Structural Overview & Ball-and-Socket Port Modeling
The UML 2.0 Component Model decouples client-side presentation from tactical machine learning computation and cloud synchronization. To guarantee zero main-thread jank and strict modularity, all inter-subsystem communication is mediated through formal ball-and-socket (lollipop) interfaces:
- **`ITacticalPredictor`**: Provided by `WebWorkerEngine` to evaluate rally state tensors and return stroke distributions, landing coordinates, and win probabilities. Required by `CourtStoreService`.
- **`IRallyStateStore`**: Provided by `CourtStoreService` to maintain coordinate state, clamp to court lines, manage mini-rally progression, and notify subscribers. Required by `CanvasRendererService`.
- **`ICourtRenderer`**: Provided by `CanvasRendererService` to render the 2D SVG court, animate puck coordinates, and project directional flight trajectory arrows.
- **`IModelRegistry`**: Provided by `FastAPIBackendService` to serve version manifests and download URLs. Required by `OfflineCacheManager`.
- **`ITelemetrySync`**: Provided by `FastAPIBackendService` to receive batched anonymous telemetry. Required by `TelemetryClientService`.
- **`IVideoStaging`**: Provided by `FastAPIBackendService` to stage smartphone video uploads for roadmap computer vision processing.

### 3.2 Formal Mermaid Source (`component-architecture`)

```mermaid
%%{init: {'theme': 'base', 'themeVariables': {'primaryColor': '#ffffff', 'primaryBorderColor': '#000000', 'primaryTextColor': '#000000', 'lineColor': '#000000', 'tertiaryColor': '#ffffff'}}}%%
flowchart TB
    %% Client Edge Subsystem
    subgraph ClientPWA ["<<subsystem>> ShuttleCoach SEA (Offline PWA Core)"]
        direction TB

        subgraph PresentationLayer ["Presentation & UI Layer"]
            CanvasRendererService["<<service>>\nCanvasRendererService\n(2D SVG Court & Flight Overlay)"]
            UIComponents["<<component>>\nInteractive Board UI\n(Pucks, Selector, Cards)"]
        end

        subgraph DomainLayer ["Domain State & Storage Layer"]
            CourtStoreService["<<service>>\nCourtStoreService\n(Rally State, Clamping, History)"]
            OfflineCacheManager["<<service>>\nOfflineCacheManager\n(Workbox Shell & IndexedDB)"]
            TelemetryClientService["<<service>>\nTelemetryClientService\n(In-Memory Queue & sendBeacon)"]
        end

        subgraph EngineLayer ["Tactical Inference Engine Layer"]
            WebWorkerEngine["<<service>>\nWebWorkerEngine\n(ONNX Runtime Wasm SIMD)"]
            TabularFallbackEngine["<<service>>\nTabularFallbackEngine\n(Deterministic Heuristic Rules)"]
        end
    end

    %% Cloud Sync Subsystem
    subgraph CloudBackend ["<<subsystem>> Optional Cloud Sync Tier (FastAPI)"]
        direction TB
        FastAPIBackendService["<<service>>\nFastAPIBackendService\n(Model Registry, Telemetry, Staging)"]
    end

    %% Ball-and-Socket Interface Nodes
    ICourtRenderer(("<<interface>>\nICourtRenderer"))
    IRallyStateStore(("<<interface>>\nIRallyStateStore"))
    ITacticalPredictor(("<<interface>>\nITacticalPredictor"))
    IModelRegistry(("<<interface>>\nIModelRegistry"))
    ITelemetrySync(("<<interface>>\nITelemetrySync"))
    IVideoStaging(("<<interface>>\nIVideoStaging"))

    %% Component Realizations (Provides: solid line with circle)
    CanvasRendererService --- ICourtRenderer
    CourtStoreService --- IRallyStateStore
    WebWorkerEngine --- ITacticalPredictor
    TabularFallbackEngine -.- ITacticalPredictor
    FastAPIBackendService --- IModelRegistry
    FastAPIBackendService --- ITelemetrySync
    FastAPIBackendService --- IVideoStaging

    %% Component Usages (Requires: dashed line to socket)
    UIComponents -.-> ICourtRenderer
    UIComponents -.-> IRallyStateStore
    CanvasRendererService -.-> IRallyStateStore
    CourtStoreService -.-> ITacticalPredictor
    OfflineCacheManager -.-> IModelRegistry
    TelemetryClientService -.-> ITelemetrySync
    UIComponents -.-> IVideoStaging

    %% Styling Directives (Classic Monochrome)
    classDef compStyle fill:#ffffff,stroke:#000000,stroke-width:1.5px,color:#000000;
    classDef ifaceStyle fill:#ffffff,stroke:#000000,stroke-width:1.5px,color:#000000;
    classDef subStyle fill:#ffffff,stroke:#000000,stroke-width:1.5px,stroke-dasharray: 4 4,color:#000000;

    class CanvasRendererService,UIComponents,CourtStoreService,OfflineCacheManager,TelemetryClientService,WebWorkerEngine,TabularFallbackEngine,FastAPIBackendService compStyle;
    class ICourtRenderer,IRallyStateStore,ITacticalPredictor,IModelRegistry,ITelemetrySync,IVideoStaging ifaceStyle;
    class ClientPWA,CloudBackend,PresentationLayer,DomainLayer,EngineLayer subStyle;
```


---

## 4.0 Operational Sequence Diagrams (SPEC-04)

### 4.1 Sequence 1: On-Court Tactile Query to Wasm Output (`sequence-tactical-query`)
Models the real-time execution flow from user touch gesture on the mobile screen to sub-50ms Web Worker tensor inference, flight path arrow drawing, and pedagogical coaching card presentation.

```mermaid
%%{init: {'theme': 'base', 'themeVariables': {'primaryColor': '#ffffff', 'primaryBorderColor': '#000000', 'primaryTextColor': '#000000', 'lineColor': '#000000', 'actorBkg': '#ffffff', 'actorBorder': '#000000', 'actorTextColor': '#000000', 'signalColor': '#000000', 'signalTextColor': '#000000'}}}%%
sequenceDiagram
    autonumber
    actor Player as Youth Player
    participant UI as Board UI / Touch Canvas
    participant Store as CourtStoreService
    participant Worker as WebWorkerEngine (Wasm)
    participant Render as CanvasRendererService

    Player->>UI: Drag puck to (x, y) or select incoming stroke
    UI->>Store: dispatchUpdate(rawCoord, strokeCode)
    activate Store
    Store->>Store: clampBoundary(x in [0, 5.18m], y in [0, 13.40m])
    Store->>Store: constructNormalizedStateVector()
    Store->>Worker: postMessage({ type: 'INFER', payload: stateVector })
    deactivate Store

    activate Worker
    Note over Worker: onnxruntime-web Wasm SIMD Execution (<=50ms)
    Worker->>Worker: evaluateStrokeHead(stateVector)
    Worker->>Worker: evaluateLandingHead(stateVector)
    Worker->>Worker: computeTemporalWinProb(stateVector, gamma=0.88)
    Worker->>Worker: tensor.dispose() [Free Wasm Memory]
    Worker-->>Store: postMessage({ type: 'SUCCESS', result: tacticalResult })
    deactivate Worker

    activate Store
    Store->>Store: updateActiveRecommendations(top3, winProb)
    Store->>Render: notifySubscribers(updatedState)
    deactivate Store

    activate Render
    Render->>Render: drawTrajectoryArrow(playerCoord, targetCoord, confidence)
    Render->>Render: highlightTargetZone(gridId)
    Render->>UI: renderAdviceCard(tacticalCue, footworkCue, winProb)
    deactivate Render

    UI-->>Player: Visual Trajectory Arrow & Coaching Advice Displayed (<50ms)
```

---

### 4.2 Sequence 2: Service Worker Asset & Model Pre-caching (`sequence-offline-cache`)
Models initial installation, Workbox application shell caching ($\le 200\text{KB}$), quantized INT8 ONNX weight download ($\le 10\text{MB}$), SHA-256 integrity verification, and IndexedDB persistence.

```mermaid
%%{init: {'theme': 'base', 'themeVariables': {'primaryColor': '#ffffff', 'primaryBorderColor': '#000000', 'primaryTextColor': '#000000', 'lineColor': '#000000', 'actorBkg': '#ffffff', 'actorBorder': '#000000', 'actorTextColor': '#000000', 'signalColor': '#000000', 'signalTextColor': '#000000'}}}%%
sequenceDiagram
    autonumber
    actor User as User / Coach
    participant Browser as Mobile Browser
    participant SW as Service Worker (Workbox)
    participant Cache as CacheStorage (App Shell)
    participant IDB as IndexedDB (Model Blob)
    participant Cloud as Cloud Origin Server

    User->>Browser: Open PWA URL (First Online Visit)
    Browser->>SW: Register service-worker.js
    activate SW
    SW->>Cloud: Fetch static assets (HTML, CSS, JS bundles <=200KB)
    Cloud-->>SW: 200 OK (Static Shell)
    SW->>Cache: put(static_assets)
    SW-->>Browser: Service Worker Activated

    Browser->>Cloud: Fetch Quantized ONNX Weights (/models/model_int8.onnx <=10MB)
    Cloud-->>Browser: 200 OK (Binary ArrayBuffer)
    Browser->>Browser: crypto.subtle.digest('SHA-256', buffer)
    
    alt SHA-256 Hash Matches Pinned Manifest
        Browser->>IDB: put('model_weights_v1.0', buffer)
        IDB-->>Browser: Success
        Browser->>User: Display "Offline Ready" Status Badge
    else SHA-256 Hash Mismatch (Corrupted Download)
        Browser->>Browser: discardBuffer()
        Browser->>User: Display "Model Corrupted — Retrying" Warning
    end
    deactivate SW
```

---

### 4.3 Sequence 3: Airplane Mode Offline Cold Boot (`sequence-cold-boot`)
Models zero-network cold start in Airplane Mode, retrieving cached application shell assets from CacheStorage and loading quantized model weights directly from IndexedDB into WebAssembly memory.

```mermaid
%%{init: {'theme': 'base', 'themeVariables': {'primaryColor': '#ffffff', 'primaryBorderColor': '#000000', 'primaryTextColor': '#000000', 'lineColor': '#000000', 'actorBkg': '#ffffff', 'actorBorder': '#000000', 'actorTextColor': '#000000', 'signalColor': '#000000', 'signalTextColor': '#000000'}}}%%
sequenceDiagram
    autonumber
    actor Player as Youth Player (In Airplane Mode)
    participant Browser as Mobile Browser
    participant SW as Service Worker
    participant Cache as CacheStorage
    participant IDB as IndexedDB
    participant Worker as WebWorkerEngine (Wasm)

    Note over Player,Worker: Mobile Device in 100% Airplane Mode (No Cellular / No Wi-Fi)
    Player->>Browser: Launch PWA from Home Screen Icon
    Browser->>SW: fetch(index.html, bundles)
    activate SW
    SW->>Cache: match(request)
    Cache-->>SW: 200 OK from CacheStorage (Zero Network Calls)
    SW-->>Browser: Deliver Pre-cached HTML/JS/CSS (<1.0s)
    deactivate SW

    Browser->>Worker: spawnWorker(tacticalWorker.js)
    activate Worker
    Worker->>IDB: get('model_weights_v1.0')
    activate IDB
    IDB-->>Worker: return ArrayBuffer (Quantized INT8 ONNX Blob)
    deactivate IDB

    Worker->>Worker: verifyLocalChecksum()
    Worker->>Worker: ort.InferenceSession.create(ArrayBuffer, { wasm: { simd: true } })
    Worker-->>Browser: postMessage({ type: 'READY' })
    deactivate Worker

    Browser->>Browser: setOfflineBadge("Offline Ready")
    Browser-->>Player: Interactive Tactical Court Ready for Zero-Network Practice
```

---

### 4.4 Sequence 4: Non-blocking Telemetry & Silent Model Check (`sequence-telemetry-sync`)
Models background synchronization when internet connectivity becomes available: non-blocking version polling against `GET /api/v1/model/latest` and flushing of ephemeral anonymized telemetry via `navigator.sendBeacon`.

```mermaid
%%{init: {'theme': 'base', 'themeVariables': {'primaryColor': '#ffffff', 'primaryBorderColor': '#000000', 'primaryTextColor': '#000000', 'lineColor': '#000000', 'actorBkg': '#ffffff', 'actorBorder': '#000000', 'actorTextColor': '#000000', 'signalColor': '#000000', 'signalTextColor': '#000000'}}}%%
sequenceDiagram
    autonumber
    participant Client as Client PWA (Online Window)
    participant Queue as Ephemeral Telemetry Queue (Capped 50)
    participant Backend as FastAPI Backend Service

    Note over Client,Backend: Connectivity Restored (Online Event Detected)
    Client->>Backend: GET /api/v1/model/latest (Non-blocking Version Check)
    activate Backend
    Backend-->>Client: 200 OK { version: 'v1.1', sha256: 'a1b2...', url: '...' }
    deactivate Backend

    alt Remote Model Version Is Newer
        Client->>Client: stageUpdatePrompt("Model Update Available (v1.1)")
    else Model Is Already Up to Date
        Client->>Client: log("Model version verified current")
    end

    opt User Opted-In & Telemetry Queue Has Events
        Client->>Queue: drainBatch(max 50 events)
        activate Queue
        Queue-->>Client: batchPayload (Zero-PII Rally State Frequencies)
        deactivate Queue
        Client->>Backend: navigator.sendBeacon('/api/v1/telemetry/batch', batchPayload)
        activate Backend
        Backend->>Backend: validateSchema(TelemetryBatchSchema)
        Backend->>Backend: persistAggregatedMetrics()
        Backend-->>Client: 204 No Content
        deactivate Backend
        Client->>Queue: clearFlushedEvents()
    end
```

---

## 5.0 State Machine Models

### 5.1 Court Interaction Lifecycle State Machine (`state-court-lifecycle`)
Models the tactical board interaction states, validation transitions, and mini-rally progressions.

```mermaid
%%{init: {'theme': 'base', 'themeVariables': {'primaryColor': '#ffffff', 'primaryBorderColor': '#000000', 'primaryTextColor': '#000000', 'lineColor': '#000000'}}}%%
stateDiagram-v2
    [*] --> IdleCourt: App Launch / Center Base Coordinates

    IdleCourt --> PlayerPositioned: Drag / Tap "My Position" Puck
    PlayerPositioned --> BothPositionsSet: Drag / Tap "Opponent Position" Puck
    BothPositionsSet --> StrokeDesignated: Select Incoming BWF Stroke (0-17)

    StrokeDesignated --> InferringWasm: State Vector Emitted
    InferringWasm --> RecommendationActive: Wasm SIMD Inference Complete (<=50ms)
    InferringWasm --> TabularFallback: Inference Timeout (>100ms) / Memory Error
    TabularFallback --> RecommendationActive: Heuristic Rules Applied

    RecommendationActive --> ChainingMiniRally: Tap "Next Shot in Rally"
    ChainingMiniRally --> BothPositionsSet: Invert Perspective & Advance Round

    RecommendationActive --> IdleCourt: Tap "Reset Drill" (<10ms Reset)
    BothPositionsSet --> IdleCourt: Tap "Reset Drill" (<10ms Reset)
    PlayerPositioned --> IdleCourt: Tap "Reset Drill" (<10ms Reset)
```

---

### 5.2 PWA Cache & Connectivity Lifecycle State Machine (`state-pwa-cache`)
Models the Service Worker lifecycle, Workbox cache states, IndexedDB model verification, and offline execution guarantees.

```mermaid
%%{init: {'theme': 'base', 'themeVariables': {'primaryColor': '#ffffff', 'primaryBorderColor': '#000000', 'primaryTextColor': '#000000', 'lineColor': '#000000'}}}%%
stateDiagram-v2
    [*] --> BrowserColdBoot

    BrowserColdBoot --> ServiceWorkerInstalling: Initial Online Visit
    ServiceWorkerInstalling --> ShellPrecached: Workbox Caches App Shell (<=200KB)
    ShellPrecached --> IndexedDBDownloading: Fetch Quantized ONNX Weights (<=10MB)
    IndexedDBDownloading --> VerifyingIntegrity: Compute SHA-256 Checksum

    VerifyingIntegrity --> OfflineReadyState: Checksum Matches Manifest
    VerifyingIntegrity --> CacheCorrupted: Checksum Mismatch
    CacheCorrupted --> IndexedDBDownloading: Evict & Re-download

    BrowserColdBoot --> OfflineReadyState: Subsequent Cold Boot (Cache Hit)
    OfflineReadyState --> ActiveOfflineExecution: Disconnected / Airplane Mode (100% Local Wasm)
    ActiveOfflineExecution --> SilentBackgroundSync: Internet Connectivity Restored
    SilentBackgroundSync --> OfflineReadyState: Telemetry Flushed & Version Checked
```

---

## 6.0 Multi-Level Data Flow Diagrams (DFDs)

### 6.1 DFD Level 0: System Context Diagram (`dfd-level-0`)
Defines the highest abstraction level, illustrating data flows across external entities, external datasets, and the ShuttleCoach SEA Platform boundary.

```mermaid
%%{init: {'theme': 'base', 'themeVariables': {'primaryColor': '#ffffff', 'primaryBorderColor': '#000000', 'primaryTextColor': '#000000', 'lineColor': '#000000', 'tertiaryColor': '#ffffff'}}}%%
flowchart LR
    %% External Entities
    PlayerEntity["<<entity>>\nGrassroots Youth Player"]
    CoachEntity["<<entity>>\nRural PE Coach"]
    CorpusEntity["<<entity>>\nExternal CoachAI Corpus\n(ShuttleSet / ShuttleSet22)"]
    CloudEntity["<<entity>>\nBackend Service\n(FastAPI Cloud Tier)"]

    %% Core System Process 0.0
    Process0(("0.0\nShuttleCoach SEA\nTactical Platform"))

    %% Data Flows
    PlayerEntity -->|"1. Court Touch Coordinates (x, y)\n& Incoming Stroke (0-17)"| Process0
    Process0 -->|"2. Visual Trajectory Arrows,\nTop-3 Counter-Strokes & Win Prob"| PlayerEntity

    CoachEntity -->|"3. Playstyle Toggle (INA/MAS/THA)\n& Rapid Drill Reset Signals"| Process0
    Process0 -->|"4. Youth Pedagogical Cards\n& Multilingual Coaching Advice"| CoachEntity

    CorpusEntity -->|"5. Annotated Stroke Sequences,\nHomography Matrices H & Winners"| Process0

    Process0 -->|"6. Anonymous Aggregate Telemetry\n& Video Staging Handshakes"| CloudEntity
    CloudEntity -->|"7. Model Metadata (vX.X),\nSHA-256 Manifest & Quantized Blobs"| Process0

    %% Styling Directives (Classic Monochrome)
    classDef entityStyle fill:#ffffff,stroke:#000000,stroke-width:1.5px,color:#000000;
    classDef processStyle fill:#ffffff,stroke:#000000,stroke-width:2px,color:#000000;

    class PlayerEntity,CoachEntity,CorpusEntity,CloudEntity entityStyle;
    class Process0 processStyle;
```

---

### 6.2 DFD Level 1: Functional Decomposition (`dfd-level-1`)
Deconstructs Process 0.0 into six discrete subprocesses and three internal datastores:

```mermaid
%%{init: {'theme': 'base', 'themeVariables': {'primaryColor': '#ffffff', 'primaryBorderColor': '#000000', 'primaryTextColor': '#000000', 'lineColor': '#000000', 'tertiaryColor': '#ffffff'}}}%%
flowchart TB
    %% External Entities
    Player["<<entity>> Youth Player"]
    Coach["<<entity>> Rural PE Coach"]
    Backend["<<entity>> Backend Service"]

    %% Subprocesses 1.0 to 6.0
    P1(("1.0\nCoordinate Capture\n& Boundary Clamping"))
    P2(("2.0\nPlaystyle Conditioning\n& Feature Encoding"))
    P3(("3.0\nWasm SIMD Tensor\nInference Engine"))
    P4(("4.0\nVisual Overlay &\nAdvice Card Rendering"))
    P5(("5.0\nOffline Cache &\nIntegrity Manager"))
    P6(("6.0\nTelemetry & Staging\nDispatcher"))

    %% Datastores
    D1[("D1: Court Rally State Store\n(In-Memory Transient)")]
    D2[("D2: IndexedDB Model Storage\n(Quantized INT8 ONNX Blob)")]
    D3[("D3: Ephemeral Telemetry Queue\n(In-Memory Max 50 Events)")]

    %% Process 1.0 Flows
    Player -->|"Touch Drag/Tap"| P1
    P1 -->|"Validated Coordinates (x, y)"| D1

    %% Process 2.0 Flows
    Coach -->|"Playstyle Switch (INA/MAS/THA)"| P2
    D1 -->|"Current State Vector"| P2
    P2 -->|"Normalized 7-Dim State Vector"| P3

    %% Process 3.0 Flows
    D2 -->|"Quantized ONNX Weights"| P3
    P3 -->|"Top-3 Probabilities & Landing Zone"| D1

    %% Process 4.0 Flows
    D1 -->|"Inference Results"| P4
    P4 -->|"SVG Trajectory Arrow & Coaching Cues"| Player
    P4 -->|"High-Contrast Tactical Board"| Coach

    %% Process 5.0 Flows
    Backend -->|"Model Metadata & ONNX Blob"| P5
    P5 -->|"Verified Model Binary"| D2

    %% Process 6.0 Flows
    D1 -->|"Anonymous Rally Scenario"| D3
    D3 -->|"Batched Records (Max 50)"| P6
    P6 -->|"sendBeacon Telemetry"| Backend

    %% Styling Directives (Classic Monochrome)
    classDef entityStyle fill:#ffffff,stroke:#000000,stroke-width:1.5px,color:#000000;
    classDef processStyle fill:#ffffff,stroke:#000000,stroke-width:1.5px,color:#000000;
    classDef storeStyle fill:#ffffff,stroke:#000000,stroke-width:1.5px,color:#000000;

    class Player,Coach,Backend entityStyle;
    class P1,P2,P3,P4,P5,P6 processStyle;
    class D1,D2,D3 storeStyle;
```
