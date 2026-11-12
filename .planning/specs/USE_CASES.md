# ShuttleCoach SEA: Formal Use Case Specifications & Actor Interaction Models

**Standard:** Alistair Cockburn Fully-Dressed Use Case Template  
**Project:** ShuttleCoach SEA (AI Badminton Tactical Coaching Progressive Web App)  
**Version:** 1.0.0-RELEASE  
**Date:** 2026-11-12  
**Status:** Approved Architectural Specification  

---

## 1.0 Actor Catalog & Boundary Context

ShuttleCoach SEA strictly isolates system actors into four explicit categories: two human roles operating in field environments and two automated software entities managing offline persistence and cloud synchronization.

```text
+-----------------------------------------------------------------------------------+
| ACTOR CATALOG                                                                     |
+------------------------------------+----------------------------------------------+
| Human Actors (On-Court Field)      | Automated System Actors (Software Runtime)   |
+------------------------------------+----------------------------------------------+
| 1. Grassroots Youth Player         | 3. Client PWA Runtime                        |
|    - Age: 10-17 years old          |    - Service Worker (Workbox CacheStorage)   |
|    - Self-practice & visualization |    - IndexedDB Model Storage                 |
|    - Low bandwidth / Airplane mode |    - Web Worker Wasm Engine                  |
|                                    |                                              |
| 2. Rural Physical Education Coach  | 4. Backend Service                           |
|    - Age: Adult / PE Educator      |    - FastAPI Model Registry                  |
|    - Shared device demonstrations  |    - Telemetry Ingestion Receiver            |
|    - Multi-student rapid cycling   |    - Video Upload Staging Contract           |
+------------------------------------+----------------------------------------------+
```

---

## 2.0 Fully-Dressed Cockburn Use Case Specifications

---

### UC-01: Query Tactical Shot & Optimal Landing Zone
- **Primary Actor**: Grassroots Youth Player (or Rural PE Coach).
- **Scope**: ShuttleCoach SEA Client PWA.
- **Level**: User Goal.
- **Stakeholders and Interests**:
  - *Youth Player*: Wants immediate, clear visual tactical advice on which shot to play from their current court position to win the rally.
  - *PE Coach*: Wants an objective tactical recommendation based on elite tournament data to teach proper court geometry and tactical shot selection.
- **Preconditions**:
  - PWA application shell is loaded in the browser.
  - Tactical court board is displayed in the active viewport.
- **Trigger**:
  - User moves a position puck or selects an incoming stroke type.
- **Main Success Scenario**:
  1. User positions the "My Position" puck to a specific court coordinate $(x_{player}, y_{player})$.
  2. User positions the "Opponent Position" puck to $(x_{opp}, y_{opp})$.
  3. User designates the opponent's incoming shot type (e.g., "Full Smash", Stroke 16) via the stroke selector.
  4. System validates and clamps all coordinates to metric court limits ($[0.0, 5.18\text{m}] \times [0.0, 13.40\text{m}]$) via `<<include>>` UC-08.
  5. System constructs the 7-dimensional normalized state vector and dispatches inference to the Web Worker via `<<include>>` UC-07.
  6. Web Worker evaluates the ONNX model graph within 50ms and computes Top-3 optimal counter-strokes, landing coordinates, and win probabilities.
  7. System draws a directional SVG flight trajectory arrow on the court connecting player position to the target landing zone.
  8. System formats and displays natural language tactical coaching cues via `<<include>>` UC-04.
- **Extensions / Alternative Flows**:
  - *4a. User touches outside the boundary lines*: System immediately clamps coordinates to the nearest singles court line within 16ms and notifies user with a subtle visual snap animation.
  - *6a. Model evaluates two strokes with nearly identical confidence ($\Delta < 0.05$)*: System renders both primary and secondary trajectory arrows with differentiated line styles (solid for primary, dashed for alternative).
- **Exception Flows**:
  - *5a. Web Worker fails or times out ($>100\text{ms}$)*: System catches the timeout event, falls back to embedded tabular tactical heuristic rules, logs an internal diagnostic warning, and renders heuristic advice without tab crash.
