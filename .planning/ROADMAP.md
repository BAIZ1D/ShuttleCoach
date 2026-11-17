# Roadmap: ShuttleCoach SEA

## Milestones

- ✅ **v1.0 MVP** — Phases 1-8 (shipped 2026-11-17)
- 🚧 **v2.0 Perception, Audio & Drills** — Phases 9-13 (in progress)

## Phases

<details>
<summary>✅ v1.0 MVP (Phases 1-8) — SHIPPED 2026-11-17</summary>

- [x] Phase 1: Software Engineering Specification & Architecture Diagrams (3/3 plans) — completed 2026-11-12
- [x] Phase 2: Regional Data Extraction & Preprocessing Pipeline (3/3 plans) — completed 2026-11-12
- [x] Phase 3: Tactical ML Model Development & Evaluation (3/3 plans) — completed 2026-11-13
- [x] Phase 4: Model Optimization & ONNX Export (2/2 plans) — completed 2026-11-13
- [x] Phase 5: Interactive Tactical Court Board & PWA UI (3/3 plans) — completed 2026-11-17
- [x] Phase 6: In-Browser ONNX Web Integration & Offline Caching (2/2 plans) — completed 2026-11-17
- [x] Phase 7: Dual-Tier Backend API & Video Upload Staging (2/2 plans) — completed 2026-11-17
- [x] Phase 8: System Verification, UAT & UN SDG Impact Report (2/2 plans) — completed 2026-11-17

</details>

## Current Milestone: v2.0 Perception, Audio & Drills

**Goal:** Extend ShuttleCoach SEA with live on-device camera perception for Singles (4-point DLT homography, MediaPipe PoseLandmarker Lite ankle/wrist projection, Kalman shuttle hit detection, and `< 0.5 MB` kinematic shot classification), multilingual voice coaching cues (`EN`/`ID`/`MS`/`TH`), server-side chunked video clip analysis, and offline personalized on-court drill generation.

- [x] **Phase 9: 4-Point DLT Homography & Kinematic Shot Classifier** - Pure TypeScript 8x8 DLT court calibration UI and `< 0.5 MB` ONNX kinematic incoming-shot classifier (`CAM-01`, `CAM-04`) (completed 2026-11-17)
- [x] **Phase 10: On-Device Live Perception Engine & 2D Radar** - Lazy-loaded MediaPipe PoseLandmarker Lite tracking, 3-frame + Kalman hit-inflection detection, and live 2D court radar (`CAM-02`, `CAM-03`) (completed 2026-11-17)
- [x] **Phase 11: Voice-Assisted Coaching Cues (TTS)** - Multilingual (`EN`/`ID`/`MS`/`TH`) Web Speech API callouts with iOS gesture unlock, 1.5s–2.0s cooldown, and visual/haptic fallback (`AUDIO-01`, `AUDIO-02`, `AUDIO-03`) (completed 2026-11-17)
- [x] **Phase 12: Server-Side Video Clip Analysis** - Disk-chunked FastAPI MP4 upload endpoints, bounded-memory CV worker, and frontend clip upload & rally timeline viewer (`CV-01`, `CV-02`, `CV-03`) (completed 2026-11-17)
- [x] **Phase 13: Personalized Drill Generator & v2.0 Verification** - Local-first 10-stroke x 9-zone weakness profiler, multi-week drill planner integrated with Drill Mode, and full v2.0 test/bundle gate (`DRILL-01`, `DRILL-02`, `EVAL2-01`) (completed 2026-11-17)

## Phase Details

### Phase 9: 4-Point DLT Homography & Kinematic Shot Classifier
**Goal**: Coaches and players can calibrate any camera angle to official BWF singles court meters via 4 tapped corners and classify incoming shots from shuttle flight kinematics with a `< 0.5 MB` offline ONNX model.
**Depends on**: Phase 8 (v1.0 shipped tactical ONNX bundle and court coordinate schema)
**Requirements**: CAM-01, CAM-04
**Success Criteria** (what must be TRUE):
  1. User can tap 4 singles court corners on a camera/calibration frame and solve a 3x3 DLT homography matrix in pure TypeScript (0 KB OpenCV.js) mapping pixels to official BWF singles meters (`[0, 5.18m] x [0, 13.40m]`), rejecting degenerate or high-reprojection-error calibrations.
  2. Kinematic ONNX incoming-shot classifier (`< 0.5 MB`) predicts the 10 core BWF stroke classes from trajectory physics and wrist-contact height proxy with verified Python-vs-ONNX numerical parity.
  3. Total client ONNX bundle size remains well within the `10.0 MB` manifest budget (`<= 4.4 MB` combined) and executes in-browser without blocking the main thread.
**Plans**: TBD
**UI hint**: yes

### Phase 10: On-Device Live Perception Engine & 2D Radar
**Goal**: Players can point a smartphone camera at a singles court to track both players' ankles/wrists and shuttle hit inflections in real time on a live 2D court radar while keeping the initial PWA shell under `200 KB` gzipped.
**Depends on**: Phase 9
**Requirements**: CAM-02, CAM-03
**Success Criteria** (what must be TRUE):
  1. User can launch Live Singles (`numPoses: 2`) or Drill (`numPoses: 1`) camera mode with lazy-loaded, self-hosted `@mediapipe/tasks-vision` `PoseLandmarker` Lite (`runningMode: "VIDEO"`) while the initial PWA main shell stays `<= 200 KB` gzipped.
  2. 3-frame temporal differencing + 2D Kalman shuttle tracker detects vertical velocity-inflection hit events inside the calibrated court ROI and triggers `OnnxTacticalPredictor` strictly at ~1–2 Hz on discrete opponent hits.
  3. Live 2D court radar renders projected player positions, detected incoming stroke, and recommended tactical counter-shot/landing zone at mobile-usable frame rates without thermal/memory lockups.
