# Phase 1: Software Engineering Specification & Architecture Diagrams - Research

**Phase Domain:** Software Engineering Specification, UML 2.0 Architectural Modeling, Domain Mathematics & Automated Diagram Tooling  
**Author:** gsd-phase-researcher  
**Status:** Comprehensive Analysis  
**Date:** 2026-11-12  

---

## 1. Executive Summary & Phase Scope

### 1.1 Context & Engineering Mission
ShuttleCoach SEA is designed to democratize elite badminton tactical knowledge for grassroots youth athletes and rural school coaches across Southeast Asia (Indonesia, Malaysia, Thailand). Traditional sports engineering projects often jump straight into prototype coding or ad-hoc machine learning training without formal software engineering rigor. In low-resource, mobile-first edge deployments, this shortcut routinely leads to architectural fragmentation: client/server contract mismatches, browser main-thread rendering freezes during tensor calculations, cache eviction failures under intermittent connectivity, and unusable UI coordinates resulting from distorted camera perspectives.

Phase 1 establishes uncompromising software engineering discipline before a single line of production application or data processing code is authored. By synthesizing formal requirements engineering standards (IEEE Std 830-1998 and ISO/IEC/IEEE 29148:2018) with modern Behavior-Driven Development (BDD) acceptance criteria, Phase 1 delivers a definitive, normative specification and an architectural blueprint. 

Every operational scenario, data structure, mathematical transformation, component interface, and offline state lifecycle is formally modeled using Classic Monochrome UML 2.0 notation. These models are codified as version-controlled Mermaid markdown assets and compiled via an automated, headless continuous integration pipeline into standalone monochrome SVG vector assets.

### 1.2 Phase Scope Boundaries & Requirement Coverage
Phase 1 is strictly an engineering specification, interface contract design, mathematical standardization, and architectural modeling phase. It does not implement the Python data extraction pipeline (Phase 2), train predictive models (Phase 3), or construct the React PWA interface (Phase 5).

The four foundational requirements allocated to Phase 1 from `REQUIREMENTS.md` are:

| Requirement ID | Formal Definition | Phase 1 Realization Scope |
|:---|:---|:---|
| **SPEC-01** | Formal Software Requirements Specification (SRS) detailing Functional and Non-Functional Requirements. | Production of `.planning/specs/SRS.md` conforming to IEEE 830 / ISO 29148 structural rigor with embedded BDD Given/When/Then scenarios, complete multi-tiered verification matrices, and mathematical appendices. |
| **SPEC-02** | Comprehensive Use Case Diagram modeling Student Player, Rural School Coach, and System boundaries (online/offline). | Production of formal UML 2.0 Use Case diagrams in `.planning/specs/DIAGRAMS.md` and fully-dressed Cockburn use case specifications for 4 distinct actors across online and offline boundaries. |
| **SPEC-03** | System Architecture Diagram & Component Diagram showing Data Pipeline, Model Engine, Client PWA, and FastAPI Backend. | Production of UML 2.0 Component Diagrams with formal ball-and-socket interfaces (`ITacticalPredictor`, `IRallyStateStore`, `ICourtRenderer`, `IModelRegistry`, `ITelemetrySync`, `IVideoStaging`) and multi-tier deployment topologies. |
| **SPEC-04** | Sequence Diagrams & Data Flow Diagrams illustrating user interaction, offline tensor processing, and model inference flow. | Production of 4 end-to-end Sequence Diagrams covering tactile queries, offline caching, cold boot, and telemetry sync, paired with Multi-Level Data Flow Diagrams (DFD Level 0 Context and Level 1 Decomposition). |

### 1.3 Target Phase Deliverables & File Layout
Phase 1 produces a clean, cohesive suite of normative documents and compiled vector assets:

```text
.planning/specs/
├── SRS.md                         # Monolithic Master Software Requirements Specification
│                                  # (Sections 1.0 - 6.0 + Domain Appendices A, B, C, D)
├── DIAGRAMS.md                    # Formal UML 2.0 Diagram Suite (Mermaid markdown source)
├── config/
│   └── mermaid-config.json        # Classic Monochrome UML 2.0 Mermaid configuration
├── scripts/
│   └── compile-diagrams.mjs       # Headless Mermaid CLI compilation runner
└── diagrams/                      # Exported standalone monochrome vector assets
    ├── use-case-system.svg        # SPEC-02: Use Case Model
    ├── component-architecture.svg # SPEC-03: Ball-and-Socket Component Architecture
    ├── sequence-tactical-query.svg# SPEC-04: On-Court Tactical Query Sequence
    ├── sequence-offline-cache.svg # SPEC-04: Service Worker & IndexedDB Pre-caching
    ├── sequence-cold-boot.svg     # SPEC-04: Airplane Mode Offline Cold Boot
    ├── sequence-telemetry-sync.svg# SPEC-04: Non-blocking Telemetry & Model Sync
    ├── state-court-lifecycle.svg  # State Machine: Court Interaction Lifecycle
    ├── state-pwa-cache.svg        # State Machine: PWA Cache & Connectivity Lifecycle
    ├── dfd-level-0.svg            # DFD Level 0: System Context Diagram
    └── dfd-level-1.svg            # DFD Level 1: Functional Decomposition DFD
```

### 1.4 Downstream Execution Hand-off & Success Gates
The outputs of Phase 1 serve as immutable normative contracts for all subsequent phases:
- **Phase 2 (Data Pipeline):** Uses Appendix A (Homography Math) and Appendix B (18 BWF Stroke Taxonomy) to construct deterministic cleaning and normalization logic.
- **Phase 3 & 4 (ML Models & ONNX):** Adheres to the tensor shape definitions, state vector schemas, INT8 size budgets ($\le 10$ MB), and temporal win probability discount equations ($\gamma = 0.85-0.90$).
- **Phase 5 & 6 (PWA Board & Offline Wasm):** Implements `ICourtRenderer`, `IRallyStateStore`, and `ITacticalPredictor` via a dedicated Web Worker executing `onnxruntime-web` with zero main-thread jank.
- **Phase 7 (Dual-Tier Backend):** Implements the OpenAPI/Pydantic contracts for model distribution, telemetry, and v2 video clip upload staging.
- **Phase 8 (Verification & SDG Impact):** Validates the system against the Multi-Tiered Verification Matrix and UN SDG 4/10 pedagogical criteria defined in the SRS.

---

## 2. IEEE 830 / ISO 29148 SRS Structure & Hybrid GSE Integration

### 2.1 Synthesis of Standards: IEEE Std 830-1998 & ISO/IEC/IEEE 29148:2018
The Software Requirements Specification (SRS) is constructed by harmonizing two established software engineering standards:
1. **IEEE Std 830-1998 (Recommended Practice for Software Requirements Specifications):** Provides the foundational structural taxonomy, emphasizing unambiguous requirements organization, functional decomposition, external interface descriptions, and explicit software quality attributes.
2. **ISO/IEC/IEEE 29148:2018 (Systems and software engineering — Life cycle processes — Requirements engineering):** Enhances IEEE 830 with modern systems engineering rigor, focusing on stakeholder requirements definition, measurable verification criteria (qualification methods: Test, Analysis, Inspection, Demonstration), and operational concepts.

### 2.2 The Hybrid GSE Methodology: Structural Formality Meets BDD Scenarios
While classic IEEE 830 documents excel at high-level categorization, they frequently suffer from ambiguous natural language descriptions that create friction during implementation and testing. To eliminate this ambiguity, ShuttleCoach SEA adopts a **Hybrid GSE (General Software Engineering) Integration**:
- Every functional requirement is assigned a formal classification hierarchy, strict inputs/outputs, operational preconditions, and postconditions.
- Each requirement directly embeds executable **BDD Given/When/Then acceptance criteria** covering:
  - *Normal Flow (Nominal Path):* Standard user interaction under nominal operating conditions.
  - *Alternative Flow (Edge Cases):* Boundaries such as court perimeter touches, rapid multi-touch drag events, or simultaneous style switches.
  - *Exception Flow (Error Recovery):* Model inference timeout, corrupted IndexedDB cache, or zero network availability during cold boot.

```mermaid
classDiagram
    class FormalRequirement {
        +String reqId
        +String title
        +String description
        +MoSCoW priority
        +VerificationMethod method
        +String performanceThreshold
    }
    class BDDScenario {
        +String givenPreconditions
        +String whenActionTriggered
        +String thenExpectedOutcome
        +ScenarioType flowType
    }
    class InterfaceContract {
        +String inputSchema
        +String outputSchema
        +String errorHandlingContract
    }
    FormalRequirement "1" *-- "1..*" BDDScenario : validated_by
    FormalRequirement "1" *-- "1" InterfaceContract : defines
```

### 2.3 Comprehensive SRS Section Architecture
The Master SRS (`.planning/specs/SRS.md`) is structured into 6 primary normative chapters and 4 domain appendices:

