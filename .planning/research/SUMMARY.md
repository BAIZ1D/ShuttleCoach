# Project Research Summary: ShuttleCoach SEA

**Project:** ShuttleCoach SEA (AI Badminton Tactical Coaching PWA)  
**Domain:** Sports AI, Badminton Tactical Modeling & Offline Progressive Web Application  
**Researched:** 2026-11-12  
**Confidence:** HIGH

## Executive Summary

ShuttleCoach SEA is designed to democratize high-level badminton tactical coaching for rural and grassroots schools across Southeast Asia (supporting UN SDGs 4 & 10). By harnessing the rich, human-annotated stroke-level records of elite Southeast Asian champions from the open-source ShuttleSet dataset (CoachAI, KDD 2023), the system delivers actionable shot recommendations and win-probability predictions directly to low-cost smartphones.

The technical design employs a dual-tier, local-first architecture. On the modeling side, lightweight gradient boosting (LightGBM) and compact PyTorch MLPs are trained on Apple Silicon M1 using metric court coordinates projected via homography matrices. The trained models are exported to INT8 quantized ONNX format ($\le 10$ MB), enabling high-speed, sub-50ms inference directly in the smartphone browser using ONNX Runtime Web. The user interface is a responsive 2D interactive court board PWA built with React, TypeScript, and Tailwind CSS, guaranteed to function 100% offline via Service Worker caching.

The primary operational risks—coordinate distortion, severe stroke class imbalance, mobile browser thermal throttling, and rural offline reliability—are addressed through homography projection, class-weighted loss functions, strict model quantization, and a local-first WebAssembly execution pipeline. Video upload is properly decoupled and staged as a v2 architectural endpoint, ensuring v1 is delivered with maximum reliability and usability.

## Key Findings

### Recommended Stack

- **Data & Model Training:** Python 3.12, `uv`, pandas, scikit-learn, LightGBM, and PyTorch (accelerated by Apple Silicon MPS). Provides blazing fast training on MacBook M1 with minimal memory overhead.
- **Client-Side Model Runtime:** ONNX Runtime Web (`onnxruntime-web`) via WebAssembly (Wasm). Allows running the tactical policy engine fully on-device on any mobile browser without cloud server expenses or connectivity requirements.
- **Frontend PWA:** React 18/19, TypeScript, Vite, Tailwind CSS, and `vite-plugin-pwa` (Workbox). Guarantees lightning-fast load times (<200KB initial JS), responsive touch-friendly court controls, and resilient offline caching.
- **Backend Tier (Dual-Tier Sync):** FastAPI with Pydantic. Serves model updates, metadata, optional telemetry, and provides the staging endpoint for future video analysis.

### Expected Features

**Must have (table stakes for v1):**
- **Interactive 2D Badminton Court Board**: Standard BWF court lines with tap-to-set markers for player and opponent positions.
- **18 BWF Stroke Taxonomy**: Full coverage of standard badminton strokes (smash, drop, clear, net shot, wrist smash, drive, lob, etc.).
- **Tactical Recommendations & Win-Probability**: Instant display of top recommended shot types, target landing grid, and estimated point-winning probability.
- **100% Offline Capability**: Complete offline functionality via Service Worker caching.
- **Regional Playstyle Conditioning**: Switchable tactical profiles based on elite Southeast Asian patterns (Indonesia, Malaysia, Thailand, and Combined SEA).

**Should have (competitive differentiators):**
- **Grassroots Coaching Explanations**: Plain-language, encouraging tactical advice tailored for student athletes.
- **Mini-Rally Chaining**: Interactive sequence builder simulating multi-shot tactical advantages.
- **Multilingual Support**: Indonesian, Malay, Thai, and English localized UI terms.

**Defer (v2+):**
- **On-Device Video Computer Vision Tracking**: Computer vision stroke extraction from raw phone clips is deferred to v2 cloud processing to preserve mobile performance and maintain project schedule.
- **Doubles Formation Analysis**: Deferred to subsequent milestones as ShuttleSet singles provides the foundational ground truth.

### Architecture Approach

The architecture is divided into four cleanly decoupled tiers:
1. **Data Pipeline (`pipeline/`)**: Extracts Indonesian, Malaysian, and Thai matches from ShuttleSet, computes real court metric coordinates via homography projection matrices, and extracts normalized rally state tensors.
2. **Modeling Engine (`model/`)**: Trains the tactical policy and win-probability estimators on MacBook M1, validates Top-3 recall, and exports quantized INT8 `.onnx` models.
3. **Client PWA (`frontend/`)**: Renders the interactive court grid, manages rally state, and runs in-browser ONNX inference on a background Web Worker.
4. **Backend Sync Service (`backend/`)**: FastAPI microservice for model delivery, telemetry, and v2 video upload contracts.

### Critical Pitfalls

1. **Perspective Distortion in ShuttleSet**: Raw coordinates in ShuttleSet are camera pixels subject to perspective compression; applying the homography matrix ($p_{real} = H \cdot p_{pixel}$) is mandatory before any modeling.
2. **Stroke Class Imbalance**: Common shots (clears, smashes) vastly outnumber rare tactical counters (wrist smashes, passive drops); class-weighted loss and Top-3 recall metrics are essential.
3. **Credit Assignment Bias**: Temporal discounting ($\gamma \approx 0.85-0.90$) must be applied to observational rally sequences to prevent attributing win credit to early passive shots.
4. **Mobile Browser RAM & Throttling**: Models must stay under 10 MB total size with INT8 quantization to avoid crashes on budget 2GB/3GB RAM Android phones.
5. **Rural Connectivity Gaps**: Service Worker caching must pre-cache the entire app shell and model binary so the coaching app works without any network access.

## Implication for Roadmap & Phases

- **Phase 1 (Requirements & Diagrams)**: Formalize functional/non-functional requirements, Use Case Diagram, System Architecture Diagram, Sequence Diagram, and Data Flow Diagram.
- **Phase 2 (Data Pipeline)**: Implement homography transformations, SEA player extraction, and state-tensor generation.
- **Phase 3 (ML Model Training)**: Train and validate tactical policy and win-probability models on Apple Silicon M1.
- **Phase 4 (ONNX Export & Optimization)**: Quantize models to INT8 ONNX and verify numerical parity.
- **Phase 5 (Frontend PWA & Court Board)**: Build responsive 2D court interface with touch controls and visual tactical overlays.
- **Phase 6 (ONNX Web Integration & Offline Cache)**: Integrate in-browser inference and configure Workbox Service Worker for offline operation.
- **Phase 7 (Backend API & Video Upload Staging)**: Implement FastAPI dual-tier endpoints and v2 video contract.
- **Phase 8 (Verification & SDG Impact Finalization)**: Conduct end-to-end integration tests, mobile responsiveness audit, and final project documentation.
