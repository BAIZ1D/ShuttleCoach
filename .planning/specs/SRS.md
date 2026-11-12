# ShuttleCoach SEA: Master Software Requirements Specification (SRS)

**Standard:** IEEE Std 830-1998 & ISO/IEC/IEEE 29148:2018 Conformance  
**Project:** ShuttleCoach SEA (AI Badminton Tactical Coaching Progressive Web App)  
**Version:** 1.0.0-RELEASE  
**Date:** 2026-11-12  
**Status:** Approved Architectural Baseline  

---

## 1.0 INTRODUCTION

### 1.1 Purpose and Intended Audience
This document constitutes the formal, normative Software Requirements Specification (SRS) for **ShuttleCoach SEA** (AI Badminton Tactical Coaching Progressive Web App). ShuttleCoach SEA is an offline-first, mobile-accessible artificial intelligence tactical coaching platform engineered to democratize elite sports science and high-performance badminton tactical guidance for grassroots youth players, school physical education coaches, and regional sports academies across rural Southeast Asia (specifically Indonesia, Malaysia, and Thailand).

This specification is addressed to:
1. **Software & Machine Learning Engineers**: Establishing normative technical contracts, coordinate system standards, model inference latencies, memory footprint ceilings, and offline service worker architectures.
2. **Grassroots Physical Education Coaches & Sports Educators**: Outlining user interaction paradigms, visual tactical board representations, youth pedagogical guidance cards, and drill reset mechanisms.
3. **Sports Data Scientists & Biomechanics Researchers**: Defining the mathematical foundations of court homography, 18-stroke BWF taxonomies, 9-zone tactical grid discretizations, and temporal discount decay win-probability formulations.
4. **Project Evaluators & UN SDG Auditors**: Codifying quantifiable metrics supporting United Nations Sustainable Development Goals (SDG 4: Quality Physical Education and Literacy; SDG 10: Reduced Regional Inequalities).

### 1.2 Scope of the Software System
ShuttleCoach SEA consists of a dual-tier edge-first architecture:
- **Primary Tier (Client Edge PWA)**: A lightweight, mobile-optimized Progressive Web App built with React, TypeScript, and Tailwind CSS. The client executes trained, INT8-quantized gradient-boosted and sequence neural models directly in the user's mobile browser via WebAssembly (Wasm) and Web Workers using `onnxruntime-web`. The edge PWA provides complete offline functionality (0 network roundtrips required for tactical recommendations), interactive 2D SVG court manipulation, visual trajectory flight arrow rendering, and multilingual youth coaching cues (in Indonesian, Malay, Thai, and English).
- **Secondary Tier (Optional Cloud Synchronization Backend)**: An asynchronous FastAPI microservice providing a model version registry (`GET /api/v1/model/latest`), an ephemeral anonymous telemetry ingestion queue (`POST /api/v1/telemetry/batch`), and a video clip upload staging contract (`POST /api/v1/video/upload-session`) for future computer vision features. The backend is non-blocking and entirely optional; the primary application functions autonomously without it.

