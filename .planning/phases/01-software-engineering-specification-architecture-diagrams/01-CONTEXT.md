# Phase 1: Software Engineering Specification & Architecture Diagrams - Context

**Gathered:** 2026-11-12  
**Status:** Ready for planning  

<domain>
## Phase Boundary

Establish complete software engineering rigor before code implementation by producing:
1. Formal Software Requirements Specification (SRS) detailing Functional and Non-Functional Requirements in `.planning/specs/SRS.md`.
2. Mermaid Use Case Diagram and fully-dressed Cockburn use cases explicitly defining Student Player, Rural PE Coach, Client PWA Runtime, and Backend Service boundaries.
3. System Architecture and Component Diagrams with formal UML ball-and-socket interfaces defining the Data Pipeline, ML Model Engine, Client PWA, and FastAPI backend contracts.
4. Sequence Diagrams (4 operational scenarios) and Multi-Level Data Flow Diagrams (DFD Level 0 Context and Level 1 Decomposition) tracing tactical queries from UI tap to offline Wasm computation.
5. Automated diagram export pipeline producing standalone monochrome SVG assets in `.planning/specs/diagrams/`.

</domain>

<decisions>
## Implementation Decisions

### SRS Format & Standard
- **D-01 (Framework):** Hybrid Comprehensive GSE format — Merges formal IEEE 830 / ISO/IEC/IEEE 29148 structural rigor (System Scope, Functional/Non-Functional matrices, Data Dictionary, UN SDG 4/10 impact) with modern BDD Given/When/Then acceptance criteria.
- **D-02 (Traceability & Verification):** Multi-tiered Verification Matrix — Every requirement tagged with ID (SPEC-*, DATA-*, MODEL-*, BOARD-*, OFFLINE-*, TIER2-*, EVAL-*), MoSCoW priority, verification method (Test/Inspection/Analysis/Demo), and measurable threshold (e.g., <=50ms latency, <=10MB asset size), maintaining exact 1-to-1 mapping with `REQUIREMENTS.md` and `ROADMAP.md`.
- **D-03 (Data Dictionary & Math):** Combined Mathematical & Schema Definitions — Formal coordinate frames ([0, 5.18m] x [0, 13.4m]), homography projection math ($p_{real} = \frac{1}{w} H p_{pixel}$), full 18-stroke BWF taxonomy, 9-zone court grid, and TypeScript/Pydantic state schemas.
- **D-04 (UN SDG & Accessibility):** Dedicated SDG & Grassroots Accessibility Section — Formalized non-functional mandates: zero-cost offline access, budget phone hardware ceilings (<=4GB RAM, entry SoC), multilingual terminology (ID, MS, TH, EN), and pedagogical metrics for SDG 4 (Quality Education) and SDG 10 (Reduced Inequalities).
- **D-05 (Document Organization):** Monolithic Master SRS (`.planning/specs/SRS.md`) with linked domain appendices — A unified, comprehensive master document with all standard IEEE sections, embedding data schemas and linking to architecture/diagrams.
- **D-06 (Non-Functional SLAs & Pedagogical Quality):** Strict numerical ceilings (Wasm inference <=50ms, ONNX model size <=10MB, PWA initial bundle <=200KB, mobile memory footprint <=150MB, 0 network requests in offline mode, 60fps touch response) combined with qualitative pedagogical usability (perceived responsiveness, seamless touch gestures, youth-friendly coaching clarity).
- **D-07 (Privacy & Security):** Dual Privacy-by-Design & Backend Security Specification — Zero-PII offline policy (no forced accounts, ephemeral local-first data, opt-in telemetry) combined with robust FastAPI backend security (CSP, strict CORS, rate limiting, and safe payload validation).