**Plans**: TBD
**UI hint**: yes

### Phase 11: Voice-Assisted Coaching Cues (TTS)
**Goal**: Players practicing on-court with earbuds or a phone speaker receive concise, non-blocking tactical voice cues in `EN`, `ID`, `MS`, or `TH`, with automatic visual/haptic fallback on offline devices missing native voice packs.
**Depends on**: Phase 10
**Requirements**: AUDIO-01, AUDIO-02, AUDIO-03
**Success Criteria** (what must be TRUE):
  1. User can unlock audio via an explicit gesture button (iOS Safari compatible) and hear 2–4 word tactical callouts in `EN`, `ID`, `MS`, or `TH` via `window.speechSynthesis` with queue flushing (`cancel()` before `speak()`).
  2. Audio engine enforces a 1.5s–2.0s cooldown between cues so rapid rally exchanges never cause overlapping or delayed speech pileups.
  3. Devices lacking offline `localService` TTS voices for the selected language automatically fall back to high-contrast visual flash + `navigator.vibrate` haptic cues (and optional micro-audio tone) without errors.
**Plans**: TBD
**UI hint**: yes

### Phase 12: Server-Side Video Clip Analysis
**Goal**: Players and school coaches can upload recorded singles match clips (`<= 50 MB` MP4/H.264) in disk-backed chunks, process them asynchronously on the FastAPI server within M1 8GB RAM bounds, and inspect extracted rally timelines on the 2D tactical court board.
**Depends on**: Phase 9
**Requirements**: CV-01, CV-02, CV-03
**Success Criteria** (what must be TRUE):
  1. FastAPI backend accepts chunked uploads (`PUT /api/v1/video/upload-session/{id}/chunks/{idx}`, `POST .../finalize`, `GET .../sessions/{id}`), streams bytes directly to disk, and enforces MP4/H.264 `<= 50 MB` limits.
  2. Asynchronous `BackgroundTasks` CV worker streams frames via `cv2.VideoCapture` from disk path only (avoiding closed `UploadFile` and full-video RAM buffering on M1 8GB) to output player/shuttle coordinates and stroke timelines.
  3. User can upload a clip from `SettingsDrawer` / modal, monitor chunked upload and job polling progress, and load the extracted rally timeline directly onto the interactive 2D tactical court board.
**Plans**: TBD
**UI hint**: yes

### Phase 13: Personalized Drill Generator & v2.0 Verification
**Goal**: Players receive offline multi-week on-court training plans tailored to their logged 10-stroke x 9-zone tactical weaknesses, integrated with Drill Mode and audio cues, and backed by a full automated v2.0 verification suite.
**Depends on**: Phase 11, Phase 12
**Requirements**: DRILL-01, DRILL-02, EVAL2-01
**Success Criteria** (what must be TRUE):
  1. Local-first profiler (`localStorage`/`IndexedDB`) aggregates rally telemetry from Live Mode, Interactive Board, and imported `CV-01` timelines into a 10-stroke x 9-zone weakness matrix completely offline.
  2. User can generate a progressive 2–4 week personalized drill plan targeting their top tactical gaps and launch drills directly in Shadow/Multi-Shuttle Drill Mode with `AUDIO-01` cues.
  3. Full automated verification suite (`pytest`, `vitest`, `tsc --noEmit`, and `<= 200 KB` gzipped main-shell bundle check) passes covering homography math, kinematic ONNX parity, audio fallback, chunked CV API, and drill generation.
**Plans**: TBD
**UI hint**: yes

## Progress

| Phase | Milestone | Plans Complete | Status | Completed |
|-------|-----------|----------------|--------|-----------|
| 1. Software Engineering Specification & Architecture Diagrams | v1.0 | 3/3 | Complete | 2026-11-12 |
| 2. Regional Data Extraction & Preprocessing Pipeline | v1.0 | 3/3 | Complete | 2026-11-12 |
| 3. Tactical ML Model Development & Evaluation | v1.0 | 3/3 | Complete | 2026-11-13 |
| 4. Model Optimization & ONNX Export | v1.0 | 2/2 | Complete | 2026-11-13 |
| 5. Interactive Tactical Court Board & PWA UI | v1.0 | 3/3 | Complete | 2026-11-17 |
| 6. In-Browser ONNX Web Integration & Offline Caching | v1.0 | 2/2 | Complete | 2026-11-17 |
| 7. Dual-Tier Backend API & Video Upload Staging | v1.0 | 2/2 | Complete | 2026-11-17 |
| 8. System Verification, UAT & UN SDG Impact Report | v1.0 | 2/2 | Complete | 2026-11-17 |
| 9. 4-Point DLT Homography & Kinematic Shot Classifier | v2.0 | 2/2 | Complete    | 2026-11-17 |
| 10. On-Device Live Perception Engine & 2D Radar | v2.0 | 2/2 | Complete    | 2026-11-17 |
| 11. Voice-Assisted Coaching Cues (TTS) | v2.0 | 1/1 | Complete   | 2026-11-17 |
| 12. Server-Side Video Clip Analysis | v2.0 | 1/2 | Complete    | 2026-11-17 |
| 13. Personalized Drill Generator & v2.0 Verification | v2.0 | 0/2 | Complete    | 2026-11-17 |
