# Phase 1: Software Engineering Specification & Architecture Diagrams - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md — this log preserves the alternatives considered.

**Date:** 2026-11-12  
**Phase:** 1-Software Engineering Specification & Architecture Diagrams  
**Areas discussed:** SRS Format & Standard, Diagram Modeling Hierarchy & Tooling, Actor Personas & Use Case Granularity, Dual-Tier & Offline State Specification  

---

## SRS Format & Standard

### Question 1: Specification Framework
| Option | Description | Selected |
|--------|-------------|:--------:|
| Hybrid Comprehensive GSE | Merges formal IEEE 830/29148 structural rigor (System scope, Functional/Non-Functional matrices, Data dictionary, SDG 4/10 impact) with modern BDD acceptance criteria (Given/When/Then). | ✓ |
| Pure IEEE 830 / ISO 29148 Standard | Strictly academic/enterprise specification structure with traditional requirement numbering and traceability matrices. | |
| Agile Product Spec (PRD / RFC) | User story-driven, focused on feature specs, Gherkin scenarios, and API/component interface contracts. | |
| You decide | Antigravity chooses the optimal format for engineering review. | |

**User's choice:** Hybrid Comprehensive GSE  
**Notes:** Balances academic and engineering rigor with actionable testable acceptance scenarios.

### Question 2: Requirements Verification & Traceability
| Option | Description | Selected |
|--------|-------------|:--------:|
| Multi-tiered Verification Matrix | Every requirement tagged with ID (SPEC/DATA/MODEL/BOARD/OFFLINE/TIER2), MoSCoW priority, verification method (Test/Inspection/Analysis/Demo), and measurable threshold (e.g., <50ms latency, <=10MB asset size). | ✓ |
| BDD Scenario Catalog | Detailed Given/When/Then operational test cases for every functional capability including offline edge cases and network disconnects. | |
| Simplified Requirements Breakdown | Clean separation into Functional, Non-Functional, and Constraints with acceptance criteria summaries. | |
| You decide | Antigravity picks the most thorough, review-ready layout. | |

**User's choice:** Multi-tiered Verification Matrix  
**Notes:** Establishes rigorous verification criteria for every subsystem.

### Question 3: Data Dictionary & Domain Model Formulation
| Option | Description | Selected |
|--------|-------------|:--------:|
| Combined Mathematical & Schema Definitions | Formal coordinate frames ([0, 5.18m] x [0, 13.4m]), homography projection math, full 18-stroke taxonomy, 9-zone court grid, and TypeScript/Pydantic state schemas. | ✓ |
| Pure Domain Lexicon | Textual and tabular badminton terminology definitions, shot categorizations, and tactical coaching rules. | |
| Schema-First API & Tensor Contracts | Focused strictly on input/output tensor shapes (1xN vectors) and JSON payload structures for PWA and FastAPI. | |
| You decide | Antigravity provides the most comprehensive data specification. | |

**User's choice:** Combined Mathematical & Schema Definitions  
**Notes:** Mathematical projection formulas paired with TypeScript and Pydantic schemas.

### Question 4: UN SDG 4 & 10 Pedagogical Constraints
| Option | Description | Selected |
|--------|-------------|:--------:|
| Dedicated SDG & Grassroots Accessibility Section | Formalized non-functional mandates: zero-cost offline access, budget phone hardware ceilings (<=4GB RAM, entry SoC), multilingual terminology (ID, MS, TH, EN), and pedagogical metrics for SDG 4/10. | ✓ |
| Folded into General Non-Functional Requirements | Grouped under usability, portability, and environmental constraints without standalone impact analysis. | |
| High-Level Scope Reference | Covered briefly in the SRS introduction and scope overview, keeping technical requirements strictly software-focused. | |
| You decide | Antigravity formalizes accessibility and SDG alignment optimally. | |

**User's choice:** Dedicated SDG & Grassroots Accessibility Section  
**Notes:** Crucial for project mission and democratizing elite sports coaching.

### Question 5: SRS Document Organization
| Option | Description | Selected |
|--------|-------------|:--------:|
| Monolithic Master SRS (.planning/specs/SRS.md) with linked domain appendices | A unified, comprehensive master document with all standard IEEE sections, embedding data schemas and linking to architecture/diagrams. | ✓ |
| Modular Multi-File Specification Suite | Splitting into .planning/specs/SRS-Functional.md, SRS-NonFunctional.md, SRS-DataDictionary.md, and SRS-Verification.md. | |
| Strictly Self-Contained Single Markdown Document | Everything embedded inline into .planning/specs/SRS.md with zero external dependencies. | |
| You decide | Antigravity selects the most maintainable layout. | |