### Diagram Modeling Hierarchy & Tooling
- **D-08 (Storage & Format):** Hybrid Mermaid Markdown + Dedicated Diagram Directory — Mermaid fenced code blocks embedded directly in markdown (`.planning/specs/DIAGRAMS.md` / `SRS.md`) plus standalone visual diagram files in `.planning/specs/diagrams/` for report and presentation inclusion.
- **D-09 (Diagram Suite):** Comprehensive UML Standard Suite — Use Case Diagram, Component Diagram, Sequence Diagrams (Tactical Query, Offline Cache, Cold Boot, Backend Sync), State Machine Diagram (Court & Rally lifecycle), and Activity/Data Flow Diagrams (DFD Level 0/1).
- **D-10 (Visual Style):** Classic Monochrome UML 2.0 — Strict black-and-white standard UML notation with formal class/interface stereotypes (`<<subsystem>>`, `<<service>>`, `<<interface>>`, `<<actor>>`) and box styling.
- **D-11 (Export Pipeline):** Automated Mermaid CLI (`mmdc`) Script — A deterministic Node/CLI command using `@mermaid-js/mermaid-cli` to compile all Mermaid blocks into clean, standalone monochrome SVG files in `.planning/specs/diagrams/`.
- **D-12 (Component Interfaces):** Formal UML Interface & Port Modeling — Provided (lollipop) and required (socket) interfaces with formal names (`ITacticalPredictor`, `IRallyStateStore`, `ICourtRenderer`, `IModelRegistry`, `ITelemetrySync`, `IVideoStaging`).
- **D-13 (Sequence Scenarios):** 4 End-to-End Operational Scenarios — (1) On-Court Tactile Query to Wasm Output, (2) Service Worker Asset & Model Pre-caching, (3) Airplane Mode / Offline Cold Boot, (4) Optional Cloud Telemetry & Model Version Check.
- **D-14 (State Machine Modeling):** Dual State Machine — Explicitly mapping both (1) Court Interaction Lifecycle (Idle -> PositionSet -> StrokeSelected -> Inferring -> RecommendationActive -> Chaining) and (2) PWA Cache/Connectivity Lifecycle (Installing -> Precached -> OfflineReady -> ActiveOffline -> OnlineSyncing).
- **D-15 (DFD Hierarchy):** Multi-Level DFD — Level 0 Context Diagram (System boundary with Players, Coaches, CoachAI datasets, and Browser Runtime) + Level 1 DFD (Decomposed into Data Extraction/Homography, ML Training/Quantization, Client Wasm Inference, and Backend Sync).

### Actor Personas & Use Case Granularity
- **D-16 (Actor Ecosystem):** 4-Actor Ecosystem — (1) Grassroots Youth Player (self-practice, visual feedback), (2) Rural PE Coach (tactical demonstration, group drill setup, style selection), (3) Client PWA Runtime (offline caching, Wasm inference), and (4) Backend Service (model registry, optional telemetry, v2 video staging).
- **D-17 (Use Case Dependencies):** Formal UML `<<include>>` and `<<extend>>` Hierarchy — Base use case 'Query Tactical Recommendation' `<<includes>>` 'Validate Court Coordinates', 'Execute Local Wasm Inference', 'Render Trajectory Overlay'; and `<<extends>>` to 'Simulate Mini-Rally' and 'Stage Video Clip (v2)'.
- **D-18 (Specification Depth):** Fully-Dressed Formal Use Case Specifications (Cockburn format) — Detailed tables for primary use cases documenting Primary Actor, Preconditions, Trigger, Main Success Scenario steps, Exception/Alternative flows (e.g., tap outside lines, zero cache, model timeout), and Postconditions.
- **D-19 (Grassroots Realities):** Explicit Regional Persona Profiles & Edge Flows — Documenting specific regional personas ("Student Budi/Ahmad" on budget 3GB RAM phone with ID/MS localization; "Coach Somchai/Pak Wayan" conducting outdoor group drills) with explicit flows for shared device resets and instant locale switching.

### Dual-Tier & Offline State Specification
- **D-20 (Wasm Threading):** Dedicated Web Worker with Typed `postMessage()` — Run `onnxruntime-web` inside a dedicated Web Worker to isolate tensor execution completely off the UI thread, ensuring a buttery 60fps court touch interaction even on budget mobile chipsets.
- **D-21 (Offline Caching Architecture):** Tiered Cache Architecture — Workbox CacheStorage for static PWA shell (HTML/JS/CSS/SVG) + IndexedDB for versioned ONNX weight binary blobs with SHA-256 integrity verification.
- **D-22 (Online Sync & Telemetry):** Non-Blocking Background Sync & Ephemeral Queue — App runs 100% offline-first. When online, silent non-blocking checks query `GET /api/v1/model/latest`. Anonymous telemetry batches in IndexedDB with max 50 items and flushes via `navigator.sendBeacon` with zero UI interruption.
- **D-23 (v2 Video Staging Contract):** Formal OpenAPI/Pydantic Contract & UI Stub — Fully documented REST contracts (upload-session, job status polling, stroke sequence schema) and a staged React UI modal component marked 'v2 Cloud Preview' validating video length (<=30s) and format.