- **Postconditions**:
  - Court display reflects updated puck coordinates, flight trajectory arrow, target zone highlight, and top tactical advice card.

---

### UC-02: Configure Regional Playstyle Conditioning
- **Primary Actor**: Rural PE Coach (or Grassroots Youth Player).
- **Scope**: ShuttleCoach SEA Client PWA.
- **Level**: User Goal.
- **Stakeholders and Interests**:
  - *Coach*: Wants to demonstrate contrasting national tactical traditions (e.g., Indonesian deception vs Malaysian power attack) to broaden student tactical literacy.
- **Preconditions**:
  - Court board has active player and opponent coordinates.
- **Trigger**:
  - User taps one of the regional playstyle selector buttons (`INA`, `MAS`, `THA`, or `BALANCED`).
- **Main Success Scenario**:
  1. User selects the desired regional playstyle switch (e.g., switches from `BALANCED` to `INA`).
  2. System updates the internal playstyle conditioning state vector.
  3. System triggers immediate re-inference via `<<include>>` UC-07.
  4. Model re-ranks the candidate strokes, elevating deceptive net tumble and cross-court hook probabilities reflecting Indonesian playing style.
  5. Court canvas and coaching advice cards update in $<50\text{ms}$ to highlight the revised tactical plan.
- **Extensions / Alternative Flows**:
  - *1a. User toggles to `MAS` (Malaysia)*: System re-weights tactical policy toward aggressive baseline smash, driven clear, and offensive body drive.
  - *1b. User toggles to `THA` (Thailand)*: System re-weights tactical policy toward patient multi-rally placement, deep clears, and transition drops.
- **Exception Flows**:
  - *3a. State store locked during active drag*: Playstyle switch queues state update and applies immediately upon `pointerup`.
- **Postconditions**:
  - Active playstyle badge highlights the selected nation; advice cues and trajectories update accordingly.

---

### UC-03: Simulate Interactive Mini-Rally Chaining
- **Primary Actor**: Grassroots Youth Player.
- **Scope**: ShuttleCoach SEA Client PWA.
- **Level**: User Goal.
- **Stakeholders and Interests**:
  - *Player*: Wants to explore multi-stroke rally sequences to understand how executing a recommended shot influences the subsequent shot exchange.
- **Preconditions**:
  - A recommendation has been successfully rendered for the current court situation (UC-01 complete).
- **Trigger**:
  - User taps the "Next Shot in Rally" button.
- **Main Success Scenario**:
  1. System captures the recommended landing coordinate $(x_{dest}, y_{dest})$ of the top-ranked shot.
  2. System inverts the court tactical perspective: the opponent moves to the landing coordinate to retrieve the shuttle.
  3. Player position advances to the optimal defensive recovery center base $(x=2.59\text{m}, y=9.50\text{m})$.
  4. System increments the rally step counter ($round = round + 1$).
  5. System generates the opponent's anticipated reply stroke based on trajectory physics.
  6. System triggers immediate re-inference via `<<include>>` UC-07 to recommend the player's next counter-move.
  7. Tactical board updates to display the new rally state.
- **Extensions / Alternative Flows**:
  - *4a. Rally exceeds 10 consecutive shots*: System displays a "Long Rally Fatigue" indicator suggesting higher frequency of unforced errors in deep corners.
- **Exception Flows**:
  - *1a. User taps "Undo Shot"*: System rolls back rally history array to $round - 1$ and restores previous marker positions.
- **Postconditions**:
  - Rally round incremented; court state reflects sequential shot progression.

---

### UC-04: View Youth Tactical Coaching Cues & Footwork Advice
- **Primary Actor**: Grassroots Youth Player.
- **Scope**: ShuttleCoach SEA Client PWA.
- **Level**: Subfunction (Included by UC-01).
- **Stakeholders and Interests**:
  - *Player*: Needs clear, non-academic instruction on body stance, split-step timing, and recovery footwork.
- **Preconditions**:
  - Top-3 stroke recommendations and landing zone are available from inference.