**User's choice:** Monolithic Master SRS with linked domain appendices  
**Notes:** Provides a cohesive single-document authority.

### Question 6: Synchronization with Project Planning Docs
| Option | Description | Selected |
|--------|-------------|:--------:|
| Bi-directional Traceability Matrix | Maintain exact 1-to-1 mapping between REQUIREMENTS.md tags (SPEC-*, DATA-*, MODEL-*, BOARD-*, OFFLINE-*, TIER2-*, EVAL-*) and formal SRS FR/NFR numbers, ROADMAP phases, and test criteria. | ✓ |
| Authority Hierarchy | SRS acts as the comprehensive normative specification, while REQUIREMENTS.md acts as the high-level checklist and ROADMAP.md as the operational plan. | |
| Automated Parity Script | Add a Python verification check in Phase 8 that asserts every SRS requirement has a corresponding entry in REQUIREMENTS.md and an automated test case. | |
| You decide | Antigravity establishes the best alignment mechanism. | |

**User's choice:** Bi-directional Traceability Matrix  
**Notes:** User emphasized keeping REQUIREMENTS, STATE, ARCHITECTURE, ROADMAP, and CONTEXT completely aligned.

### Question 7: Non-Functional Requirements & Performance
| Option | Description | Selected |
|--------|-------------|:--------:|
| Quantified Hard SLA Thresholds | Strict numerical ceilings: Wasm inference <=50ms, ONNX model size <=10MB, PWA initial bundle <=200KB, mobile memory footprint <=150MB, 0 network requests in offline mode, and 60fps court touch response. | ✓ (1+3) |
| Tiered Device Profiles | Defining separate performance targets for Entry-Level (Android <=3GB RAM), Mid-Range, and High-End devices. | |
| Qualitative Pedagogical Criteria | Prioritizing perceived responsiveness, seamless touch gestures, and zero UI stutter over rigid synthetic microbenchmarks. | ✓ (1+3) |
| You decide | Antigravity locks in the most robust SLA targets. | |

**User's choice:** Both Quantified Hard SLA Thresholds and Qualitative Pedagogical Criteria (1+3)  
**Notes:** User specifically requested combining hard numerical thresholds with qualitative usability criteria.

### Question 8: Privacy & Backend Security
| Option | Description | Selected |
|--------|-------------|:--------:|
| Dual Privacy-by-Design & Backend Security Specification | Zero-PII offline policy (no forced accounts, ephemeral local-first data, opt-in telemetry) combined with robust FastAPI backend security (CSP, strict CORS, rate limiting, and safe payload validation). | ✓ |
| Pure Zero-PII Client Privacy Mandate | Focusing strictly on offline anonymity and local storage data rights for school students and coaches. | |
| Standard Web & API Security Profile | Standard HTTPS/TLS, PWA service worker security policies, and token-based protection for optional backend sync. | |
| You decide | Antigravity writes the complete security and privacy specification. | |

**User's choice:** Dual Privacy-by-Design & Backend Security Specification  
**Notes:** Guarantees student privacy offline while hardening backend endpoints.

---

## Diagram Modeling Hierarchy & Tooling

### Question 9: Diagram Format & Storage
| Option | Description | Selected |
|--------|-------------|:--------:|
| Hybrid Mermaid Markdown + Dedicated Diagram Directory | Mermaid fenced code blocks embedded directly in markdown (.planning/specs/DIAGRAMS.md / SRS.md) plus standalone visual diagram files in .planning/specs/diagrams/ for report/presentation inclusion. | ✓ |
| Pure Mermaid.js in Markdown | Exclusively native GitHub/Antigravity-renderable Mermaid code blocks inside markdown files for maximum git-diff readability and version control. | |
| C4 Architectural Hierarchy in Mermaid | Rigorous 4-level C4 Model (Context, Container, Component, Code) expressed entirely through standardized Mermaid diagrams. | |
| You decide | Antigravity establishes the optimal diagram architecture. | |

**User's choice:** Hybrid Mermaid Markdown + Dedicated Diagram Directory  
**Notes:** User stated: "UML Style Diagrams are best. And I choose 1".

