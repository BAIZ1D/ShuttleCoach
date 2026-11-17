# Requirements: ShuttleCoach SEA (v2.0)

**Defined:** 2026-11-17
**Milestone:** v2.0 — Perception, Audio & Drills
**Core Value:** Deliver instant, high-accuracy tactical shot and landing zone recommendations that maximize point-winning probability directly on grassroots smartphones, functioning completely offline without expensive coaching staff or cloud computing overhead.

## v2.0 Requirements

### On-Device Perception & Homography (CAM)

- [x] **CAM-01**: 4-point manual court calibration UI and pure TypeScript 8×8 DLT homography solver ($H$) projecting camera pixels $(u, v)$ to official BWF singles court meters ($[0, 5.18\text{m}] \times [0, 13.40\text{m}]$) with zero OpenCV.js overhead.
- [x] **CAM-02**: Lazy-loaded on-device player ankle and wrist tracking via `@mediapipe/tasks-vision` `PoseLandmarker` Lite (25–30+ FPS WebGL, `numPoses: 2` Live / `1` Drill) keeping the initial `<= 200KB` PWA shell intact.
- [x] **CAM-03**: 3-frame temporal differencing + Kalman shuttle tracker with vertical velocity-inflection hit detection triggering `OnnxTacticalPredictor` strictly on discrete opponent hits (~1–2 Hz event-driven).
- [x] **CAM-04**: Lightweight `< 0.5 MB` kinematic incoming-shot classifier (ONNX) predicting the 10 core BWF strokes from trajectory physics + wrist height, feeding a live 2D court radar and Shadow/Multi-Shuttle Drill Mode.

### Voice-Assisted Coaching Cues (AUDIO)

- [x] **AUDIO-01**: Ultra-short multilingual TTS coaching cues (`EN`, `ID`, `MS`, `TH`) via Web Speech API (`window.speechSynthesis`) with explicit iOS user-gesture unlock and queue-flushing (`cancel()`).
- [x] **AUDIO-02**: Rate-limited 1.5s–2.0s cue cooldown and concise 2–4 word callouts (e.g., `"Cross drop"`, `"Deep lift"`) suitable for single-earbud live drill feedback.
- [x] **AUDIO-03**: Automatic visual/haptic fallback when a device lacks offline `localService` TTS voices (e.g., `ms-MY` on offline rural devices).

### Server-Side Video Clip Analysis (CV)

- [x] **CV-01**: Disk-chunked FastAPI video upload endpoints (`PUT /api/v1/video/upload-session/{id}/chunks/{idx}`, `POST .../finalize`, `GET .../sessions/{id}`) validating MP4/H.264 `<= 50MB`.
- [x] **CV-02**: Asynchronous server-side CV worker streaming frames via `cv2.VideoCapture` (bounded memory for Apple Silicon M1 8GB RAM) to extract player/shuttle coordinates and stroke timelines.
- [x] **CV-03**: Frontend Video Analysis UI in `SettingsDrawer` / modal supporting clip upload progress, polling status, and loading extracted rally timelines onto the 2D tactical court board.

### Personalized Drills & v2.0 Verification (DRILL / EVAL2)

- [x] **DRILL-01**: Local-first (`localStorage`/`IndexedDB`) rally weakness profiler aggregating 10-stroke × 9-zone tactical gaps without cloud dependency.
- [x] **DRILL-02**: Offline multi-week on-court drill generator creating progressive 2–4 week training plans integrated with Shadow/Multi-Shuttle Drill Mode and `AUDIO-01` cues.
- [x] **EVAL2-01**: Automated test suite (`pytest` + `vitest` + `tsc` + `<= 200KB` main-shell gzipped gate) covering homography math, kinematic ONNX parity, audio fallback, chunked CV API, and drill generation.

## Future / v2.1+ Deferred

- **DOUBLES-01**: Tactical modeling and 4-player court formations for men's, women's, and mixed doubles (deferred to `v2.1`).

## Traceability

| Requirement | Phase | Status |
|-------------|-------|--------|
| CAM-01 | Phase 9 | Complete |
| CAM-04 | Phase 9 | Complete |
| CAM-02 | Phase 10 | Complete |
| CAM-03 | Phase 10 | Complete |
| AUDIO-01 | Phase 11 | Complete |
| AUDIO-02 | Phase 11 | Complete |
| AUDIO-03 | Phase 11 | Complete |
| CV-01 | Phase 12 | Complete |
| CV-02 | Phase 12 | Complete |
| CV-03 | Phase 12 | Complete |
| DRILL-01 | Phase 13 | Complete |
| DRILL-02 | Phase 13 | Complete |
| EVAL2-01 | Phase 13 | Complete |

**Coverage:**
- v2.0 requirements: 13 total
- Mapped to phases: 13
- Unmapped: 0 ✓

---
*Requirements defined: 2026-11-17 for Milestone v2.0*