- **Trigger**:
  - Invoked automatically by UC-01 upon inference completion.
- **Main Success Scenario**:
  1. System extracts top-ranked stroke code, target grid ID, and confidence score.
  2. System queries the localized pedagogical advice dictionary for the active language (ID, MS, TH, EN).
  3. System maps the target zone to footwork recovery vectors (e.g., Zone 1 forecourt -> "Quick push-off front right, recover to T-junction").
  4. System formats a card containing:
     - Primary tactical action title.
     - Concrete footwork preparation cue.
     - Risk level assessment (`LOW`, `MEDIUM`, or `HIGH`).
     - Expected rally win percentage ($P_{win}$).
  5. Card is rendered below the 2D court canvas with WCAG 2.1 AAA high-contrast colors.
- **Extensions / Alternative Flows**:
  - *2a. Active language changed*: Card re-renders immediately in target locale without changing the underlying tactical data.
- **Exception Flows**:
  - *2a. Dictionary lookup key missing*: System defaults to standard English fallback cue.
- **Postconditions**:
  - Formatted pedagogical advice is visible to the player.

---

### UC-05: Pre-cache Assets & ONNX Model Weights
- **Primary Actor**: Client PWA Runtime.
- **Scope**: ShuttleCoach SEA Client PWA.
- **Level**: Subfunction.
- **Stakeholders and Interests**:
  - *Youth Player & Coach*: Want the application to work completely offline once downloaded.
- **Preconditions**:
  - User visits the PWA URL on an internet-connected device.
  - Browser supports Service Workers and IndexedDB.
- **Trigger**:
  - Browser executes the PWA registration script upon first page load.
- **Main Success Scenario**:
  1. Service Worker registers and enters the `installing` lifecycle state.
  2. Workbox precaches all core application shell assets (HTML, CSS, JS, SVG icons, fonts) totaling $\le 200\text{KB}$ into `CacheStorage`.
  3. Application background bootstrap triggers download of quantized INT8 ONNX model binary weights ($\le 10\text{MB}$) from `/models/shuttlecoach_quant_v1.0.onnx`.
  4. System executes `<<include>>` UC-06 to compute and verify the SHA-256 hash of the downloaded binary.
  5. System stores verified binary blob into IndexedDB under store key `model_weights_v1.0`.
  6. Service Worker activates; application UI updates status badge to "Offline Ready".
- **Extensions / Alternative Flows**:
  - *3a. Network connection drops during model weight download*: System pauses download; Service Worker listens for connectivity restoration and resumes gracefully via HTTP range requests.
- **Exception Flows**:
  - *4a. SHA-256 hash mismatch*: System logs integrity violation, deletes corrupted partial blob, and notifies user to retry download when reliable Wi-Fi is available.
- **Postconditions**:
  - Complete application shell and model weights are persisted locally; app is fully capable of offline execution.

---

### UC-06: Verify Offline Cache Integrity via SHA-256 Checksum
- **Primary Actor**: Client PWA Runtime.
- **Scope**: ShuttleCoach SEA Client PWA.
- **Level**: Subfunction (Included by UC-05 and UC-07).
- **Stakeholders and Interests**:
  - *System*: Prevents corrupted, incomplete, or tampered model binaries from crashing the WebAssembly runtime.
- **Preconditions**:
  - Model binary blob is present in IndexedDB or newly downloaded.
- **Trigger**:
  - Model weight storage completion or Web Worker engine initialization.
- **Main Success Scenario**:
  1. System retrieves binary ArrayBuffer from IndexedDB.
  2. System invokes `crypto.subtle.digest('SHA-256', buffer)`.
  3. System compares the resulting 64-character hex string against the hardcoded release hash in `model-manifest.json`.
  4. Hash verification passes; system signals Web Worker that weights are authenticated and safe for Wasm loading.
- **Extensions / Alternative Flows**:
  - None.
- **Exception Flows**:
  - *3a. Hash mismatch detected*: Integrity check fails; system sets internal integrity flag to `CORRUPTED`, purges stored IndexedDB blob, and activates tabular fallback model.