```text
1.0 INTRODUCTION
    1.1 Purpose and Intended Audience
    1.2 Scope of the Software System
    1.3 Definitions, Acronyms, and Abbreviations
    1.4 References and Canonical Documentation
    1.5 Document Overview & Conventions
2.0 OVERALL SYSTEM DESCRIPTION
    2.1 Product Perspective & Context Boundary
    2.2 User Classes and Persona Profiles (Student Athlete, PE Coach, Runtime, Cloud)
    2.3 Operating Environment & Hardware Profile Ceilings
    2.4 Design, Implementation, and Resource Constraints
    2.5 Assumptions, Dependencies, and Upstream Invariants
3.0 SPECIFIC SYSTEM REQUIREMENTS
    3.1 External Interface Requirements
        3.1.1 User Interfaces (Touch Court Canvas, Tactical Cards, Offline Badges)
        3.1.2 Hardware Interfaces (Touch Screen Displays, Low-End Mobile SoCs)
        3.1.3 Software Interfaces (WebAssembly runtime, CacheStorage, IndexedDB)
        3.1.4 Communications Interfaces (HTTPS, Background Sync, sendBeacon)
    3.2 Functional System Features (Detailed FR-01 through FR-18 with BDD Scenarios)
        3.2.1 Interactive Court Coordinate Selection & Validation
        3.2.2 Tactical Recommendation Engine (Stroke Distribution & Optimal Landing)
        3.2.3 Playstyle Conditioning Switch (INA Deception, MAS Power, THA Placement)
        3.2.4 Rally Win Probability Estimation & Discounted Value Formulation
        3.2.5 Grassroots Natural Language Coaching Advice Synthesis
        3.2.6 Two-Tier Offline Caching & Cache Integrity Verification
        3.2.7 Silent Background Model Synchronization & Anonymous Telemetry
        3.2.8 Roadmap Video Staging API Contract (v2 Hook)
    3.3 Non-Functional Requirements & Performance SLAs
        3.3.1 Real-Time Performance & Execution Latencies (Sub-50ms Wasm)
        3.3.2 Storage Footprint & Asset Budgets (<10MB ONNX, <200KB Shell)
        3.3.3 Device Memory Ceilings (<150MB Heap Allocation)
        3.3.4 Security & Privacy-by-Design (Zero-PII Local-First Policy)
        3.3.5 Accessibility & High-Contrast Outdoor Ergonomics
4.0 SYSTEM ARCHITECTURE & COMPONENT MODEL
    4.1 Multi-Tier Architectural Topology (Client Edge vs Optional Backend)
    4.2 Subsystem Decomposition & Component Interfaces
    4.3 Execution Scenarios & Sequence Models
    4.4 Court & Application Lifecycle State Machines
    4.5 Data Flow Models (DFD Level 0 Context and Level 1 Functional)
5.0 UN SUSTAINABLE DEVELOPMENT GOALS (SDG 4 & 10) IMPACT FRAMEWORK
    5.1 Alignment with UN SDG 4 (Quality Physical Education & Literacy)
    5.2 Alignment with UN SDG 10 (Closing Urban-Rural Sports Disparities)
    5.3 Grassroots Pedagogical Usability Metrics
6.0 REQUIREMENTS VERIFICATION & TRACEABILITY MATRIX (RTVM)
    6.1 Traceability Mapping (SPEC, DATA, MODEL, EXPORT, BOARD, OFFLINE, TIER2, EVAL)
    6.2 Verification Methodologies & Formal Acceptance Criteria
APPENDICES
    Appendix A: Mathematical Foundations, Coordinate Systems & Homography Formulations
    Appendix B: BWF 18-Stroke Taxonomy, Class Encodings & Multilingual Mapping
    Appendix C: Formal Interface Contracts (TypeScript AST & Python Pydantic Schemas)
    Appendix D: Rural Persona Profiles, Field Constraints & Pedagogical Scenarios
```

### 2.4 Multi-Tier Verification Matrix & Traceability Taxonomy
Every requirement documented across the SRS is registered in the Requirements Traceability Verification Matrix (RTVM) using a strict alphanumeric identifier scheme, MoSCoW priority, qualification method, and quantitative threshold:

| Requirement Tag | Domain Scope | Primary Verification Method | Success Threshold / Metric |
|:---|:---|:---|:---|
| **SPEC-01..04** | Formal Specification & UML Modeling | Inspection & Headless Test | 100% diagram compilation, 0 syntax warnings, complete IEEE/BDD schema coverage |
| **DATA-01..05** | Regional Extraction & Homography | Test & Analysis | INA/MAS/THA match coverage, coordinate reprojection error $< 0.15\text{ m}$, 0 null rows |
| **MODEL-01..05**| Tactical Policy & Win Probability | Test & Analysis | Top-3 stroke accuracy $> 65\%$, continuous landing MSE $< 0.8\text{ m}$, temporal discount $\gamma \in [0.85, 0.90]$ |
| **EXPORT-01..03**| Quantization & Parity Testing | Test & Analysis | Quantized model $\le 10\text{ MB}$, Python vs ONNX tensor parity $\pm 1\times 10^{-4}$ |
| **BOARD-01..05**| Interactive 2D SVG Court & Cards | Test & Demonstration | BWF dimension compliance, 60fps drag touch response, WCAG 2.1 AAA outdoor contrast |
| **OFFLINE-01..04**| In-Browser Wasm & Offline Caching| Test & Demonstration | Inference latency $\le 50\text{ ms}$, 100% offline cold boot in Airplane Mode, SHA-256 integrity match |
| **TIER2-01..03**| Backend Registry & Video Staging | Test & Inspection | OpenAPI 3.1 compliance, non-blocking sync, multipart video session contract validation |
| **EVAL-01..03** | End-to-End QA & SDG Impact | Test & Inspection | Automated test suite pass rate 100%, mobile viewport stability (360-428px), formal SDG report |

---

## 3. Domain Mathematics, Coordinate Frames & Data Dictionaries

### 3.1 BWF Singles Court Metric Dimensions & Boundary Coordinates
The Badminton World Federation (BWF) Statutes (Section 4.1: Laws of Badminton) strictly define the dimensions of a regulation singles court. All spatial coordinates within ShuttleCoach SEA are mapped to this metric reference frame.

```text
Top Baseline (Opponent Service Boundary)
y = 0.00 m  +-----------------------------------+ (x=5.18, y=0.00)
            |                 |                 |
            |   Backcourt     |   Backcourt     |
            |     Right       |     Left        |
            |    (Zone 3)     |    (Zone 4)     |
            |                 |                 |
            | - - - - - - - - | - - - - - - - - |  <- Long Service Line (Doubles only: 0.76m)
            |                 |                 |
            |   Midcourt      |   Midcourt      |
            |     Right       |     Left        |
            |    (Zone 5)     |    (Zone 6)     |
            |                 |                 |
y = 4.72 m  |-----------------+-----------------|  <- Opponent Short Service Line
            |   Forecourt     |   Forecourt     |
            |  Right (Zone 1) |  Left (Zone 2)  |
y = 6.70 m  ==================X==================  <- NET LINE (Posts at x=0, x=5.18, h=1.55m; center h=1.524m)
            |   Forecourt     |   Forecourt     |
            |  Left (Zone 2)  |  Right (Zone 1) |
y = 8.68 m  |-----------------+-----------------|  <- Player Short Service Line
            |                 |                 |
            |   Midcourt      |   Midcourt      |
            |     Left        |     Right       |
            |    (Zone 6)     |    (Zone 5)     |
            |                 |                 |
            |   Backcourt     |   Backcourt     |
            |     Left        |     Right       |
            |    (Zone 4)     |    (Zone 3)     |
            |                 |                 |
y = 13.40 m +-----------------+-----------------+ (x=5.18, y=13.40)
            (x=0.00)       x = 2.59 m
Bottom Baseline (Player Baseline / Serving Boundary)
```

**Key Metric Ground Truths:**
- Full Singles Length: $L = 13.40\text{ m}$ ($44\text{ ft}$)
- Full Singles Width: $W = 5.18\text{ m}$ ($17\text{ ft}$) (Note: Full court with doubles sidelines is $6.10\text{ m}$; singles uses inner sidelines $0.46\text{ m}$ from outer edge)
- Net Line Position: $y_{net} = 6.70\text{ m}$
- Short Service Lines: $1.98\text{ m}$ from net $\Rightarrow y = 6.70 - 1.98 = 4.72\text{ m}$ (Opponent) and $y = 6.70 + 1.98 = 8.68\text{ m}$ (Player)
- Center Line: Divides left and right service courts from short service line to back line at $x_{center} = \frac{5.18}{2} = 2.59\text{ m}$
- Net Height: $1.524\text{ m}$ ($5\text{ ft}$) at center; $1.55\text{ m}$ ($5\text{ ft } 1\text{ in}$) at sidelines over posts

### 3.2 Standardized Coordinate Frame Transformations
To prevent spatial inversion errors and ensure clean decoupling between machine learning models and mobile rendering engines, the system defines 4 distinct coordinate frames:

```mermaid
flowchart LR
    FramePixel["1. Camera Pixel Frame\n(x_px, y_px)\n[0..1920, 0..1080]"] -->|3x3 Homography Matrix H| FrameMetric["2. Metric Court Frame\n(x_m, y_m)\n[0..5.18m, 0..13.40m]"]
    FrameMetric -->|Coordinate Normalization| FrameNorm["3. ML Normalized Frame\n(x_norm, y_norm)\n[0.0..1.0, 0.0..1.0]"]
    FrameMetric -->|Responsive Scaling| FrameSVG["4. SVG Canvas Frame\nviewBox (0 0 518 1340)\nPreserveAspectRatio"]
```

1. **Camera Pixel Frame ($\mathcal{F}_{pixel}$):** Raw 2D coordinates $[x_{pixel}, y_{pixel}]^T$ extracted from tournament broadcast footage (typically $1280\times 720$ or $1920\times 1080$). Severely distorted by camera elevation, focal length, and perspective tilt.
2. **Metric Court Frame ($\mathcal{F}_{metric}$):** Real-world ground plane coordinates $[x, y]^T \in [0.0, 5.18] \times [0.0, 13.40]$ meters. The origin $(0, 0)$ is fixed at the top-left corner of the singles court when viewed from above.
3. **ML Normalized Frame ($\mathcal{F}_{norm}$):** Dimensionless feature space $[x_{norm}, y_{norm}]^T \in [0.0, 1.0] \times [0.0, 1.0]$ used for model input tensors:
   $$x_{norm} = \frac{x}{5.18}, \quad y_{norm} = \frac{y}{13.40}$$
4. **SVG Canvas Frame ($\mathcal{F}_{svg}$):** Scalable vector canvas coordinate space defined with an internal `viewBox="0 0 518 1340"`. Translates 1 centimeter to 1 SVG unit, allowing CSS vector scaling to automatically adapt to any smartphone screen width (360px to 428px) without loss of geometric fidelity.

### 3.3 Homography Projective Transformation Geometry
In professional broadcast matches, perspective distortion compresses backcourt distances relative to forecourt distances. The planar homography matrix $H \in \mathbb{R}^{3\times 3}$ maps points from camera pixel space to the standardized metric court plane.

Given a pixel location $p_{pixel} = [x_{pixel}, y_{pixel}, 1]^T$:
$$\begin{bmatrix} X \\ Y \\ w \end{bmatrix} = H \cdot p_{pixel} = \begin{bmatrix} h_{11} & h_{12} & h_{13} \\ h_{21} & h_{22} & h_{23} \\ h_{31} & h_{32} & h_{33} \end{bmatrix} \begin{bmatrix} x_{pixel} \\ y_{pixel} \\ 1 \end{bmatrix}$$

The homogeneous component $w = h_{31} x_{pixel} + h_{32} y_{pixel} + h_{33}$ represents the projective scale factor. The physical court metric coordinates $[x_{real}, y_{real}]^T$ are obtained via perspective division:
$$x_{real} = \frac{X}{w} = \frac{h_{11} x_{pixel} + h_{12} y_{pixel} + h_{13}}{h_{31} x_{pixel} + h_{32} y_{pixel} + h_{33}}$$
$$y_{real} = \frac{Y}{w} = \frac{h_{21} x_{pixel} + h_{22} y_{pixel} + h_{23}}{h_{31} x_{pixel} + h_{32} y_{pixel} + h_{33}}$$

In CoachAI ShuttleSet and ShuttleSet22 datasets, pre-calibrated homography matrices $H$ are provided per match in `homography.csv`. When transforming from metric coordinates back to pixel space (for verification or video overlay), the inverse matrix $H^{-1}$ is applied:
$$p_{pixel} \sim H^{-1} \cdot p_{metric}$$

### 3.4 9-Zone Court Grid & Out-of-Bounds Model
Ground truth analysis of the CoachAI codebase (`Strategic Environment/multiagent/core.py`, `badmintoncleaner.py`) reveals a standardized 9-zone spatial discretization of the half-court. This discretization models tactical court intentions:

```text
HALF-COURT TACTICAL GRID (Relative to Receiving Player / Target Half)
-------------------------------------------------------------
Column Widths:
Left Column:   x in [0.00 m, 1.727 m]
Center Column: x in [1.727 m, 3.453 m]
Right Column:  x in [3.453 m, 5.180 m]

Row Depths (measured from Net towards Baseline):
Forecourt (Net Zone):    Delta y in [0.00 m, 1.98 m]  (Net to Short Service Line)
Midcourt (Drive Zone):   Delta y in [1.98 m, 4.70 m]  (Short Service Line to Attack Mid)
Backcourt (Rear Zone):   Delta y in [4.70 m, 6.70 m]  (Attack Mid to Baseline)
-------------------------------------------------------------
              Left Column       Center Column      Right Column
Forecourt:   Zone 2 (Left-Fore)  Zone 7 (Ctr-Fore)  Zone 1 (Right-Fore)
Midcourt:    Zone 6 (Left-Mid)   Zone 8 (Ctr-Mid)   Zone 5 (Right-Mid)
Backcourt:   Zone 4 (Left-Back)  Zone 9 (Ctr-Back)  Zone 3 (Right-Back)
-------------------------------------------------------------
Zone 10: Out-of-bounds / Shuttle landing beyond singles perimeter lines
```

**Grid Centroid Mathematical Table (Half-Court Metric Reference):**

| Grid Zone ID | Zone Tactical Name | $x_{centroid}\text{ (m)}$ | $y_{centroid}\text{ (m)}$ | Tactical Utility / Intent |
|:---:|:---|:---:|:---:|:---|
| **1** | Forecourt Right | $4.317$ | $0.990$ | Tight spinning net shot, hair-pin drop, short serve return |
| **2** | Forecourt Left | $0.863$ | $0.990$ | Cross-court net tumble, deceptive net hook, push to tramline |
| **3** | Backcourt Right | $4.317$ | $5.700$ | Deep attacking clear, baseline punch clear, fast slice drop |
| **4** | Backcourt Left | $0.863$ | $5.700$ | Round-the-head smash, deep backhand clear, cross slice |
| **5** | Midcourt Right | $4.317$ | $3.340$ | Body smash attack, flat drive exchange, half-court push |
| **6** | Midcourt Left | $0.863$ | $3.340$ | Counter drive to backhand, defensive block into open space |
| **7** | Forecourt Center | $2.590$ | $0.990$ | Center tape kill, tight tumbling net return, service push |
| **8** | Midcourt Center | $2.590$ | $3.340$ | Center line smash, fast drive directly at opponent's hip |
| **9** | Backcourt Center | $2.590$ | $5.700$ | Deep central high clear to force opponent backward |
| **10** | Out of Bounds | — | — | Fault / Unforced or Forced Out Error |

### 3.5 Complete 18 BWF Stroke Taxonomy
Based on analysis of 70,104 strokes across `ShuttleSet` and `ShuttleSet22`, exactly 18 valid stroke categories are annotated (excluding the category `未知球種` / Unknown Ball Type which is dropped during Phase 2 preprocessing). 

Phase 1 establishes the canonical mapping across Chinese annotation, English standard BWF terminology, Indonesian (ID), Malay (MS), Thai (TH), and high-level Tactical Intention Clusters:

| Code | Chinese Source | BWF English Standard | Indonesian (ID) | Malay (MS) | Thai (TH) | Tactical Cluster |
|:---:|:---|:---|:---|:---|:---|:---|
| **0** | 發短球 | Short Serve | Servis Pendek | Servis Pendek | เสิร์ฟสั้น | Service |
| **1** | 發長球 | Long Serve | Servis Panjang | Servis Tinggi | เสิร์ฟยาว | Service |
| **2** | 放小球 | Net Shot | Netting Tipis | Pukulan Jaring | หยอดหน้าเน็ต | Net Play |
| **3** | 擋小球 | Net Block / Defensive Drop | Blok Bertahan | Hadangan Jaring | บล็อกหน้าเน็ต | Defensive Net |
| **4** | 勾球 | Cross-court Net Shot | Netting Silang | Pukulan Silang | หยอดข้ามคอร์ต | Net Deception |
| **5** | 推球 | Push Shot | Pukulan Dorong | Pukulan Tolak | ดันลูก | Transition |
| **6** | 撲球 | Net Kill / Rush | Sambaran Net | Serobotan Jaring | ตบรูดเน็ต | Decisive Attack |
| **7** | 挑球 | Lift / Lob | Pukulan Lob Angkat | Pukulan Lambung | โยนหลัง | Defensive Reset |
| **8** | 防守回挑 | Defensive Lift Return | Lob Defensif | Lambungan Bertahan| รับโยนหลัง | High Defense |
| **9** | 平球 | Flat Drive | Pukulan Drive Datar| Pukulan Laju | ดาดเร็ว | Counter Attack |
| **10**| 小平球 | Driven Clear / Quick Drive | Drive Cepat | Pukulan Laju Pantas| ดาดพุ่ง | Pace Variation |
| **11**| 後場抽平球 | Backcourt Drive | Drive Garis Belakang| Laju Gelanggang Belakang| ดาดท้ายคอร์ต | Deep Counter |
| **12**| 防守回抽 | Defensive Drive Return | Drive Defensif | Laju Bertahan | รับดาดสวน | Defensive Counter |
| **13**| 長球 | High Clear | Pukulan Lob Tinggi | Pukulan Tinggi Jauh| เซฟสูง | Deep Reset |
| **14**| 切球 | Drop Shot / Slice | Pukulan Drop Shot | Pukulan Junam | หยอดตัด | Placement Attack|
| **15**| 過度切球 | Transition Drop / Half Slice| Drop Shot Transisi | Junam Transisi | ดรอปประคอง | Tactical Build-up|
| **16**| 殺球 | Full Smash | Pukulan Smash Keras | Pukulan Smesy Kuat | ตบเต็มแรง | Power Attack |
| **17**| 點扣 | Wrist Smash / Tap Smash | Smash Pergelangan | Smesy Pergelangan | ตบสะบัดข้อมือ | Speed Attack |