### 1.3 Definitions, Acronyms, and Abbreviations
- **ASVS**: Application Security Verification Standard (OWASP).
- **BDD**: Behavior-Driven Development (Given/When/Then scenario specification).
- **BWF**: Badminton World Federation (the international governing body for the sport of badminton).
- **CSP**: Content Security Policy.
- **DFD**: Data Flow Diagram (Level 0 Context and Level 1 Functional Decomposition).
- **Flesch-Kincaid**: Readability metric evaluating natural language comprehension grade level.
- **FR**: Functional Requirement.
- **Homography ($H$)**: Projective geometry transformation matrix mapping coordinates from distorted camera pixel perspective ($\mathcal{F}_{pixel}$) to the metric ground court plane ($\mathcal{F}_{metric}$).
- **IndexedDB**: Client-side object-oriented transactional storage engine used for caching quantized ONNX model weights.
- **MoSCoW**: Prioritization framework (Must have, Should have, Could have, Won't have).
- **NFR**: Non-Functional Requirement.
- **ONNX**: Open Neural Network Exchange format.
- **PII**: Personally Identifiable Information.
- **PWA**: Progressive Web App (Service Worker + Web App Manifest + CacheStorage).
- **RTVM**: Requirements Traceability Verification Matrix.
- **SDG**: United Nations Sustainable Development Goals.
- **SIMD**: Single Instruction, Multiple Data (WebAssembly hardware acceleration instruction set).
- **SLA**: Service Level Agreement (quantitative operational threshold).
- **Wasm**: WebAssembly (low-level binary code format running in modern web browsers).
- **Workbox**: Google library automating Service Worker caching strategies.

### 1.4 References and Canonical Documentation
1. **IEEE Std 830-1998**: *IEEE Recommended Practice for Software Requirements Specifications*, IEEE Computer Society.
2. **ISO/IEC/IEEE 29148:2018**: *Systems and software engineering — Life cycle processes — Requirements engineering*, International Organization for Standardization.
3. **BWF Laws of Badminton**: *Badminton World Federation Handbook II (Section 4.1: Laws of Badminton)*, Kuala Lumpur, Malaysia.
4. **CoachAI ShuttleSet & ShuttleSet22**: *A Large-Scale Stroke-Level Badminton Dataset for Tactical Sequence Analysis and Trajectory Forecasting*, National Yang Ming Chiao Tung University.
5. **OWASP Mobile Application Security Verification Standard (MASVS)** & **ASVS 4.0 Level 1**: Open Web Application Security Project.
6. **United Nations General Assembly Resolution A/RES/70/1**: *Transforming our world: the 2030 Agenda for Sustainable Development (Goals 4 & 10)*.

### 1.5 Document Overview & Conventions
This document follows the standardized IEEE 830 / ISO 29148 chapter progression.
- Section 2.0 describes overall product context, personas, hardware profiles, and constraints.
- Section 3.0 specifies external interfaces, detailed functional requirements (FR-01 through FR-18) with formal BDD scenarios, and quantitative non-functional SLAs.
- Section 4.0 summarizes system architecture and references formal UML diagrams.
- Section 5.0 details the UN SDG 4 and SDG 10 impact framework.
- Section 6.0 provides the multi-tiered Requirements Traceability Verification Matrix (RTVM).
- Appendices A through D provide domain mathematics, stroke taxonomies, interface schemas, and rural pedagogical personas.

---

## 2.0 OVERALL SYSTEM DESCRIPTION

### 2.1 Product Perspective & Context Boundary
ShuttleCoach SEA operates on a strictly decoupled edge-first architectural paradigm. Traditional sports analytics suites mandate expensive cloud GPU clusters, multi-gigabyte native application installations, and high-bandwidth broadband connections. ShuttleCoach SEA inverts this paradigm by packaging competitive intelligence into an ultra-lean (<200KB initial shell, <=10MB quantized model) Progressive Web App that runs entirely within the browser on entry-level Android and iOS devices.

```text
+-----------------------------------------------------------------------------------+
| CLIENT MOBILE RUNTIME BOUNDARY (100% Offline Edge PWA)                            |
|                                                                                   |
|  +-------------------+      +---------------------+      +---------------------+  |
|  | User Interface    | <--> | State Management    | <--> | Web Worker Engine   |  |
|  | - 2D SVG Court    |      | - Coordinate Clamp  |      | - ONNX Runtime Wasm |  |
|  | - Trajectory Card |      | - Rally Chaining    |      | - SIMD Acceleration |  |
|  | - Tactical Cues   |      | - Fast Drill Reset  |      | - Top-3 & Win Prob  |  |
|  +-------------------+      +---------------------+      +---------------------+  |
|           ^                            ^                            ^             |
|           |                            |                            |             |
|  +-----------------------------------------------------------------------------+  |
|  | Storage Tier: CacheStorage (Static Shell) + IndexedDB (Quantized ONNX Blob) |  |
|  +-----------------------------------------------------------------------------+  |
+-----------------------------------------------------------------------------------+
                                         |
                       (Optional Non-Blocking Network)
                                         v
+-----------------------------------------------------------------------------------+
| OPTIONAL CLOUD SYNCHRONIZATION BACKEND (FastAPI Microservice)                     |
|                                                                                   |
|  +------------------------+  +------------------------+  +---------------------+  |
|  | GET /api/v1/model/meta |  | POST /api/v1/telemetry |  | POST /api/v1/video/ |  |
|  | - Model Version Check  |  | - Ephemeral Anonymized |  |   upload-session    |  |
|  | - SHA-256 Verification |  |   Rally Counts (Capped)|  | - v2 Roadmap Hook   |  |
|  +------------------------+  +------------------------+  +---------------------+  |
+-----------------------------------------------------------------------------------+
```

### 2.2 User Classes and Persona Profiles
The system formally defines four interacting actors (two human personas and two software entities):

1. **Grassroots Youth Player (Human Actor)**:
   - Primary user seeking self-directed tactical training and visual positional understanding.
   - Profile: Underage athlete (ages 10-17) residing in semi-urban or rural regions (e.g., Tasikmalaya, West Java, Indonesia; Isan, Thailand; Alor Setar, Kedah, Malaysia).
   - Technical Literacy: Mobile-native but non-technical; requires intuitive touch interfaces, direct visual cues (green/yellow arrows), and regional language coaching tips (Flesch-Kincaid reading level <=6).
2. **Rural Physical Education Coach / Volunteer Instructor (Human Actor)**:
   - Secondary user conducting group tactical drills in rural schools or village community courts with high student-to-coach ratios (1 coach per 30-45 students).
   - Profile: PE teacher or volunteer instructor operating on an unmetered, shared budget tablet or smartphone.
   - Needs: Instant drill reset (<10ms) to cycle through consecutive student pairs, side-by-side regional tactical comparison (e.g., Indonesian deception vs Malaysian power attack), and high-contrast display legible under direct tropical sunlight.
3. **Client PWA Runtime (Automated Software Actor)**:
   - Background execution context encompassing the Service Worker lifecycle, Workbox CacheStorage, IndexedDB storage engine, and Web Worker thread.
   - Responsibilities: Pre-caching static assets, maintaining offline availability, verifying SHA-256 cryptographic model hashes, enforcing memory budgets (<=150MB heap), and dispatching Wasm tensor inferences.
4. **Backend Service (Cloud Software Actor)**:
   - Headless FastAPI service maintaining the official model registry, serving version metadata, receiving anonymous aggregated telemetry, and providing video staging endpoints for roadmap features.

### 2.3 Operating Environment & Hardware Profile Ceilings
ShuttleCoach SEA is explicitly engineered to run reliably on resource-constrained hardware prevalent across Southeast Asia.

- **Target Operating Systems**: Android 10+ (API Level 29+), iOS 15.4+.
- **Target Mobile Browsers**: Google Chrome Mobile (v100+), Safari Mobile (iOS 15.4+), Samsung Internet (v16+).
- **Target Hardware Benchmark Profile**:
  - Processor: Entry-level 64-bit ARM Cortex-A53 quad-core or octa-core (e.g., MediaTek Helio G25/G35, Qualcomm Snapdragon 439).
  - Memory: $\le 3\text{GB}$ or $\le 4\text{GB}$ total system RAM (e.g., Xiaomi Redmi 9A, Vivo Y15s, Samsung Galaxy A03).
  - Network: 2G/3G intermittent connectivity or complete Airplane Mode (zero connectivity on remote badminton courts).
  - Display: 720p HD+ touch displays (360px to 428px viewport width) with outdoor ambient sunlight brightness (>400 nits).

### 2.4 Design, Implementation, and Resource Constraints
1. **Zero Mandatory Network Connectivity**: All tactical shot predictions, landing coordinates, win-probability calculations, and coaching feedback must execute 100% locally on the device without pinging external APIs.
2. **Strict Quantized Model Size ($\le 10\text{ MB}$)**: To prevent prohibitive data costs on prepaid cellular plans during initial download, the complete ONNX model suite must not exceed 10 megabytes.
3. **Initial PWA Shell Bundle ($\le 200\text{ KB}$)**: Compressed initial HTML/JS/CSS assets must stay under 200 kilobytes to guarantee immediate first-contentful-paint even on 2G connections.
4. **Apple Silicon M1 Development Environment**: Model training, quantization, and local build pipelines must execute seamlessly on macOS M1 (Apple Silicon arm64, 8GB unified memory) leveraging Metal Performance Shaders (MPS) without kernel memory panics.
5. **No Mandatory User Accounts or Authentication**: To protect youth player privacy and minimize onboarding friction, the core application requires zero registration, zero phone numbers, and zero social logins.

### 2.5 Assumptions, Dependencies, and Upstream Invariants
- **Coordinate Standard**: All internal calculations assume the standard BWF singles court metric dimensions of $13.40\text{ m} \times 5.18\text{ m}$.
- **Dataset Fidelity**: Supervised models are trained upon the annotated CoachAI ShuttleSet and ShuttleSet22 stroke sequence corpora. Flawed rallies (e.g., rallies with missing player coordinates or unknown ball types) are removed upstream during Phase 2 preprocessing.
- **Browser Capabilities**: Browser must support WebAssembly with SIMD extensions, Web Workers, IndexedDB, and Service Workers. Fallback heuristics (deterministic tabular rules) are provided if Wasm fails initialization.

---

## 3.0 SPECIFIC SYSTEM REQUIREMENTS

### 3.1 External Interface Requirements

#### 3.1.1 User Interfaces
- **Responsive 2D SVG Tactical Court Canvas**: An interactive top-down representation of a regulation BWF singles court rendered via scalable vector graphics (`viewBox="0 0 518 1340"`). Adapts responsively to mobile screen widths (360px to 428px) while maintaining a strict 1:1 metric aspect ratio.
- **Touch Marker Positioning**: Draggable and tap-to-set touch pucks representing "My Position" (blue/green high-contrast indicator) and "Opponent Position" (red/orange high-contrast indicator) with minimum touch target dimensions of $48\times 48\text{ px}$.
- **Incoming Stroke Selector**: A touch-friendly segmented control or modal sheet allowing selection across the 18 standardized BWF stroke types.
- **Tactical Flight Trajectory Overlay**: Animated or static vector arrows projecting the optimal shot trajectory from the player's position to the recommended court landing zone.
- **Youth Tactical Coaching Cards**: High-contrast cards delivering concise, actionable tactical cues (e.g., "Attack Deep Left Corner", "Split-step forward immediately") with Flesch-Kincaid grade level $\le 6$.
- **Offline Status Indicator Badge**: A persistent, unobtrusive status badge indicating whether the app is currently operating in offline mode ("Offline Ready") or checking background sync.

#### 3.1.2 Hardware Interfaces
- **Capacitive Touch Screens**: The application shall process multi-touch events (`pointerdown`, `pointermove`, `pointerup`) with sub-16ms frame dispatch to ensure smooth 60fps drag operations on 60Hz displays.
- **SoC CPU / GPU**: The application shall leverage WebAssembly SIMD execution on ARM64 processors without requiring specialized NPU or dedicated GPU hardware.

#### 3.1.3 Software Interfaces
- **WebAssembly Runtime**: Browser native Wasm execution engine running `onnxruntime-web` (v1.19+).
- **Service Worker & CacheStorage API**: Caching static HTML, CSS, JavaScript, and SVG vector graphics according to Workbox Stale-While-Revalidate and Cache-First policies.
- **IndexedDB API**: Structured client-side storage storing the quantized `.onnx` binary blob (version-keyed, e.g., `model_weights_v1.0.onnx`).

#### 3.1.4 Communications Interfaces
- **HTTPS Transport**: All optional cloud interactions (model version checking, telemetry) must be encrypted via TLS 1.3.
- **Beacon Protocol (`navigator.sendBeacon`)**: Non-blocking telemetry batch transmission ensuring network requests do not block UI teardown or navigation.

---

### 3.2 Functional System Features (FR-01 through FR-18)

#### FR-01: Interactive Court Coordinate Setting & Boundary Clamping
- **Description**: The user sets the physical positions of the player and opponent on the 2D court canvas via drag or tap gestures. Coordinates must be clamped strictly within the metric boundaries of the singles court ($x \in [0.0, 5.18\text{m}]$, $y \in [0.0, 13.40\text{m}]$).
- **BDD Acceptance Criteria**:
  - **Given** the 2D SVG court canvas is displayed on a mobile viewport,
  - **When** the user taps or drags a puck to coordinate $(x = -0.5\text{m}, y = 14.2\text{m})$ outside the court boundary,
  - **Then** the system snaps the puck position to the nearest valid singles perimeter boundary $(x = 0.0\text{m}, y = 13.40\text{m})$ within 16 milliseconds and updates the internal state vector.

#### FR-02: Incoming Shot Selection (18 BWF Stroke Types)
- **Description**: The user designates the opponent's incoming shot type from the standardized 18 BWF stroke taxonomy.
- **BDD Acceptance Criteria**:
  - **Given** the player and opponent coordinates are initialized on the court,
  - **When** the user selects "Smash" (Stroke Code 16) from the stroke selector,
  - **Then** the system updates the incoming stroke feature in the rally state store and immediately initiates tactical inference.

#### FR-03: Playstyle Conditioning Switch
- **Description**: The system provides an interactive playstyle switch enabling coaches and players to condition recommendations upon regional tactical traditions: Indonesian Deception (`INA`), Malaysian Power Attack (`MAS`), Thai Placement/Rally (`THA`), or Balanced (`BALANCED`).
- **BDD Acceptance Criteria**:
  - **Given** an active court scenario with player positioned in the midcourt,
  - **When** the user switches the playstyle toggle from `BALANCED` to `INA`,
  - **Then** the system reapplies the playstyle one-hot conditioning vector and recalculates stroke probability distributions within 50ms, elevating deceptive net shot and cross drop probabilities.

#### FR-04: Client-Side Web Worker Wasm Inference Dispatch
- **Description**: Model inference execution must be fully offloaded to a background Web Worker thread running `onnxruntime-web` Wasm, ensuring the main browser UI thread remains unblocked and responsive at 60fps.
- **BDD Acceptance Criteria**:
  - **Given** the user adjusts a court marker during rapid continuous drag,
  - **When** state updates are emitted,
  - **Then** state vectors are dispatched to the Web Worker via typed `postMessage`, inference executes without dropping UI frames below 55fps, and results return via asynchronous message callback.

#### FR-05: Top-3 Stroke Distribution Prediction
- **Description**: The system predicts and displays the top 3 optimal counter-strokes ranked by model probability distribution across all 18 BWF stroke categories.
- **BDD Acceptance Criteria**:
  - **Given** a valid rally state vector passed into the inference engine,
  - **When** the model evaluates the stroke classification head,
  - **Then** the system returns an ordered array of exactly 3 recommendations with stroke names, confidence percentages summing to $\le 1.0$, and tactical category labels.

#### FR-06: Optimal 9-Grid Court Zone & Continuous Coordinate Regression
- **Description**: The system determines the optimal destination court grid (Zones 1-9) and continuous landing coordinates $(x_{dest}, y_{dest})$ for each recommended stroke.
- **BDD Acceptance Criteria**:
  - **Given** an incoming deep high clear to the player's rear left corner,
  - **When** the tactical model executes landing prediction,
  - **Then** the system identifies the target zone (e.g., Zone 1: Forecourt Right) and returns metric coordinates $(x \approx 4.32\text{m}, y \approx 0.99\text{m})$ situated within the opponent's half-court.

#### FR-07: Rally Win Probability Estimation with Temporal Discount Decay
- **Description**: The system estimates the expected rally win probability ($P_{win} \in [0.0, 1.0]$) for each candidate stroke choice based on temporal discount decay ($\gamma = 0.85-0.90$).
- **BDD Acceptance Criteria**:
  - **Given** a scenario where the opponent is caught off-balance in the deep rear court and the player has a net kill opportunity,
  - **When** the model evaluates win probability for a net kill (Stroke 6),
  - **Then** the estimated win probability exceeds 80% ($P_{win} \ge 0.80$), whereas an unforced defensive lift yields a significantly lower probability ($P_{win} \le 45\%$).

#### FR-08: Visual Trajectory Flight Arrow Rendering
- **Description**: The system renders high-contrast, directional SVG trajectory flight path arrows connecting the player's position to the recommended target landing coordinate.
- **BDD Acceptance Criteria**:
  - **Given** top-ranked recommendation has been computed,
  - **When** the court canvas updates,
  - **Then** a vector arrow is drawn from $(x_{player}, y_{player})$ to $(x_{target}, y_{target})$ with arrowhead pointing at the target coordinate, color-coded by tactical intent.

#### FR-09: Youth Tactical Coaching Advice Card Generation
- **Description**: The system generates concise, natural language pedagogical coaching cards translating tactical predictions into actionable cues for youth players.
- **BDD Acceptance Criteria**:
  - **Given** an inference output recommending a cross-court drop shot,
  - **When** the advice card renders,
  - **Then** it presents a bold tactical headline (e.g., "Slice Cross-Court Drop"), a footwork cue ("Stay light on balls of feet, recover to center"), and an estimated risk level ("Medium Risk").

#### FR-10: Interactive Mini-Rally Chaining Simulation
- **Description**: The user can chain simulated consecutive shots, advancing the rally state forward by adopting the recommended landing zone as the new player position.
- **BDD Acceptance Criteria**:
  - **Given** a recommendation is displayed on the tactical board,
  - **When** the user taps "Next Shot in Rally",
  - **Then** the system inverts court perspective, updates the ball round counter ($round = round + 1$), shifts positions according to rally progression, and generates the subsequent tactical response.

#### FR-11: Instant Shared Device Drill State Reset (<10ms)
- **Description**: To support rapid cycling between student pairs on a single shared coach device, the system provides a 1-tap reset action clearing custom positions and restoring standard base positions in under 10 milliseconds without page reload.
- **BDD Acceptance Criteria**:
  - **Given** an ongoing drill scenario with modified coordinates and rally history,
  - **When** the coach taps the "Reset Drill" button,
  - **Then** the court markers return to center base coordinates $(x=2.59\text{m}, y=9.50\text{m})$ and $(x=2.59\text{m}, y=3.90\text{m})$ in $<10\text{ms}$ with zero browser reload or network access.

#### FR-12: Instant In-Session Multilingual Switching (ID, MS, TH, EN)
- **Description**: The system allows immediate, in-memory switching between Indonesian (Bahasa Indonesia), Malay (Bahasa Melayu), Thai (ภาษาไทย), and English (English) without requiring page refresh or network fetching.
- **BDD Acceptance Criteria**:
  - **Given** the application is running in English with an active recommendation,
  - **When** the user taps the language selector and chooses "Bahasa Indonesia",
  - **Then** all stroke titles, coaching cards, and navigation badges update instantly to Bahasa Indonesia in $<16\text{ms}$ using pre-bundled locale dictionaries.

#### FR-13: Workbox Service Worker Static Asset Pre-caching
- **Description**: The PWA Service Worker shall pre-cache all static shell assets (HTML, CSS, JS bundles, icons, SVG court templates) upon first load using a Cache-First / Stale-While-Revalidate strategy.
- **BDD Acceptance Criteria**:
  - **Given** a user loads the PWA on an internet-connected device,
  - **When** the Service Worker registers,
  - **Then** all shell assets totaling $\le 200\text{KB}$ are committed to CacheStorage, enabling immediate subsequent loads with zero network traffic.

#### FR-14: IndexedDB Model Blob Caching & SHA-256 Integrity Verification
- **Description**: The quantized INT8 ONNX model weights ($\le 10\text{MB}$) shall be cached in client-side IndexedDB and validated against an expected SHA-256 cryptographic hash before instantiation.
- **BDD Acceptance Criteria**:
  - **Given** model weights downloaded to client storage,
  - **When** the Web Worker initializes the ONNX inference session,
  - **Then** the system computes the SHA-256 digest of the stored binary blob; if the hash matches the pinned manifest, the session opens; if corrupted, the blob is evicted and graceful fallback engages.

#### FR-15: 100% Offline Cold Boot Execution Guarantee
- **Description**: The application must successfully complete a cold boot and execute tactical inferences with the mobile device in Airplane Mode (zero cellular, zero Wi-Fi).
- **BDD Acceptance Criteria**:
  - **Given** the PWA has been previously opened once and device is placed into Airplane Mode,
  - **When** the browser is launched and the app URL is opened from the home screen icon,
  - **Then** the application shell renders within 1 second, the ONNX model loads from IndexedDB, and tactical shot queries function with sub-50ms latency with 0 failed network requests.

#### FR-16: Silent Non-Blocking Cloud Model Version Check
- **Description**: When network connectivity is present, the PWA shall silently query the cloud model registry (`GET /api/v1/model/latest`) in the background without interrupting active user coaching sessions.
- **BDD Acceptance Criteria**:
  - **Given** the device regains internet connectivity during a coaching session,
  - **When** the background sync triggers,
  - **Then** the app issues a non-blocking `GET /api/v1/model/latest` request; if a newer model version exists, an unobtrusive "Update Available" badge is staged for the next app restart.

#### FR-17: Ephemeral Anonymous Telemetry Queue & SendBeacon Flushing
- **Description**: The system maintains an in-memory, opt-in telemetry queue capped at 50 events recording anonymous rally scenario frequency (stroke selections, playstyle distribution), flushed via `navigator.sendBeacon`.
- **BDD Acceptance Criteria**:
  - **Given** telemetry is enabled by user preference,
  - **When** the telemetry queue accumulates events or the page unloads,
  - **Then** data is transmitted to `POST /api/v1/telemetry/batch` via `navigator.sendBeacon` containing zero PII, zero device identifiers, and zero geolocation data.

#### FR-18: Roadmap Video Clip Upload Staging Contract & UI Preview Modal
- **Description**: The system defines an API contract and client preview modal for future v2 computer vision video tracking, allowing users to stage smartphone video clips of badminton rallies.
- **BDD Acceptance Criteria**:
  - **Given** the user navigates to the "Video Analysis (v2 Preview)" tab,
  - **When** the user inspects the video staging modal,
  - **Then** the system presents the roadmap technical architecture, supported formats (MP4/H.264 $\le 50\text{MB}$), and initiates a mock session handshake against `POST /api/v1/video/upload-session`.

---

### 3.3 Non-Functional Requirements & Performance SLAs

#### 3.3.1 Real-Time Performance & Execution Latencies
- **NFR-01 (Inference Latency SLA)**: Single-pass tactical inference (stroke distribution, landing zone, win probability) executing in the Web Worker via `onnxruntime-web` Wasm SIMD shall complete in $\le 50\text{ms}$ on budget mobile devices (target: $\le 25\text{ms}$ on modern mid-range devices).
- **NFR-02 (UI Responsiveness SLA)**: Touch drag and puck movement on the SVG court canvas must achieve continuous 60fps rendering ($\le 16.6\text{ms}$ frame time budget). Canvas rendering loops shall idle at 0fps when markers are stationary to prevent battery drain.
- **NFR-03 (Cold Boot Startup SLA)**: Offline cold boot from mobile home screen to interactive board ready state shall complete in $\le 1.5\text{ seconds}$ from CacheStorage.

#### 3.3.2 Storage Footprint & Asset Budgets
- **NFR-04 (Quantized Model Budget)**: The complete exported, dynamically quantized INT8 ONNX model suite shall not exceed $10\text{ MB}$ ($10,485,760\text{ bytes}$) in total storage size.
- **NFR-05 (Initial PWA Shell Budget)**: The compressed initial PWA bundle (HTML, CSS, JavaScript, Web App Manifest) served on first visit shall not exceed $200\text{ KB}$ ($204,800\text{ bytes}$).
- **NFR-06 (Total Cached Footprint)**: Total client storage utilization across CacheStorage and IndexedDB combined shall remain $\le 25\text{ MB}$.

#### 3.3.3 Device Memory Ceilings
- **NFR-07 (Browser Heap Ceiling)**: Total JavaScript heap allocation under active continuous rally simulation shall not exceed $150\text{ MB}$ on mobile Chrome and Safari.
- **NFR-08 (Tensor Memory Management)**: Web Worker tensor memory must be explicitly disposed (`tensor.dispose()`) after each inference pass to prevent cumulative memory leaks during extended training sessions.

#### 3.3.4 Security & Privacy-by-Design (ASVS Level 1 Alignment)
- **NFR-09 (Zero-PII Architecture)**: The application shall enforce a strict Zero-PII (Personally Identifiable Information) privacy guarantee. No user names, email addresses, phone numbers, GPS coordinates, device fingerprints, or advertising IDs shall ever be collected, stored, or transmitted.
- **NFR-10 (No Mandatory Accounts)**: 100% of coaching and tactical features shall be accessible immediately without user registration or login credentials.
- **NFR-11 (Content Security Policy)**: Production PWA HTTP headers must enforce strict Content Security Policy (`default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; style-src 'self' 'unsafe-inline'; object-src 'none'; connect-src 'self' https://api.shuttlecoach-sea.org`).
- **NFR-12 (Opt-in Telemetry Capping)**: Telemetry collection shall be strictly opt-in, disabled by default, capped at an in-memory buffer of 50 anonymous events, and automatically discarded if the device remains offline.

#### 3.3.5 Accessibility & High-Contrast Outdoor Ergonomics
- **NFR-13 (High-Contrast Outdoor Readability)**: All interactive court lines, markers, and tactical badges must satisfy WCAG 2.1 AAA high-contrast standards (minimum contrast ratio of 7:1 against dark court backgrounds and 4.5:1 against light outdoor glare backgrounds).
- **NFR-14 (Youth Reading Level SLA)**: All generated tactical coaching advice cues, footwork prompts, and instructional text shall maintain a Flesch-Kincaid reading ease grade level $\le 6.0$, ensuring effortless comprehension by 10-14 year old youth athletes.
- **NFR-15 (Touch Target Accessibility)**: All touch interaction elements on the court canvas and navigation panels must provide a minimum physical touch target bounding box of $48\times 48\text{ CSS pixels}$ with at least $8\text{px}$ spacing between adjacent targets.