- **Postconditions**:
  - Model binary integrity is cryptographically validated.

---

### UC-07: Execute In-Browser Wasm SIMD Tensor Inference
- **Primary Actor**: Client PWA Runtime.
- **Scope**: ShuttleCoach SEA Client PWA.
- **Level**: Subfunction (Included by UC-01, UC-02, UC-03).
- **Stakeholders and Interests**:
  - *Youth Player*: Expects instant, lag-free tactical updates as pucks are dragged.
- **Preconditions**:
  - Web Worker has loaded `onnxruntime-web` and initialized the ONNX session from validated IndexedDB weights.
- **Trigger**:
  - Main thread dispatches `{ type: 'INFER', payload: rallyState }` to the Web Worker.
- **Main Success Scenario**:
  1. Web Worker receives state vector envelope via typed `postMessage`.
  2. Web Worker formats state into a 1D tensor: $[x_{norm}, y_{norm}, ox_{norm}, oy_{norm}, \text{stroke}, \text{style}_{onehot}, \text{round}, \text{diff}]$.
  3. `onnxruntime-web` executes inference session using Wasm SIMD backend.
  4. Execution completes within $\le 50\text{ms}$ on target low-end ARM64 hardware.
  5. Web Worker applies Softmax to stroke logits and extracts top 3 candidates.
  6. Web Worker denormalizes landing coordinates to court meters: $(x_{real} = x_{norm} \times 5.18, y_{real} = y_{norm} \times 13.40)$.
  7. Web Worker disposes intermediate tensors (`tensor.dispose()`) to enforce $\le 150\text{MB}$ memory ceiling.
  8. Web Worker posts `{ type: 'SUCCESS', result: tacticalResult }` back to the main UI thread.
- **Extensions / Alternative Flows**:
  - *3a. Device browser lacks Wasm SIMD support*: `onnxruntime-web` falls back automatically to standard scalar WebAssembly backend (latency $\le 85\text{ms}$).
- **Exception Flows**:
  - *3a. Web Worker crashes or runs out of memory*: Main thread catches error event, restarts Web Worker, and services the immediate request via embedded tabular rules.
- **Postconditions**:
  - Valid tactical inference result returned to UI thread with intermediate tensor memory freed.

---

### UC-08: Validate Court Metric Coordinates & Boundary Clamping
- **Primary Actor**: Client PWA Runtime.
- **Scope**: ShuttleCoach SEA Client PWA.
- **Level**: Subfunction (Included by UC-01).
- **Stakeholders and Interests**:
  - *System*: Protects downstream machine learning models from receiving out-of-range or NaN coordinate tensors.
- **Preconditions**:
  - Raw screen touch or drag event emitted by user interface.
- **Trigger**:
  - User pointer interaction on SVG court canvas.
- **Main Success Scenario**:
  1. System converts screen pixel coordinate $(x_{screen}, y_{screen})$ to SVG viewBox coordinate $(x_{svg}, y_{svg})$.
  2. System converts SVG units to real-world metric meters: $x_m = x_{svg} / 100.0, y_m = y_{svg} / 100.0$.
  3. System clamps values to singles boundary limits:
     $$x_{clamped} = \min(\max(x_m, 0.0), 5.18)$$
     $$y_{clamped} = \min(\max(y_m, 0.0), 13.40)$$
  4. System verifies that player and opponent do not occupy identical coordinates within $\Delta < 0.2\text{m}$.
  5. System returns validated, clamped metric coordinate to the state store.
- **Extensions / Alternative Flows**:
  - None.
- **Exception Flows**:
  - *1a. Coordinate is NaN or undefined*: System rejects event and preserves previous valid position.
- **Postconditions**:
  - Clamped metric coordinate guaranteed within $[0.0, 5.18] \times [0.0, 13.40]$.

---