### Question 10: UML Diagram Types Modeled
| Option | Description | Selected |
|--------|-------------|:--------:|
| Comprehensive UML Standard Suite | Use Case Diagram, Component Diagram, Sequence Diagrams (Tactical Query, Offline Cache, Backend Sync), State Machine Diagram (Court & Rally lifecycle), and Activity/Data Flow Diagrams (DFD Level 0/1). | ✓ |
| Core 3 UML Models | Use Case Diagram, System Architecture/Component Diagram, and primary Sequence Diagram only. | |
| Detailed Structural & Behavioral Mix | Use Case Diagram, Class Diagram (TypeScript/Pydantic data models), Package Diagram, and Detailed Sequence Diagrams. | |
| You decide | Antigravity produces the full engineering diagram suite. | |

**User's choice:** Comprehensive UML Standard Suite  
**Notes:** Full coverage of structural, behavioral, and data flow perspectives.

### Question 11: Data Flow Diagram Structure
| Option | Description | Selected |
|--------|-------------|:--------:|
| Multi-Level DFD Hierarchy | Level 0 Context Diagram (System boundary with Players, Coaches, CoachAI datasets, and Browser Runtime) + Level 1 DFD (Decomposed into Data Extraction/Homography, ML Training/Quantization, Client Wasm Inference, and Backend Sync). | ✓ |
| Single Unified Pipeline & Runtime DFD | All data transformations from raw ShuttleSet CSVs to on-court tactical arrows mapped in one continuous detailed flowchart. | |
| Client-Centric Runtime DFD Only | Focusing strictly on data flow between user touch events, state manager, Wasm tensor memory, and SVG overlay rendering. | |
| You decide | Antigravity organizes the DFD hierarchy. | |

**User's choice:** Multi-Level DFD Hierarchy  
**Notes:** Separates high-level boundary context from detailed process decomposition.

### Question 12: Diagram Visual Styling & Color Coding
| Option | Description | Selected |
|--------|-------------|:--------:|
| High-Contrast Badminton Domain Styling | Clean, professional color coding, high contrast, explicit subgraph boundaries. | |
| Classic Monochrome UML 2.0 | Strict black-and-white standard UML notation with formal class/interface stereotypes and box styling. | ✓ |
| Minimal Dark-Mode GitHub Palette | Neutral zinc/slate borders with subdued accent highlights matching modern developer documentation themes. | |
| You decide | Antigravity applies optimal visual aesthetics. | |

**User's choice:** Classic Monochrome UML 2.0  
**Notes:** Academic and engineering standard black-and-white styling.

### Question 13: Standalone SVG Export Pipeline
| Option | Description | Selected |
|--------|-------------|:--------:|
| Automated Mermaid CLI (mmdc) & SVG Export Pipeline | A deterministic script/command using @mermaid-js/mermaid-cli to compile all Mermaid blocks into clean, standalone monochrome SVG files in .planning/specs/diagrams/. | ✓ |
| Direct Handcrafted SVG Artifacts | Author both the Mermaid text blocks and pure, standalone vector .svg files side-by-side during plan execution. | |
| Antigravity Inline SVG Generation | Generate self-contained vector SVGs that render independently without requiring external Node mmdc packages. | |
| You decide | Antigravity picks the most reliable generation workflow. | |

**User's choice:** Automated Mermaid CLI (mmdc) & SVG Export Pipeline  
**Notes:** Ensures automated synchronization between markdown source and standalone images.

### Question 14: Sequence Diagram Scenarios
| Option | Description | Selected |
|--------|-------------|:--------:|
| 4 End-to-End Operational Scenarios | (1) On-Court Tactile Query to Wasm Output, (2) Service Worker Asset & Model Pre-caching, (3) Airplane Mode / Offline Cold Boot, (4) Optional Cloud Telemetry & Model Version Check. | ✓ |
| Tactile Query + Video Staging (2 Scenarios) | Deep dive into the primary offline inference loop and the v2 video upload session lifecycle. | |
| Comprehensive 6-Scenario Lifecycle Suite | Adding Error/Fallback recovery and Style-Switching sequence flows to the 4 core operational scenarios. | |
| You decide | Antigravity models the optimal scenario set. | |

**User's choice:** 4 End-to-End Operational Scenarios  
**Notes:** Covers runtime tactile query, initial caching, offline cold boot, and optional cloud sync.

### Question 15: Component Diagram Interfaces
| Option | Description | Selected |
|--------|-------------|:--------:|
| Formal UML Interface & Port Modeling | Provided (lollipop) and required (socket) interfaces with formal names (ITacticalPredictor, IRallyStateStore, ICourtRenderer, IModelRegistry, ITelemetrySync, IVideoStaging). | ✓ |
| Data Flow Block Connections | Clean block dependencies showing directional data streams (e.g., Raw CSVs -> Tensors -> Wasm Engine -> SVG Canvas). | |
| API & Worker Protocol Schemas | Detailed message types for Web Worker postMessage() and FastAPI HTTP REST endpoints. | |
| You decide | Antigravity implements formal UML interface contracts. | |