### The Agent's Discretion
- Exact naming and layout of section numbers within `.planning/specs/SRS.md` following standard IEEE 830 conventions.
- Specific Mermaid layout engine settings (`direction TB`, `subgraph` styling) adhering to Classic Monochrome UML 2.0 aesthetics.
- Packaging setup for `@mermaid-js/mermaid-cli` in package.json/script runner for automated SVG exports.

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Project Specifications & Requirements
- `.planning/PROJECT.md` — Project definition, core value, global constraints, and architectural principles
- `.planning/REQUIREMENTS.md` — Complete v1 and v2 requirements matrix with traceability IDs (SPEC-*, DATA-*, MODEL-*, BOARD-*, OFFLINE-*, TIER2-*, EVAL-*)
- `.planning/ROADMAP.md` — 8-phase execution roadmap, phase dependencies, and success criteria
- `.planning/STATE.md` — Current project state, velocity, and accumulated decisions

### Domain & Architectural Research
- `.planning/research/ARCHITECTURE.md` — System architecture diagrams, component responsibilities, and inference sequence flows
- `.planning/research/STACK.md` — Recommended technology stack (Python 3.12, LightGBM/PyTorch, ONNX Runtime Web, Vite/React/TS, Tailwind CSS, FastAPI)
- `.planning/research/FEATURES.md` — Must-have vs differentiator feature breakdown and anti-features
- `.planning/research/PITFALLS.md` — Technical risks, mobile Wasm memory limits, and homography projection edge cases
- `.planning/research/SUMMARY.md` — Executive research synthesis

### External Datasets & Domain Standards
- `external/CoachAI-Projects/` — CoachAI ShuttleSet and ShuttleSet22 datasets containing 70,000+ stroke sequences and homography matrices
- BWF Official Singles Court Dimensions — Standard 13.4m x 5.18m badminton singles court specifications

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- `external/CoachAI-Projects`: Contains ground truth datasets and homography projection reference data for Indonesian, Malaysian, and Thai players.

### Established Patterns
- Local-first offline execution: In-browser WebAssembly inference via ONNX Runtime Web.
- Classic Monochrome UML 2.0: Clean black-and-white formal modeling for academic and professional clarity.
- Automated diagram generation: Mermaid text source with headless SVG compilation via `mmdc`.

### Integration Points
- `.planning/specs/SRS.md`: The central normative specification document.
- `.planning/specs/DIAGRAMS.md`: Comprehensive UML diagram catalog in Mermaid format.
- `.planning/specs/diagrams/*.svg`: Exported monochrome vector diagrams.

</code_context>

<specifics>
## Specific Ideas

- User emphasized: "UML Style Diagrams are best" and chose Classic Monochrome UML 2.0 notation (`<<subsystem>>`, `<<service>>`, `<<interface>>`).
- Cross-document alignment: Full synchronization between SRS, REQUIREMENTS, ROADMAP, STATE, ARCHITECTURE, and CONTEXT documents.
- Target personas include rural Southeast Asian realities: youth student (Budi/Ahmad) on budget 3GB RAM smartphone training without cellular data, and rural coach (Somchai/Pak Wayan) demonstrating tactical sequences during school PE sessions.

</specifics>

<deferred>
## Deferred Ideas

- In-browser real-time TrackNet/YOLO video computer vision: Excluded from v1 due to budget smartphone CPU/thermal constraints; staged as an architectural API contract and UI placeholder for v2 cloud processing.
- Doubles match tactical advice: Excluded from v1 due to singles-only annotation in ShuttleSet; deferred to future roadmap milestone.
- Voice-assisted audio coaching cues in regional languages: Deferred to v2.

</deferred>

---

*Phase: 1-Software Engineering Specification & Architecture Diagrams*  
*Context gathered: 2026-11-12*