### UC-09: Check Cloud Model Version Update (Non-blocking)
- **Primary Actor**: Client PWA Runtime (collaborating with Backend Service).
- **Scope**: Dual-Tier Cloud Sync.
- **Level**: Subfunction (Extends Client Runtime).
- **Stakeholders and Interests**:
  - *ML Engineering Team*: Wants to distribute retrained models to field devices without requiring manual app store updates.
- **Preconditions**:
  - Mobile device establishes active network connection.
- **Trigger**:
  - Background sync event or user navigates to settings.
- **Main Success Scenario**:
  1. Client PWA issues non-blocking `GET /api/v1/model/latest` request to FastAPI backend.
  2. Backend Service returns `ModelMetadataResponse` containing latest version string, file size, SHA-256 hash, and changelog.
  3. Client compares remote version with currently active IndexedDB model version.
  4. If versions match: client logs "Model up to date" and terminates flow.
  5. If remote version is newer: client displays an unobtrusive "New Model Available (vX.X)" notification banner with prompt: "Download update (X MB)?".
- **Extensions / Alternative Flows**:
  - *5a. User confirms download*: System fetches new model binary in background, verifies SHA-256 via UC-06, and swaps IndexedDB weights on next session start.
- **Exception Flows**:
  - *1a. Network request fails, times out ($>3\text{s}$), or returns 5xx*: Request aborts silently; zero impact on active offline coaching features.
- **Postconditions**:
  - Model update status determined without blocking user operations.

---

### UC-10: Flush Ephemeral Anonymous Telemetry
- **Primary Actor**: Client PWA Runtime (collaborating with Backend Service).
- **Scope**: Dual-Tier Cloud Sync.
- **Level**: Subfunction (Extends Client Runtime).
- **Stakeholders and Interests**:
  - *Product Team*: Wants to understand aggregate regional tactical usage patterns while preserving youth player privacy.
- **Preconditions**:
  - User has explicitly opted into anonymous telemetry in settings.
  - Device is connected to the internet.
  - Ephemeral in-memory queue contains $\ge 1$ events (capped at 50).
- **Trigger**:
  - Queue reaches 50 events or browser triggers `visibilitychange` / page unload.
- **Main Success Scenario**:
  1. System packages queued anonymous rally events into `TelemetryBatchSchema` payload.
  2. System asserts payload contains zero PII, zero IP addresses, and zero device identifiers.
  3. System transmits batch using `navigator.sendBeacon('/api/v1/telemetry/batch', payload)`.
  4. Backend Service receives batch, validates schema via Pydantic, and records aggregate counts.
  5. Client clears in-memory telemetry queue.
- **Extensions / Alternative Flows**:
  - *1a. Device remains offline*: Queue hits 50 event ceiling; oldest events are dropped to prevent memory growth (strict FIFO drop policy).
- **Exception Flows**:
  - *3a. sendBeacon returns false*: Queue is preserved up to ceiling; retried on next online window.
- **Postconditions**:
  - Telemetry flushed or capped; zero PII retained.

---

### UC-11: Stage Smartphone Video Clip for Cloud Processing (v2 Preview)
- **Primary Actor**: Rural PE Coach (collaborating with Backend Service).
- **Scope**: Dual-Tier Cloud Sync.
- **Level**: User Goal (Extends UC-01).
- **Stakeholders and Interests**:
  - *Coach*: Wants to preview roadmap computer vision functionality by staging recorded rally video clips for future pose and trajectory analysis.
- **Preconditions**:
  - Device is connected to Wi-Fi.
  - Coach has recorded an MP4 video clip ($\le 50\text{MB}$, $\le 60\text{ seconds}$).
- **Trigger**:
  - Coach navigates to "Video Analysis (v2 Preview)" and selects a video file.
- **Main Success Scenario**:
  1. Coach selects video file from mobile storage.
  2. Client inspects file: confirms MP4 MIME type, duration $\le 60\text{s}$, size $\le 50\text{MB}$.
  3. Client sends `POST /api/v1/video/upload-session` with metadata (`video_filename`, `file_size_bytes`).
  4. Backend Service generates a pre-signed staging upload session and returns session ID and expiry timestamp.
  5. Client displays a roadmap progress modal illustrating future TrackNet and YOLOv8-pose analysis stages.