**User's choice:** Formal UML Interface & Port Modeling  
**Notes:** Formalizes component boundaries and testable interface contracts.

### Question 16: State Machine Modeling
| Option | Description | Selected |
|--------|-------------|:--------:|
| Dual State Machine Modeling | Explicitly mapping both (1) Court Interaction Lifecycle (Idle -> PositionSet -> StrokeSelected -> Inferring -> RecommendationActive -> Chaining) and (2) PWA Cache/Connectivity Lifecycle (Installing -> Precached -> OfflineReady -> ActiveOffline -> OnlineSyncing). | ✓ |
| Single Interactive UI State Machine | Focusing exclusively on user touch events, court coordinate validation, and tactical visual transitions. | |
| End-to-End System Statechart | Combining UI state, Service Worker state, and ML model runtime memory lifecycle into one comprehensive state diagram. | |
| You decide | Antigravity specifies the optimal state machine models. | |

**User's choice:** Dual State Machine Modeling  
**Notes:** Decouples user-facing court interaction states from network/cache connectivity states.

---

## Actor Personas & Use Case Granularity

### Question 17: Defined Actors
| Option | Description | Selected |
|--------|-------------|:--------:|
| 4-Actor Ecosystem | (1) Grassroots Youth Player (self-practice, visual feedback), (2) Rural PE Coach (tactical demonstration, group drill setup, style selection), (3) Client PWA Runtime (offline caching, Wasm inference), and (4) Backend Service (model registry, optional telemetry, v2 video staging). | ✓ |
| 2 Human Actors Only | Grassroots Player and School Coach, modeling the system solely as an external boundary without internal runtime actors. | |
| 3 Actors with Administrator | Student Player, School Coach, and System Administrator / AI Engineer (handling model updates and data pipeline). | |
| You decide | Antigravity models the full actor ecosystem. | |

**User's choice:** 4-Actor Ecosystem  
**Notes:** Differentiates player vs coach workflows and recognizes runtime system actors.

### Question 18: Use Case Dependencies
| Option | Description | Selected |
|--------|-------------|:--------:|
| Formal UML <<include>> and <<extend>> Hierarchy | Base use case 'Query Tactical Recommendation' <<includes>> 'Validate Court Coordinates', 'Execute Local Wasm Inference', 'Render Trajectory Overlay'; and <<extends>> to 'Simulate Mini-Rally' and 'Stage Video Clip (v2)'. | ✓ |
| Flat Independent Use Cases | Each system capability modeled as a standalone use case circle for simpler reading. | |
| Functional Cluster Subsystems | Grouping use cases into 4 visual boundary boxes: Court Input Management, Tactical AI Inference, Offline System Operations, and Cloud Sync. | |
| You decide | Antigravity constructs formal UML relationships. | |

**User's choice:** Formal UML <<include>> and <<extend>> Hierarchy  
**Notes:** Clear architectural relationship between core and optional flows.

### Question 19: Use Case Specification Detail
| Option | Description | Selected |
|--------|-------------|:--------:|
| Fully-Dressed Formal Use Case Specifications (Cockburn format) | Detailed tables for primary use cases documenting Primary Actor, Preconditions, Trigger, Main Success Scenario steps, Exception/Alternative flows, and Postconditions. | ✓ |
| Two-Column Conversational Flow | User Action vs System Response tables detailing step-by-step UI and engine behaviors. | |
| Brief One-Paragraph Summaries | Compact description of actor intent, system behavior, and expected outcome per use case. | |
| You decide | Antigravity provides fully detailed engineering use case specifications. | |

**User's choice:** Fully-Dressed Formal Use Case Specifications (Cockburn format)  
**Notes:** Rigorous, engineering-grade use case documentation.

### Question 20: Rural Southeast Asian Operational Realities
| Option | Description | Selected |
|--------|-------------|:--------:|
| Explicit Grassroots Persona Profiles & Edge Flows | Documenting specific regional personas ('Student Budi/Ahmad' on budget 3GB RAM phone with ID/MS localization; 'Coach Somchai/Pak Wayan' conducting outdoor group drills) with explicit flows for shared device resets and instant locale switching. | ✓ |
| Generic Archetype Personas | Modeling standard Player and Coach archetypes focusing on tactical badminton experience levels rather than geographical hardware constraints. | |
| Background Context Framing | Describing the SEA grassroots environment in the preamble, keeping use case descriptions purely functional. | |
| You decide | Antigravity grounds the personas in realistic SEA rural school context. | |