### 3.6 Temporal Discount Decay for Win Probability Estimation
Assigning credit for winning a rally to individual shots cannot be solved by binary attribution: a weak defensive lift is not "good" simply because the opponent made an unforced error 8 shots later, nor is a brilliant offensive smash "bad" because a subsequent net tape roll caused an error.

ShuttleCoach SEA models the tactical value function $V(s_t, a_t)$ of executing stroke $a_t$ from state $s_t$ at rally step $t \in \{1, \dots, T\}$ using a **backward temporal discount decay formulation**:
$$R_T = \begin{cases} +1.0 & \text{if current player wins rally at final stroke } T \\ -1.0 & \text{if opponent wins rally at final stroke } T \end{cases}$$
$$V(s_t, a_t) = \mathbb{E} \left[ \gamma^{(T - t)} \cdot R_T \right]$$

- **Discount Factor:** $\gamma \in [0.85, 0.90]$ (empirically calibrated so strokes closer to rally termination receive strong credit/blame, while opening serves retain an initial neutral baseline $V \approx 0.50$).
- **Probability Normalization:** The expected value is transformed into an intuitive grassroots win probability percentage $P_{win} \in [0.0, 1.0]$:
  $$P_{win}(s_t, a_t) = \frac{V(s_t, a_t) + 1.0}{2.0} \times 100\%$$

### 3.7 Formal TypeScript & Pydantic Data Dictionaries
Phase 1 standardizes the core data representations across frontend and backend boundaries.

#### TypeScript Frontend AST Schema (`src/types/tactical.ts`)
```typescript
export type StrokeCode = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15 | 16 | 17;
export type CourtGridId = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10;
export type PlayStyle = 'INA' | 'MAS' | 'THA' | 'BALANCED';

export interface CourtCoordinate {
  x: number; // meters in [0.0, 5.18]
  y: number; // meters in [0.0, 13.40]
}

export interface RallyState {
  playerPosition: CourtCoordinate;
  opponentPosition: CourtCoordinate;
  incomingStroke: StrokeCode;
  selectedStyle: PlayStyle;
  ballRound: number;
  scoreDifferential: number; // player_score - opponent_score
}

export interface StrokeRecommendation {
  strokeCode: StrokeCode;
  strokeName: string;
  confidence: number;       // Probability in [0.0, 1.0]
  winProbability: number;   // Expected win conversion in [0.0, 1.0]
  targetGrid: CourtGridId;
  targetCoordinate: CourtCoordinate;
}

export interface TacticalInferenceResult {
  topRecommendations: [StrokeRecommendation, StrokeRecommendation, StrokeRecommendation];
  coachingGuidance: {
    tacticalCue: string;
    footworkCue: string;
    riskAssessment: 'LOW' | 'MEDIUM' | 'HIGH';
  };
  inferenceLatencyMs: number;
}
```

#### Python Pydantic Backend Schema (`backend/app/schemas/tactical.py`)
```python
from pydantic import BaseModel, Field
from typing import List, Literal

class CourtCoordinateSchema(BaseModel):
    x: float = Field(..., ge=0.0, le=5.18, description="Metric court width coordinate in meters")
    y: float = Field(..., ge=0.0, le=13.40, description="Metric court length coordinate in meters")

class RallyStateSchema(BaseModel):
    player_pos: CourtCoordinateSchema
    opponent_pos: CourtCoordinateSchema
    incoming_stroke: int = Field(..., ge=0, le=17, description="Incoming BWF stroke code")
    style: Literal['INA', 'MAS', 'THA', 'BALANCED'] = 'BALANCED'
    ball_round: int = Field(default=1, ge=1, le=120)
    score_diff: int = Field(default=0, ge=-30, le=30)

class TelemetryEventSchema(BaseModel):
    rally_state: RallyStateSchema
    chosen_stroke: int = Field(..., ge=0, le=17)
    predicted_win_prob: float = Field(..., ge=0.0, le=1.0)
    client_timestamp: int
    client_app_version: str

class TelemetryBatchSchema(BaseModel):
    events: List[TelemetryEventSchema] = Field(..., max_length=50)

class ModelMetadataResponse(BaseModel):
    version: str = Field(..., example="v1.2.0")
    model_format: Literal["onnx_int8"] = "onnx_int8"
    file_size_bytes: int = Field(..., le=10485760)
    sha256_hash: str = Field(..., regex="^[a-fA-F0-9]{64}$")
    download_url: str
    changelog: str
```

---

## 4. Classic Monochrome UML 2.0 Diagram Architecture & Notation Standards

### 4.1 Aesthetic Mandates: Classic Monochrome UML 2.0 Styling
To ensure high contrast, formal academic rigor, and professional readability, all architectural diagrams conform to **Classic Monochrome UML 2.0 notation**:
- **Palette:** Strict monochrome/grayscale. All outlines, arrowheads, connector lines, and text are solid black (`#000000`). All container cards, components, and classes use crisp white backgrounds (`#ffffff`) or subtle light gray dividers (`#f4f4f4`).
- **Stereotypes:** Explicit UML 2.0 stereotypes are applied throughout:
  - `<<subsystem>>` for major application modules.
  - `<<service>>` for daemon or background processes.
  - `<<interface>>` for formal contract boundaries.
  - `<<actor>>` for human and runtime entities.
  - `<<include>>` and `<<extend>>` for use case dependencies.
- **Port & Interface Notation:** Component boundaries strictly feature ball-and-socket (lollipop) interface modeling showing provided and required service points.

### 4.2 Mermaid Theme Configuration & Global Directives
All Mermaid diagrams are styled using a centralized configuration file `.planning/specs/config/mermaid-config.json` combined with frontmatter directives:

```json
{
  "theme": "base",
  "themeVariables": {
    "primaryColor": "#ffffff",
    "primaryBorderColor": "#000000",
    "primaryTextColor": "#000000",
    "lineColor": "#000000",
    "secondaryColor": "#f8f8f8",
    "tertiaryColor": "#ffffff",
    "edgeLabelBackground": "#ffffff",
    "classText": "#000000",
    "actorBorder": "#000000",
    "actorBkg": "#ffffff",
    "actorTextColor": "#000000",
    "actorLineColor": "#000000",
    "signalColor": "#000000",
    "signalTextColor": "#000000",
    "labelBoxBkgColor": "#ffffff",
    "labelBoxBorderColor": "#000000",
    "labelTextColor": "#000000",
    "loopTextColor": "#000000",
    "noteBorderColor": "#000000",
    "noteBkgColor": "#ffffff",
    "noteTextColor": "#000000"
  }
}
```

### 4.3 Use Case Modeling (Actors, Subsystems, Boundaries)
The system boundary separates client-side local execution from optional cloud services, defining interactions across 4 distinct actors:
1. **Grassroots Youth Player:** High school or club athlete using a personal or shared smartphone on-court.
2. **Rural PE Coach:** Physical education teacher or grassroots badminton instructor structuring tactical drills for classes.
3. **Client PWA Runtime:** The local browser environment managing Web Workers, CacheStorage, and IndexedDB.
4. **Backend Service:** Optional FastAPI cloud instance providing model registry and telemetry reception.

