# Pitfalls Research: ShuttleCoach SEA

**Domain:** Sports AI, ShuttleSet Processing, Lightweight ML & Offline PWA  
**Researched:** 2026-11-12  
**Confidence:** HIGH

## Critical Pitfalls & Prevention Strategies

### 1. Coordinate Space Inversion (Camera Pixels vs Real Court Dimensions)

- **The Pitfall**: ShuttleSet matches record raw `landing_x` and `landing_y` in camera coordinate pixel space (ranging from e.g. 0 to 1280 or 1920 pixels) alongside an affine/projective homography matrix. In court footage, the perspective distortion makes backcourt distances look physically compressed compared to forecourt distances. If models are trained directly on screen coordinates, tactical distance calculations and court-grid allocations will be completely inaccurate.
- **Warning Signs**:
  - Landing coordinates vary drastically between different video angles for the same tournament.
  - Shots to the far baseline appear clustered into an unnaturally narrow strip.
- **Prevention Strategy**:
  - Strictly apply the 3x3 homography matrix $p_{real} = H \cdot p_{pixel}$ (normalizing by the homogeneous component $w$) as demonstrated in CoachAI's `badmintoncleaner.py`.
  - Normalize all coordinates to standard BWF singles court metric space ($[0, 5.18\text{m}]$ width, $[0, 13.4\text{m}]$ length) or standardized unit range $[0, 1]$.
- **Phase Mapping**: Phase 2 (Data Pipeline & Regional ShuttleSet Preprocessing).

---

### 2. Extreme Stroke Class Imbalance (18 BWF Stroke Categories)

- **The Pitfall**: In professional badminton rallies, high clears, smashes, and basic net shots account for over 60% of all strokes, whereas decisive shots like wrist smashes, cross-court net slices, and defensive return drives occur far less frequently. An unweighted classifier will collapse to predicting only high clears and net shots, producing dull and passive coaching advice.
- **Warning Signs**:
  - Model validation shows 0% recall on wrist smashes and cross-court drops, despite reasonable overall accuracy.
  - Model consistently suggests "clear" or "net shot" regardless of aggressive player positioning.
- **Prevention Strategy**:
  - Utilize class-weighted focal loss or frequency-balanced sample weighting in LightGBM/PyTorch.
  - Evaluate tactical predictions using Top-3 Recall and Mean Reciprocal Rank (MRR) rather than raw top-1 accuracy.
  - Group 18 detailed categories into tactical intention clusters (Attack, Defend, Neutralize, Counter) alongside granular stroke types.
- **Phase Mapping**: Phase 3 (Tactical ML Model Development).

---

### 3. Credit Assignment & Selection Bias in Win Probability

- **The Pitfall**: In observational rally data, attributing rally victory purely to the final shot ignores the sequence of positional advantages that set up the winner. Conversely, attributing equal credit to an early service return or defensive lift because the player eventually won 12 strokes later introduces immense noise.
- **Warning Signs**:
  - A weak, high defensive lift to midcourt is scored as having 85% win probability simply because the opponent subsequently unforced-errored.
- **Prevention Strategy**:
  - Implement temporal discount decay ($\gamma \approx 0.85$ to $0.90$) working backwards from the rally termination point, giving highest weight to shots closer to the winner/error.
  - Condition win probability on positional delta: compute the change in court dominance between player position $t$ and opponent response $t+1$.
- **Phase Mapping**: Phase 3 (Tactical ML Model Development).

---

### 4. Mobile Browser Memory Exhaustion & Thermal Throttling

- **The Pitfall**: Grassroots players in rural schools often use budget Android devices with 2GB-3GB of RAM and entry-level SoCs (MediaTek Helio / Snapdragon 600 series). Loading standard PyTorch models (>50MB) or unoptimized WebAssembly models can trigger browser tab OOM crashes or thermal throttling.
- **Warning Signs**:
  - Browser tab crashes or reloads automatically on mobile Chrome/Safari.
  - Device heats up and frame rate on the 2D court canvas drops below 15 fps.
- **Prevention Strategy**:
  - Enforce a strict model size budget: $\le 10$ MB total ONNX asset size.
  - Apply INT8 dynamic quantization during ONNX conversion.
  - Use Web Workers for inference so computation never blocks the main UI rendering thread.
- **Phase Mapping**: Phase 4 (ONNX Model Export & Quantization) & Phase 6 (In-Browser ONNX Integration).

---

### 5. Offline Cache Eviction in Rural Environments

- **The Pitfall**: Rural school courts frequently have zero cellular data or Wi-Fi. If the PWA relies on CDN links for fonts, external stylesheets, or on-demand model weight fetching, the app will fail silently when launched outdoors or in gymnasiums.
- **Warning Signs**:
  - App works during testing on desktop or Wi-Fi, but displays a blank screen or broken icons in Airplane Mode.
- **Prevention Strategy**:
  - Use `vite-plugin-pwa` with Workbox to configure a Cache-First strategy for all app shell assets and model artifacts.
  - Store model weights in IndexedDB with an integrity hash check, ensuring they persist across browser sessions even if CacheStorage is cleared.
  - Add an explicit in-app "Offline Ready" status indicator badge.
- **Phase Mapping**: Phase 5 & 6 (PWA Frontend & Offline Integration).

---

### 6. Scope Creep: Video Computer Vision in v1

- **The Pitfall**: Attempting to implement client-side mobile video CV tracking (running object detection, pose estimation, and shuttle tracking in the mobile browser) in the initial release. This would derail the project timeline, balloon complexity, and fail on rural devices.
- **Warning Signs**:
  - Spending weeks wrestling with OpenCV.js or MediaPipe mobile browser performance while the tactical core remains unfinished.
- **Prevention Strategy**:
  - Keep the primary v1 interface as the lightning-fast, tactile 2D interactive court board.
  - Provide a clean, documented architectural hook and backend upload contract for v2 video processing, keeping v1 rock-solid and deliverable.
- **Phase Mapping**: Phase 7 (Backend Architecture & Video Staging).