- **Extensions / Alternative Flows**:
  - *2a. File exceeds 50MB*: Client prompts coach to trim the video clip to under 60 seconds before upload.
- **Exception Flows**:
  - *3a. Network fails during handshake*: Modal displays "Upload staged offline; sync when connected to Wi-Fi".
- **Postconditions**:
  - Video staging session initiated; roadmap preview confirmed.

---

## 3.0 Rural Field Operational Realities & Persona Interaction Walkthroughs

### 3.1 Walkthrough 1: "Student Budi" (Tasikmalaya, West Java, Indonesia)
**Operational Setting**:
- Open-air village badminton pavilion with cement surface, high ambient dust, and strong midday sunlight glare.
- Smartphone: Family Xiaomi Redmi 9A (Android 10, 3GB RAM), prepaid SIM card with zero data balance.
- Operating Mode: 100% Offline (Airplane Mode).

**Step-by-Step Field Interaction**:
1. **Cold Boot in Airplane Mode**: Budi launches ShuttleCoach SEA from the home screen icon. The Service Worker loads the shell from `CacheStorage` in 850ms. The UI displays the persistent green "Offline Ready" badge.
2. **Tactile Court Positioning**: Budi sets his position marker near the front right service court $(x=3.80\text{m}, y=8.00\text{m})$ and places the opponent puck in the deep rear court $(x=1.20\text{m}, y=1.50\text{m})$.
3. **Stroke Selection**: Budi taps the stroke selector and designates the opponent's incoming shot as "Netting Tipis" (Stroke 2).
4. **Wasm Inference**: The Web Worker evaluates the rally state in 22ms.
5. **High-Contrast Visual Feedback**: Even under direct sunlight glare, the high-contrast green vector arrow (WCAG AAA 7:1) clearly points deep to the opponent's rear backhand corner (Zone 4: Backcourt Left).
6. **Pedagogical Actionable Cue**: Budi reads the advice card in Bahasa Indonesia: *"Dorong Cepat ke Belakang — Lawan berada di depan, dorong shuttlecock ke sudut belakang untuk memaksa lawan berlari."* (Win Prob: 78%).
7. **Physical Drill Execution**: Budi puts the phone on a court-side wooden crate and practices the push shot with his training partner.

---

### 3.2 Walkthrough 2: "Coach Somchai" (Isan, Northeastern Thailand)
**Operational Setting**:
- Rural secondary school gymnasium with 35 students gathered around a single 10-inch budget Android tablet mounted on a bench.
- Coach Somchai has 5 minutes to deliver a tactical tactical briefing before splitting students into practice pairs.

**Step-by-Step Field Interaction**:
1. **Tactical Demonstration Setup**: Coach Somchai drags the player puck to midcourt $(x=2.59\text{m}, y=10.00\text{m})$ and sets opponent incoming shot to "Full Smash" (Stroke 16).
2. **Playstyle Comparison Drill**:
   - He selects `THA` (Thailand Placement): The board recommends a soft defensive cross-court drop (Stroke 3, Zone 1) to absorb smash power and reset the rally tempo.
   - He toggles to `INA` (Indonesia Deception): The board immediately recalculates ($<30\text{ms}$), recommending a flat, fast counter-drive (Stroke 9, Zone 5) directly into the opponent's hip to seize immediate counter-offensive initiative.
3. **Multilingual Toggle**: Coach Somchai switches the language selector to Thai (ภาษาไทย); all coaching cards update immediately: *"ดาดสวนกลับเร็ว — สวนกลับเร็วไปที่สะโพกคู่ต่อสู้เพื่อเปลี่ยนจากรับเป็นรุก"*.
4. **Instant 1-Tap Shared Device Reset (<10ms)**:
   - Student Pair 1 finishes their review.
   - Coach Somchai taps "Reset Drill".
   - The court markers snap back to center base positions in $<5\text{ms}$ with zero page reload, zero network delay, and zero layout shift.
   - Student Pair 2 steps up immediately to configure their own scenario.