```mermaid
flowchart TB
    %% Classic Monochrome Styling Directive
    classDef actorStyle fill:#ffffff,stroke:#000000,stroke-width:2px,color:#000000;
    classDef systemStyle fill:#ffffff,stroke:#000000,stroke-width:2px,stroke-dasharray: 5 5,color:#000000;
    classDef ucStyle fill:#ffffff,stroke:#000000,stroke-width:1.5px,color:#000000;

    subgraph Actors[" "]
        Player["<<actor>>\nGrassroots Youth Player"]:::actorStyle
        Coach["<<actor>>\nRural PE Coach"]:::actorStyle
        Runtime["<<actor>>\nClient PWA Runtime"]:::actorStyle
        Backend["<<actor>>\nBackend Service"]:::actorStyle
    end

    subgraph ClientBoundary["<<subsystem>> ShuttleCoach SEA (Offline PWA Core)"]
        UC1(["UC-01: Query Tactical Shot & Landing Zone"]):::ucStyle
        UC2(["UC-02: Configure Regional Playstyle (INA/MAS/THA)"]):::ucStyle
        UC3(["UC-03: Simulate Interactive Mini-Rally"]):::ucStyle
        UC4(["UC-04: View Youth Tactical Coaching Cues"]):::ucStyle
        UC5(["UC-05: Pre-cache Assets & Model Weights"]):::ucStyle
        UC6(["UC-06: Verify Offline Cache Integrity (SHA-256)"]):::ucStyle
        UC7(["UC-07: Execute In-Browser Wasm Inference"]):::ucStyle
        UC8(["UC-08: Validate Court Metric Coordinates"]):::ucStyle
    end

    subgraph CloudBoundary["<<subsystem>> Optional Cloud Sync Tier"]
        UC9(["UC-09: Check Model Version Update"]):::ucStyle
        UC10(["UC-10: Flush Ephemeral Anonymous Telemetry"]):::ucStyle
        UC11(["UC-11: Stage Smartphone Video Clip (v2)"]):::ucStyle
    end

    Player --> UC1
    Player --> UC3
    Coach --> UC1
    Coach --> UC2
    Coach --> UC4
    Coach --> UC11

    UC1 -.->|<<include>>| UC8
    UC1 -.->|<<include>>| UC7
    UC1 -.->|<<include>>| UC4
    UC1 -.->|<<extend>>| UC3
    UC1 -.->|<<extend>>| UC11

    Runtime --> UC5
    Runtime --> UC6
    Runtime --> UC7
    Runtime -.->|<<extend>>| UC9
    Runtime -.->|<<extend>>| UC10

    UC9 --> Backend
    UC10 --> Backend
    UC11 --> Backend
```

### 4.4 Component Architecture with Ball-and-Socket Port Modeling
The component architecture decomposes ShuttleCoach SEA into 4 major subsystems, explicitly documenting provided (lollipop) and required (socket) interfaces.

```mermaid
classDiagram
    class ITacticalPredictor {
        <<interface>>
        +predictOptimalStroke(state: RallyState) StrokeDistribution
        +predictLandingZone(state: RallyState) GridDistribution
        +evaluateWinProbability(state: RallyState, stroke: StrokeCode) float
    }
    class IRallyStateStore {
        <<interface>>
        +setPlayerPosition(pos: CourtCoordinate) void
        +setOpponentPosition(pos: CourtCoordinate) void
        +setIncomingStroke(stroke: StrokeCode) void
        +setPlayStyle(style: PlayStyle) void
        +resetRally() void
        +subscribe(listener: Function) Unsubscribe
    }
    class ICourtRenderer {
        <<interface>>
        +renderCourtLines(dimensions: BWFDimensions) void
        +renderPlayerPuck(pos: CourtCoordinate) void
        +renderTrajectoryArrow(start: CourtCoordinate, end: CourtCoordinate, confidence: float) void
        +renderTargetGrid(gridId: CourtGridId, prob: float) void
    }
    class IModelRegistry {
        <<interface>>
        +getLatestModelMetadata() ModelMetadataResponse
        +downloadQuantizedWeights(version: string) Blob
    }
    class ITelemetrySync {
        <<interface>>
        +enqueueEvent(event: TelemetryEvent) void
        +flushBatch() Promise~void~
    }
    class IVideoStaging {
        <<interface>>
        +requestUploadSession(metadata: VideoMetadata) UploadSessionResponse
        +uploadVideoChunk(sessionId: string, chunk: Blob) UploadStatus
    }

    class WebWorkerEngine {
        <<subsystem>>
        -ortSession: InferenceSession
        +predictOptimalStroke()
    }
    class CourtStoreService {
        <<subsystem>>
        -state: RallyState
        +subscribe()
    }
    class CanvasRendererService {
        <<subsystem>>
        -svgRoot: SVGElement
        +renderCourtLines()
    }
    class FastAPIBackendService {
        <<subsystem>>
        -modelRepository: S3Storage
        +getLatestModelMetadata()
    }

    WebWorkerEngine ..|> ITacticalPredictor : realizes
    CourtStoreService ..|> IRallyStateStore : realizes
    CanvasRendererService ..|> ICourtRenderer : realizes
    FastAPIBackendService ..|> IModelRegistry : realizes
    FastAPIBackendService ..|> ITelemetrySync : realizes
    FastAPIBackendService ..|> IVideoStaging : realizes

    CourtStoreService --> ITacticalPredictor : requires
    CourtStoreService --> ICourtRenderer : requires
    CourtStoreService ..> ITelemetrySync : optional_sync
```

### 4.5 Dual State Machine Architecture

#### State Machine 1: Court Interaction Lifecycle
Models the on-court user gesture flow from baseline ready state through multi-step mini-rally simulation:

```mermaid
stateDiagram-v2
    [*] --> IdleCourt: App Initialized / Court Displayed

    IdleCourt --> PlayerPositioned: Tap/Drag My Position Puck
    PlayerPositioned --> BothPositionsSet: Tap/Drag Opponent Position Puck
    BothPositionsSet --> StrokeDesignated: Select Incoming Stroke Type
    
    StrokeDesignated --> InferringWasm: Dispatch State to Web Worker
    
    state InferringWasm {
        [*] --> PostMessageSent
        PostMessageSent --> TensorComputation: ort.InferenceSession.run()
        TensorComputation --> PostMessageReceived: Return Top 3 & Landing
        PostMessageReceived --> [*]
    }

    InferringWasm --> RecommendationActive: Inference Completed (<=50ms)
    
    RecommendationActive --> TacticalAdjustment: Modify Style / Reposition Marker
    TacticalAdjustment --> InferringWasm: Instant Re-inference Triggered
    
    RecommendationActive --> ChainingMiniRally: Tap "Next Stroke" Button
    ChainingMiniRally --> BothPositionsSet: Opponent becomes Hitter, Player Recovers
    
    RecommendationActive --> IdleCourt: Tap "Reset Drill"
```

#### State Machine 2: PWA Cache & Connectivity Lifecycle
Models the local-first tiered caching lifecycle under unpredictable rural connectivity:

```mermaid
stateDiagram-v2
    [*] --> BrowserColdBoot: User Opens URL / PWA Launcher

    BrowserColdBoot --> ServiceWorkerInstalling: First Online Visit
    ServiceWorkerInstalling --> ShellPrecached: Workbox Caches App Shell (HTML/JS/CSS)
    ShellPrecached --> IndexedDBDownloading: Fetch quantized ONNX model blob
    
    IndexedDBDownloading --> VerifyingIntegrity: Compute SHA-256 Hash
    
    state VerifyingIntegrity {
        [*] --> HashMatch: Checksum Valid
        [*] --> HashMismatch: Checksum Corrupted
    }
    
    HashMismatch --> IndexedDBDownloading: Evict & Re-download Blob
    HashMatch --> OfflineReadyState: Save Blob with Model Version Key
    
    OfflineReadyState --> ActiveOfflineExecution: Disconnect Network / Airplane Mode
    ActiveOfflineExecution --> ActiveOfflineExecution: 100% In-Memory Wasm Inferences (0 Network Calls)
    
    ActiveOfflineExecution --> SilentBackgroundSync: Cellular/Wi-Fi Connection Restored
    
    state SilentBackgroundSync {
        [*] --> QueryModelVersion: GET /api/v1/model/latest
        QueryModelVersion --> NoUpdate: Remote Version == Local Version
        QueryModelVersion --> NewModelFound: Remote Version > Local Version
        NewModelFound --> BackgroundBlobFetch: Download New INT8 Artifact
        BackgroundBlobFetch --> UpdateIndexedDB: Replace Model Blob on Idle
        [*] --> FlushTelemetry: navigator.sendBeacon(batch)
    }

    SilentBackgroundSync --> ActiveOfflineExecution: Synchronization Finished
```

### 4.6 Multi-Level Data Flow Architecture (DFD)

#### DFD Level 0: System Context Diagram
Establishes the boundary separating human actors, external corpora, client execution, and backend services.

```mermaid
flowchart TD
    classDef actorStyle fill:#ffffff,stroke:#000000,stroke-width:2px,color:#000000;
    classDef processStyle fill:#ffffff,stroke:#000000,stroke-width:2px,color:#000000;
    classDef storeStyle fill:#ffffff,stroke:#000000,stroke-width:1.5px,stroke-dasharray: 2 2,color:#000000;

    Player["<<actor>>\nGrassroots Youth Player / Coach"]:::actorStyle
    Corpus[("CoachAI ShuttleSet Corpus\n(70,000+ Annotated Strokes)")]:::storeStyle
    
    SystemBoundary(("0.0\nShuttleCoach SEA\nSystem")):::processStyle
    
    BackendServer["<<actor>>\nFastAPI Cloud Service\n(Model Distribution & Sync)"]:::actorStyle

    Player -->|1. Tap Court Positions & Select Stroke| SystemBoundary
    SystemBoundary -->|2. Render Trajectory, Target Grid & Coaching Cues| Player
    Corpus -->|3. Match Video Annotations & Homography Matrices| SystemBoundary
    SystemBoundary -->|4. Optional Anonymous Telemetry Batches| BackendServer
    BackendServer -->|5. Latest Model Artifacts & Metadata| SystemBoundary
```

#### DFD Level 1: Functional Decomposition DFD
Decomposes the system into 6 core functional processes:

```mermaid
flowchart TD
    classDef proc fill:#ffffff,stroke:#000000,stroke-width:1.5px,color:#000000;
    classDef data fill:#ffffff,stroke:#000000,stroke-width:1px,stroke-dasharray: 3 3,color:#000000;

    ShuttleSetRaw[("ShuttleSet CSVs")]:::data
    
    P1["1.0 Regional Match Extraction\n& Homography Normalization"]:::proc
    CleanedParquet[("Cleaned Metric Matches\n(Parquet)")]:::data
    
    P2["2.0 Feature Tensor Pipeline\n& Temporal Discounting"]:::proc
    TrainingTensors[("Normalized Tensors\n(train/val/test)")]:::data
    
    P3["3.0 Multi-Head ML Training\n& INT8 ONNX Quantization"]:::proc
    ONNXModel[("Quantized ONNX Model\n(<=10MB)")]:::data

    P4["4.0 Tiered Cache Ingestion\n(Workbox & IndexedDB)"]:::proc
    ClientStorage[("Client CacheStorage\n& IndexedDB")]:::data

    P5["5.0 Web Worker In-Browser\nWasm Inference Engine"]:::proc
    
    P6["6.0 Interactive 2D Court Board\n& Visual Overlay Rendering"]:::proc

    UserInteraction[("User Tap Gestures\n& Selected Stroke")]:::data
    CoachingDisplay[("Rendered Tactical Arrows\n& Youth Advice Card")]:::data

    ShuttleSetRaw --> P1
    P1 --> CleanedParquet
    CleanedParquet --> P2
    P2 --> TrainingTensors
    TrainingTensors --> P3
    P3 --> ONNXModel
    ONNXModel --> P4
    P4 --> ClientStorage
    ClientStorage --> P5
    UserInteraction --> P6
    P6 -->|Rally State Tensor| P5
    P5 -->|Top-3 Predictions & Grids| P6
    P6 --> CoachingDisplay
```

---

## 5. Mermaid CLI (`@mermaid-js/mermaid-cli`) Automated SVG Generation Pipeline

### 5.1 Tooling Evaluation & Headless Environment Setup
The compilation of text-based Mermaid code blocks into standalone vector graphics (.svg) requires a deterministic, headless automation pipeline.
- **Engine Verified:** `@mermaid-js/mermaid-cli` (v11.17.1).
- **Runtime:** Node.js v20.20.2 / npm 10.8.2.
- **Headless Browser Execution:** Puppeteer executes headless Chromium (installed and cached in `~/.cache/puppeteer`).
- **Sandbox Configuration:** For headless continuous integration and local macOS execution, Chromium must be launched with:
  ```json
  {
    "args": ["--no-sandbox", "--disable-setuid-sandbox"]
  }
  ```

### 5.2 Deterministic Compilation Architecture (`compile-diagrams.mjs`)
Phase 1 implements a dedicated Node.js compilation runner script located at `.planning/specs/scripts/compile-diagrams.mjs`. 

The compilation architecture functions as follows:
1. Scans `.planning/specs/DIAGRAMS.md` or dedicated diagram definition files in `.planning/specs/diagrams/*.mmd`.
2. Applies the centralized Classic Monochrome theme configuration from `.planning/specs/config/mermaid-config.json`.
3. Invokes `mmdc` programmatically or via child process execution:
   ```bash
   npx @mermaid-js/mermaid-cli -i <input.mmd> -o <output.svg> -c .planning/specs/config/mermaid-config.json -b transparent
   ```
4. Validates that every output SVG:
   - Exists on disk with non-zero size ($> 1\text{ KB}$).
   - Contains a valid XML `<svg ...>` root tag.
   - Contains no `Syntax error` or render failure strings.

### 5.3 Batch Processing, Caching & Validation of SVG Assets
To optimize execution speed, the compilation script maintains an MD5 content hash cache (`.diagrams.cache.json`). Diagrams whose Mermaid source has not changed since the last run are skipped.

The full suite of 10 standalone SVG vector assets generated:
1. `use-case-system.svg`
2. `component-architecture.svg`
3. `sequence-tactical-query.svg`
4. `sequence-offline-cache.svg`
5. `sequence-cold-boot.svg`
6. `sequence-telemetry-sync.svg`
7. `state-court-lifecycle.svg`
8. `state-pwa-cache.svg`
9. `dfd-level-0.svg`
10. `dfd-level-1.svg`

---

## 6. Detailed Operational Scenarios & Interface Contracts

### 6.1 Fully-Dressed Cockburn Use Cases

#### UC-01: Query Tactical Shot & Optimal Landing Zone
- **Primary Actor:** Grassroots Youth Player / Rural PE Coach
- **Scope:** ShuttleCoach SEA Client PWA
- **Level:** User Goal
- **Stakeholders & Interests:**
  - *Youth Player:* Wants instant, clear tactical guidance on what shot to hit and where to place it to maximize win probability.
  - *Rural PE Coach:* Wants accurate model recommendations grounded in elite Southeast Asian play to reinforce training drills.
- **Preconditions:**
  - PWA application is loaded on mobile browser.
  - ONNX runtime session is initialized in dedicated Web Worker.
- **Trigger:** User taps the court grid or selects an incoming stroke.
- **Main Success Scenario (Nominal Flow):**
  1. User touches the interactive 2D court board to position the "My Position" puck.
  2. System snaps coordinates to metric court meters and updates puck visual marker.
  3. User touches the court board to position the "Opponent Position" puck.
  4. User taps the incoming stroke selector (e.g., "Full Smash to Forehand").
  5. Court board dispatches updated `RallyState` to `RallyStateStore`.
  6. Store constructs normalized state vector and sends `EXECUTE_INFERENCE` message to Web Worker.
  7. Web Worker executes ONNX WebAssembly inference in $<50\text{ ms}$.
  8. Worker posts back top 3 stroke classifications, confidence scores, optimal landing grid ID, continuous coordinates, and win probability.
  9. Court board renders high-contrast flight path trajectory arrow pointing to the target landing grid.
  10. UI displays the Grassroots Youth Coaching Card with plain-language tactical advice.
- **Extensions / Alternative Flows:**
  - *3a. User changes regional playstyle switch (e.g., to INA Deception):*
    - 3a1. System immediately re-weights candidate shot distribution to favor net tumbles and deceptive slices.
    - 3a2. Trajectory overlay updates in real-time ($<50\text{ ms}$).
  - *6a. User drags puck outside singles court boundary:*
    - 6a1. Coordinate validator clamps marker to nearest perimeter line ($x \in [0.0, 5.18]$, $y \in [0.0, 13.40]$).
    - 6a2. Marker vibrates lightly (haptic feedback) and displays warning tooltip: "Snapped to Singles Boundary".
- **Exception Flow:**
  - *7a. Web Worker inference times out (>200ms) or encounters Wasm memory fault:*
    - 7a1. System logs error to console and re-initializes Web Worker session.
    - 7a2. UI displays fallback tactical heuristic based on standard geometric court angles.
- **Postconditions:**
  - Recommended shot and flight path remain visible on court board.
  - State history is updated in memory for mini-rally chaining.

---

### 6.2 Formal Component Interface Contracts

#### 1. `ITacticalPredictor` (Web Worker Interface)
```typescript
export interface ITacticalPredictor {
  /**
   * Initializes the ONNX Runtime WebAssembly execution session
   * @param modelBlob Binary buffer containing quantized INT8 ONNX weights
   */
  initializeSession(modelBlob: ArrayBuffer): Promise<boolean>;

  /**
   * Predicts probability distributions over the 18 BWF stroke categories
   * @param state Current metric rally state
   */
  predictOptimalStroke(state: RallyState): Promise<StrokeDistribution>;

  /**
   * Predicts the optimal court landing zone (grids 1-9) and metric coordinate
   * @param state Current metric rally state
   */
  predictLandingZone(state: RallyState): Promise<LandingZoneDistribution>;

  /**
   * Computes expected rally win probability for a candidate stroke
   */
  evaluateWinProbability(state: RallyState, candidateStroke: StrokeCode): Promise<number>;
}
```

#### 2. `IRallyStateStore` (State Management Interface)
```typescript
export interface IRallyStateStore {
  getState(): RallyState;
  setPlayerPosition(pos: CourtCoordinate): void;
  setOpponentPosition(pos: CourtCoordinate): void;
  setIncomingStroke(stroke: StrokeCode): void;
  setPlayStyle(style: PlayStyle): void;
  stepMiniRally(): void;
  resetDrill(): void;
  subscribe(listener: (state: RallyState) => void): () => void;
}
```

#### 3. `ICourtRenderer` (SVG / Canvas Visual Interface)
```typescript
export interface ICourtRenderer {
  renderCourt(): void;
  updatePuck(type: 'player' | 'opponent', pos: CourtCoordinate): void;
  drawTrajectoryArrow(from: CourtCoordinate, to: CourtCoordinate, confidence: number): void;
  highlightTargetZone(gridId: CourtGridId, intensity: number): void;
  clearOverlay(): void;
}
```

### 6.3 Dual-Tier Backend REST API Contracts (OpenAPI 3.1)
The backend service exposes minimal, high-efficiency endpoints:

#### Endpoint 1: Model Registry Metadata
- **Route:** `GET /api/v1/model/latest`
- **Response Contract (200 OK):**
```json
{
  "version": "1.0.0",
  "format": "onnx_int8",
  "file_size_bytes": 4892416,
  "sha256": "8f4e2b1a9c3d4e5f6a7b8c9d0e1f2a3b4c5d6e7f8a9b0c1d2e3f4a5b6c7d8e9f",
  "download_url": "https://cdn.shuttlecoach-sea.org/models/shuttlecoach-v1.0.0-int8.onnx",
  "changelog": "Trained on combined ShuttleSet & ShuttleSet22 INA/MAS/THA singles matches."
}
```

#### Endpoint 2: Anonymous Rally Telemetry (Opt-in)
- **Route:** `POST /api/v1/telemetry`
- **Request Contract:**
```json
{
  "events": [
    {
      "rally_state": {
        "player_pos": {"x": 2.59, "y": 11.20},
        "opponent_pos": {"x": 1.20, "y": 2.10},
        "incoming_stroke": 16,
        "style": "INA",
        "ball_round": 4,
        "score_diff": -2
      },
      "chosen_stroke": 3,
      "predicted_win_prob": 0.62,
      "client_timestamp": 1715472000,
      "client_app_version": "1.0.0"
    }
  ]
}
```

#### Endpoint 3: Roadmap Video Clip Upload Staging (v2 Hook)
- **Route:** `POST /api/v1/video/upload-session`
- **Request Contract:**
```json
{
  "file_name": "ginting_drill_sample.mp4",
  "file_size_bytes": 14205800,
  "video_duration_seconds": 18.5,
  "mime_type": "video/mp4",
  "device_model": "Xiaomi Redmi 9A"
}
```
- **Response Contract (201 Created):**
```json
{
  "session_id": "vid_sess_7a9f2b1c",
  "upload_url": "https://staging.shuttlecoach-sea.org/uploads/vid_sess_7a9f2b1c",
  "expires_at": 1715475600,
  "status": "READY_FOR_UPLOAD"
}
```

### 6.4 Web Worker Typed Messaging Protocol
To prevent garbage collection pauses and UI frame drops on budget smartphones, all communication between the React main thread and the ONNX Web Worker utilizes structured, typed messages:

```typescript
// Main Thread -> Web Worker
export type WorkerInboundMessage =
  | { type: 'INIT_ENGINE'; payload: { modelBuffer: ArrayBuffer } }
  | { type: 'RUN_INFERENCE'; payload: { state: RallyState; requestId: string } };

// Web Worker -> Main Thread
export type WorkerOutboundMessage =
  | { type: 'ENGINE_INITIALIZED'; payload: { success: boolean; memoryBytes: number } }
  | { type: 'INFERENCE_SUCCESS'; payload: { result: TacticalInferenceResult; requestId: string } }
  | { type: 'ENGINE_ERROR'; payload: { errorCode: string; errorMessage: string; requestId?: string } };
```

---

## 7. Non-Functional Requirements & Performance SLAs

### 7.1 Quantitative Performance Ceilings & Execution Budgets

| Metric Parameter | Maximum Hard Ceiling | Verification Target | Architecture Enforcement Mechanism |
|:---|:---:|:---:|:---|
| **Wasm Inference Latency** | $\le 50\text{ ms}$ | $\le 25\text{ ms}$ | ONNX Runtime Web single-thread Wasm SIMD execution in dedicated Web Worker. |
| **Quantized Model Size** | $\le 10\text{ MB}$ | $\le 5\text{ MB}$ | INT8 dynamic quantization applied to PyTorch/LightGBM model weights. |
| **PWA Shell Bundle Size** | $\le 200\text{ KB}$ | $\le 150\text{ KB}$ | Vite tree-shaking, code-splitting, modern ES2022 target, Brotli/Gzip compression. |
| **Mobile RAM Footprint** | $\le 150\text{ MB}$ | $\le 100\text{ MB}$ | Ephemeral tensor disposal (`dispose()`), minimal SVG DOM tree, zero video canvas in v1. |
| **Offline Network Requests** | Exact $0$ requests | $0$ requests | Workbox Service Worker Cache-First strategy + IndexedDB blob storage. |
| **UI Touch Frame Rate** | $60\text{ fps}$ ($\ge 58\text{ fps}$) | $60\text{ fps}$ | Hardware-accelerated SVG transform, off-main-thread Web Worker inference. |
| **Touch Target Dimensions** | $\ge 48\text{px} \times 48\text{px}$ | $52\text{px} \times 52\text{px}$ | WCAG 2.1 AAA touch accessibility for mobile court pucks and buttons. |

### 7.2 Reliability, Availability & Fault Tolerance Guarantees
1. **100% Offline Cold Boot Guarantee:** The PWA must launch and operate with zero degradation in functionality when opened in Airplane Mode with an empty HTTP cache, provided the application was opened once during installation.
2. **Crash-Free Shared Device Resets:** Tapping "Reset Drill" must clear the local memory state within $<10\text{ ms}$ without reloading the browser tab or discarding the cached ONNX weights in the Web Worker.
3. **Corrupted Cache Self-Healing:** If an IndexedDB model binary fails its SHA-256 integrity check upon boot, the runtime falls back to an embedded lightweight tabular heuristic and prompts the user to refresh when internet connectivity is next detected.

### 7.3 Privacy-by-Design & Zero-PII Policy
1. **Zero Mandatory User Accounts:** Grassroots players and coaches access all tactical features immediately without sign-in, authentication tokens, email collection, or social login requirements.
2. **Local-First Telemetry Guarantee:** All rally queries remain strictly in-memory on the client device. 
3. **Opt-in Anonymous Telemetry:** If telemetry is explicitly enabled in settings, data is stripped of all hardware fingerprints, IP addresses, and unique device identifiers. Batches are limited to a maximum buffer of 50 anonymized query events and dispatched via `navigator.sendBeacon`.

### 7.4 Qualitative Pedagogical Usability & Contrast Standards
1. **Direct Sunlight Readability:** Physical education classes in Southeast Asia frequently take place on outdoor open-air concrete courts under intense tropical sunlight. The PWA interface enforces a **minimum contrast ratio of 7:1** (WCAG 2.1 AAA) using high-contrast black boundary lines on a pure white court surface, with vivid color-coded confidence indicators (Green `#16a34a`, Amber `#d97706`, Red `#dc2626`).
2. **Youth-Appropriate Language:** Tactical advice cards use concise, conversational terminology written at a Flesch-Kincaid Grade Level $\le 6$, ensuring comprehension by 10 to 14-year-old student athletes.

---

## 8. UN SDG 4 & 10 Pedagogical Framework & Rural Constraints

### 8.1 UN SDG 4 (Quality Education) Pedagogical Architecture
- **Target 4.1 & 4.7:** Ensuring that all youth achieve physical literacy, tactical critical thinking, and structured sports education.
- **The Rural Education Gap:** In urban academies, elite youth athletes receive individualized tactical video analysis and one-on-one coaching feedback. In rural schools across Southeast Asia, physical education teachers often supervise 30 to 50 students simultaneously across 1 or 2 outdoor courts, lacking specialized badminton tactical certifications.
- **Pedagogical Integration:** ShuttleCoach SEA bridges this divide by functioning as an automated "Tactical Assistant Coach". Rather than displaying abstract statistical matrices, it presents actionable physical cues (e.g., *"Step forward with dominant foot; slice shuttle sharply across net to open opponent's backcourt"*).

### 8.2 UN SDG 10 (Reduced Inequalities) Regional Democratization
- **Target 10.2 & 10.3:** Empowering social, economic, and regional inclusion by democratizing elite sports technology.
- **Closing the North-South & Urban-Rural Divide:** Advanced sports AI analytics (Hawk-Eye, TrackNet, BWF tournament analytics) are proprietary systems costing thousands of dollars per match and requiring high-performance workstation GPUs. ShuttleCoach SEA packages elite championship models (trained on Ginting, Lee Zii Jia, Kunlavut Vitidsarn, and Ratchanok Intanon) into a zero-cost, browser-accessible PWA that runs entirely offline on entry-level Android devices.

### 8.3 Grassroots Persona Profiles

```mermaid
mindmap
  root((Grassroots Personas))
    Student Budi
      Location: Rural Tasikmalaya, West Java, ID
      Hardware: Xiaomi Redmi 9A (3GB RAM, Helio G25)
      Connectivity: No data at outdoor school court
      Need: Self-directed practice, clear visual arrows
      Language: Bahasa Indonesia / Visuals
    Coach Somchai
      Location: Rural Isan Province, Thailand
      Hardware: Shared School Tablet / Vivo Y15
      Connectivity: Intermittent 3G hotspot
      Need: Group tactical drills, style comparisons
      Language: Thai / English terminology
```