**User's choice:** Explicit Grassroots Persona Profiles & Edge Flows  
**Notes:** Grounded in real-world conditions of rural Indonesian, Malaysian, and Thai schools.

---

## Dual-Tier & Offline State Specification

### Question 21: In-Browser Wasm Threading
| Option | Description | Selected |
|--------|-------------|:--------:|
| Dedicated Web Worker with Typed postMessage | Run onnxruntime-web inside a dedicated Web Worker to isolate tensor execution completely off the UI thread, ensuring a buttery 60fps court touch interaction even on budget mobile chipsets. | ✓ |
| Main-Thread WebAssembly Inference | Direct onnxruntime-web session in the React application thread. | |
| Web Worker with WebGL/WebGPU Acceleration with CPU Wasm Fallback | Attempt WebGL/WebGPU shader execution in worker with automatic fallback to pure CPU Wasm. | |
| You decide | Antigravity specifies the optimal in-browser threading model. | |

**User's choice:** Dedicated Web Worker with Typed postMessage  
**Notes:** Guarantees 60fps UI performance on entry-level Android devices.

### Question 22: Offline Cache Architecture
| Option | Description | Selected |
|--------|-------------|:--------:|
| Tiered Cache Architecture | Workbox CacheStorage for static PWA shell (HTML/JS/CSS/SVG) + IndexedDB/Cache API for versioned ONNX weight binary blobs with SHA-256 integrity verification. | ✓ |
| Uniform Workbox CacheStorage | Pre-cache both application bundle and ONNX weights in the standard Service Worker precache manifest. | |
| Origin Private File System (OPFS) + CacheStorage | Use modern OPFS for high-speed local binary streaming of model weights with standard Service Worker for app shell. | |
| You decide | Antigravity locks in the most robust offline storage architecture. | |

**User's choice:** Tiered Cache Architecture  
**Notes:** Isolates static code updates from model weight caching with SHA-256 integrity verification.

### Question 23: Online Sync & Telemetry Protocol
| Option | Description | Selected |
|--------|-------------|:--------:|
| Non-Blocking Background Sync & Ephemeral Queue | App runs 100% offline-first. When online, silent non-blocking checks query GET /api/v1/model/latest. Anonymous telemetry batches in IndexedDB with max 50 items and flushes via navigator.sendBeacon with zero UI interruption. | ✓ |
| Manual Coach Sync in Settings | Add explicit 'Check for Updates' and 'Sync Usage Telemetry' buttons in the PWA settings menu. | |
| Optimistic Online Sync with Silent Drop | Immediate network requests whenever online, instantly falling back to local-only. | |
| You decide | Antigravity establishes the optimal dual-tier synchronization protocol. | |

**User's choice:** Non-Blocking Background Sync & Ephemeral Queue  
**Notes:** Zero interruption to the player or coach on court; graceful degradation when offline.

### Question 24: v2 Video Upload Staging
| Option | Description | Selected |
|--------|-------------|:--------:|
| Formal OpenAPI/Pydantic Contract & UI Stub | Fully documented REST contracts (upload-session, job status polling, stroke sequence schema) and a staged React UI modal component marked 'v2 Cloud Preview' validating video length (<=30s) and format. | ✓ |
| Simple Multipart Upload Contract | A single POST /api/v1/video/upload endpoint accepting video files and returning a stub 202 Accepted response. | |
| Documentation-Only Roadmap Specification | Specifying the video API schema strictly in the SRS and Architecture document, without frontend stubs in v1. | |
| You decide | Antigravity establishes the cleanest architectural staging contract. | |

**User's choice:** Formal OpenAPI/Pydantic Contract & UI Stub  
**Notes:** Clean separation of concerns; provides an architectural hook for v2 TrackNet CV without bloating v1.

---

## The Agent's Discretion

- Standard section ordering within `.planning/specs/SRS.md` conforming to IEEE 830 / ISO 29148.
- Layout parameter tuning in Mermaid source to achieve optimal monochrome rendering.
- Exact packaging and configuration of `@mermaid-js/mermaid-cli` in package scripts.

## Deferred Ideas

- Client-side TrackNet 3D shuttle tracking and YOLOv8 pose estimation (deferred to v2 server-side).
- Doubles match tactical modeling (deferred to future milestone).
- Regional voice audio cues (deferred to v2).