#### Persona A: "Budi" — Grassroots Youth Athlete
- **Age:** 14 years old
- **Location:** Rural Tasikmalaya regency, West Java, Indonesia
- **Device Profile:** Shared entry-level Xiaomi Redmi 9A (3GB RAM, MediaTek Helio G25 processor, Android 10).
- **Environment:** Outdoor concrete school court with high ambient glare; zero cellular data reception on school grounds.
- **Usage Pattern:** Opens ShuttleCoach SEA before practice via school Wi-Fi, walks to outdoor court in Airplane Mode, experiments with shot selections by dragging pucks, and tests tactical combinations during uncoached peer drills.
- **Critical Requirements:** Sub-50ms touch response, high-contrast outdoor display, complete offline functionality, Bahasa Indonesia localization.

#### Persona B: "Coach Somchai" — Rural Physical Education Teacher
- **Age:** 48 years old
- **Location:** Rural school in Isan region, Northeastern Thailand
- **Device Profile:** 4-year-old Vivo smartphone or shared school Android tablet.
- **Environment:** Multi-purpose open-air gymnasium managing 35 eighth-grade students across two courts.
- **Usage Pattern:** Gathers students around the tablet for a 5-minute tactical demonstration. Sets "Opponent Smash" and toggles between "INA Deceptive Net" and "MAS Attack" to visually illustrate positional counters and recovery footwork before running shuttle-feeding drills.
- **Critical Requirements:** One-tap drill reset, instant regional playstyle toggling, large readable text cards, Thai language support.

### 8.4 Rural Field Operational Realities & Specialized Edge Flows
1. **Shared Multi-Student Device Reset Flow:** Single-tap "Clear State" button immediately resets puck positions to base serve locations without prompting modal confirmation dialogues, enabling rapid hand-offs between students in drill rotations.
2. **Instant In-Session Multilingual Switching:** Language toggle dropdown (ID, MS, TH, EN) re-renders all UI labels, stroke descriptions, and coaching cards instantly in memory without initiating page reloads or network requests.
3. **Aggressive Battery Conservation:** Automatic reduction of canvas redraw loops to 0 fps when puck positions are stationary, preserving battery life on aging smartphone batteries under tropical heat.

---

## 9. Validation Architecture

### 9.1 Automated Diagram Linting & Syntax Verification
All Mermaid diagrams are subject to automated syntax validation prior to commit or phase sign-off.
- **Test Strategy:** A headless verification script parses `.planning/specs/DIAGRAMS.md`, extracts all fenced `mermaid` blocks into temporary `.mmd` files, and runs them through `@mermaid-js/mermaid-cli`.
- **Pass Gate:** Exit code `0` on all diagram blocks. Zero unhandled promise rejections or Puppeteer navigation errors.

### 9.2 Headless SVG Integrity Testing Strategy
Every generated SVG in `.planning/specs/diagrams/` is validated via an automated test runner:
- **File Existence Check:** All 10 mandated SVG files exist on disk.
- **File Size Gate:** Every SVG file size must satisfy $1\text{ KB} \le \text{file size} \le 1\text{ MB}$.
- **XML Structure Verification:** File must start with `<svg` and terminate with `</svg>`.
- **Negative Pattern Assertion:** File must NOT contain the substrings:
  - `"Syntax error"`
  - `"Parse error"`
  - `"UnknownDiagramError"`

### 9.3 Requirements Traceability Verification Matrix (RTVM)
The SRS maintains an end-to-end traceability matrix verifying that every requirement has an assigned verification method and target metric:

```mermaid
flowchart LR
    SPEC[SPEC-01..04\nPhase 1: Specs & UML] --> DATA[DATA-01..05\nPhase 2: Preprocessing]
    DATA --> MODEL[MODEL-01..05\nPhase 3: Tactical ML]
    MODEL --> EXPORT[EXPORT-01..03\nPhase 4: ONNX INT8]
    EXPORT --> OFFLINE[OFFLINE-01..04\nPhase 6: WebAssembly]
    SPEC --> BOARD[BOARD-01..05\nPhase 5: Court UI]
    BOARD --> OFFLINE
    OFFLINE --> TIER2[TIER2-01..03\nPhase 7: FastAPI]
    TIER2 --> EVAL[EVAL-01..03\nPhase 8: End-to-End QA]
```

### 9.4 Cross-Layer Schema Parity Test (TypeScript to Pydantic)
To ensure long-term architectural stability across frontend and backend boundaries:
- Automated JSON Schema export from Python Pydantic models (`backend/app/schemas/`).
- Automated JSON Schema export from TypeScript interfaces (`src/types/tactical.ts`) using `ts-json-schema-generator`.
- CI assertion script confirming field names, numeric ranges, and required properties are mathematically identical.

### 9.5 Phase Acceptance Test Suite & Gate Criteria
Phase 1 is considered formally verified and complete only when all of the following acceptance criteria pass:
1. `SRS.md` exists in `.planning/specs/` containing all IEEE 830 / ISO 29148 sections, embedded BDD criteria, and Appendices A through D.
2. `DIAGRAMS.md` exists in `.planning/specs/` containing valid Mermaid markdown blocks for the complete UML 2.0 suite.
3. All 10 standalone monochrome SVG assets exist in `.planning/specs/diagrams/` and pass headless XML integrity checks.
4. Requirements SPEC-01, SPEC-02, SPEC-03, and SPEC-04 are verified and mapped 1-to-1 in `REQUIREMENTS.md`.

---

## 10. Pitfalls, Traps & Mitigation Strategies

### 10.1 Specification Traps & Prevention
- **Trap 1: "Write-Once, Stale-Forever" Architecture Documentation.**  
  *Risk:* Specifications and architecture diagrams often diverge from actual code as soon as development begins.  
  *Mitigation:* Tie diagram validation directly to headless test runners. Codify interface schemas in source code first, then import or mirror them directly into the SRS appendices.
- **Trap 2: Ambiguous Qualitative Acceptance Criteria.**  
  *Risk:* Requirements like "system must respond quickly" or "coaching advice should be clear" are untestable.  
  *Mitigation:* Mandate strict quantitative metrics for all non-functional requirements (e.g., $\le 50\text{ ms}$ Wasm latency, $\le 10\text{ MB}$ asset size, Flesch-Kincaid $\le 6$).

### 10.2 Mermaid Modeling Pitfalls & Syntax Workarounds
- **Trap 3: Mermaid Class Diagram Port / Interface Limitations.**  
  *Risk:* Mermaid's `classDiagram` does not have native visual "lollipop and socket" graphic tokens like enterprise Enterprise Architect or MagicDraw tools.  
  *Mitigation:* Model interfaces using formal `<<interface>>` class stereotypes and realization arrows (`..|>`), paired with ball-and-socket notation in descriptive component text.
- **Trap 4: Subgraph Label Parsing Errors in Mermaid CLI.**  
  *Risk:* Using unquoted special characters (parentheses, slashes, hyphens) in subgraph identifiers causes `mmdc` parser crashes.  
  *Mitigation:* Strictly use alphanumeric ASCII tokens for subgraph IDs (e.g., `subgraph ClientBoundary["<<subsystem>> ShuttleCoach SEA"]`), placing human-readable text inside explicit double-quoted labels.

### 10.3 WebAssembly & Mobile Browser Resource Traps
- **Trap 5: Main-Thread UI Freezes during Wasm Tensor Inference.**  
  *Risk:* Executing `ort.InferenceSession.run()` on the browser main UI thread blocks user touch gestures and canvas rendering for 40-100ms on budget MediaTek processors, violating the 60fps responsiveness SLA.  
  *Mitigation:* Explicitly mandate a dedicated Web Worker architecture in the specification. The UI thread communicates purely via asynchronous `postMessage()`, keeping the main thread permanently unblocked.
- **Trap 6: ArrayBuffer Memory Leaks across PostMessage Boundaries.**  
  *Risk:* Repeated structured cloning of large Float32Arrays between the UI thread and Web Worker causes garbage collection thrashing and eventual tab termination on 3GB RAM devices.  
  *Mitigation:* Pass compact numerical arrays or use Transferable Objects (`postMessage(msg, [buffer])`) to achieve zero-copy pointer transfers across worker boundaries.

### 10.4 Coordinate System & Homography Traps
- **Trap 7: Metric Aspect Ratio Distortion on Mobile Canvas.**  
  *Risk:* The badminton court aspect ratio ($13.40\text{ m} / 5.18\text{ m} \approx 2.586$) does not match smartphone screen aspect ratios ($16:9 \approx 1.77$ or $20:9 \approx 2.22$), risking stretched lines or warped tactical angles.  
  *Mitigation:* Anchor the SVG canvas to a fixed internal metric viewport (`viewBox="0 0 518 1340"`) with `preserveAspectRatio="xMidYMid meet"`. All puck coordinates are calculated relative to internal metric meters, making the layout immune to responsive parent container stretching.
- **Trap 8: Inverse Homography Confusion.**  
  *Risk:* Confusing the forward matrix $H$ (pixel $\to$ real meters) with the inverse matrix $H^{-1}$ (real meters $\to$ pixel), resulting in inverted or negative coordinates.  
  *Mitigation:* Appendix A of the SRS explicitly defines $H$ as the mapping from camera space to the standardized $[0, 5.18] \times [0, 13.40]$ metric frame, and documents the algebraic inversion step for video reprojection.

---

## RESEARCH COMPLETE
