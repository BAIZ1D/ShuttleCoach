# Roadmap: ShuttleCoach SEA

## Milestones

- ✅ **v1.0 MVP** — Phases 1-8 (shipped 2026-11-17)
- ✅ **v2.0 Perception, Audio & Drills** — Phases 9-13 (shipped 2026-11-17)
- 🚧 **v2.1 Mobile UX Overhaul, Visual Redesign & Reliability** — Phases 14-18 (in progress)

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

<details>
<summary>✅ v2.0 Perception, Audio & Drills (Phases 9-13) — SHIPPED 2026-11-17</summary>

- [x] Phase 9: 4-Point DLT Homography & Kinematic Shot Classifier (2/2 plans) — completed 2026-11-17
- [x] Phase 10: On-Device Live Perception Engine & 2D Radar (2/2 plans) — completed 2026-11-17
- [x] Phase 11: Voice-Assisted Coaching Cues (TTS) (1/1 plan) — completed 2026-11-17
- [x] Phase 12: Server-Side Video Clip Analysis (2/2 plans) — completed 2026-11-17
- [x] Phase 13: Personalized Drill Generator & v2.0 Verification (2/2 plans) — completed 2026-11-17

</details>

### 🚧 v2.1 Mobile UX Overhaul, Visual Redesign & Reliability (In Progress)

**Milestone Goal:** Audit and resolve all existing UI/state conflicts, eliminate mobile screen clipping across 360px–428px+ devices, redesign ShuttleCoach SEA with an authentic BWF Tournament Court aesthetic and plain-language visual coaching (incoming + numbered/percentage return arrows), decouple Live Camera and Video Analysis into a persistent collapsible dock, and establish automated multi-viewport + real-device validation.

- [x] **Phase 14: Codebase Reliability Fixes & Zero-Clipping Mobile Shell** — Resolve stroke-mapping, coordinate-sync, and 60Hz storage bugs; replace competing fixed overlays with a safe-area-aware 4-row `100dvh` mobile shell free of clipping and mobile browser traps. (completed 2026-11-20)
- [x] **Phase 15: Authentic BWF Tournament Court & Visual Redesign** — Redesign the tactical SVG court to an authentic BWF emerald/teal tournament mat with crisp regulation lines, realistic net band, high-contrast coaching chrome, and 9 clearly labeled tactical zones. (completed 2026-12-04)
- [x] **Phase 16: Intuitive Shot Visualization & Plain-Language Localized UX** — Add a distinct incoming shot arrow, numbered (`#1`/`#2`/`#3`) return arrows with tappable win-percentage pill badges, and a zero-dependency 4-language plain-language dictionary replacing all technical jargon. (completed 2026-12-04)
- [x] **Phase 17: Persistent Collapsible Split / Mini-Player Media Dock** — Lift Live Camera and Video Analysis into a lazy-mounted collapsible dock that preserves active camera streams, calibration, and video timelines while updating the tactical court live. (completed 2026-12-08)
- [x] **Phase 18: Automated Multi-Viewport Playwright Suite & Real-Device Validation** — Add multi-viewport Playwright overflow/clipping and E2E dock-persistence tests, enforce the `<= 200 KB` gzipped main-shell guardrail, and document the real-device grassroots QA protocol. (completed 2026-12-08)
- [x] **Phase 19: Inline Quick Shot Selector, Video Upload Wi-Fi Fix & Low-Angle CV Projection** — Add fast one-tap inline incoming shot selection on the main screen, fix false Wi-Fi-unavailable errors in `tier2Client.ts` video uploads, fix head-height/low-angle server-side video CV court projection near the net, and resolve the 2 non-blocking Phase 18 review warnings. (completed 2026-12-08)

## Phase Details

### Phase 14: Codebase Reliability Fixes & Zero-Clipping Mobile Shell

**Goal**: Users on budget 360px–428px smartphones experience a stable, zero-clipping 4-row viewport layout with accurate drill stroke cues, atomic player/shuttle coordinate updates, and zero iOS/Android interaction traps.
**Depends on**: Phase 13 (v2.0 shipped)
**Requirements**: `FIX-01`, `FIX-02`, `FIX-03`, `FIX-04`, `LAY-01`, `LAY-02`, `LAY-03`
**Success Criteria** (what must be TRUE):

  1. Every generated drill cue and spoken audio callout matches the exact stroke IDs in `policy_config.json` (`0=smash`, `3=drive`, `4=net shot`, etc.), and dragging players or shuttles at 60Hz updates the board smoothly without spamming `localStorage` (`>= 600 ms` debounce) or overwriting player and shuttle coordinates.
  2. Opening the app on `360×640` through `428×926` viewports with simulated iOS safe-area insets renders all 4 shell rows (Header Bar, Media Dock slot, Court Stage, Coaching Bar) inside `100dvh` with zero horizontal scrolling, zero vertical clipping behind notch/home indicator, and zero duplicate `"Change Shot"`, leaked `AUDIO-01`, or `"Test v2 Staging Handshake"` controls.
  3. Opening the shot selector, `CourtCalibrationModal`, `SettingsDrawer` score steppers, and `AudioCueBanner` on a `360px`-wide screen keeps every button and label fully visible inside the viewport, with `AudioCueBanner` always layered above dock/chrome.
  4. Interacting with `<select>` controls on mobile never triggers iOS Safari auto-zoom (`16px` font size, `user-scalable=no` removed), and scrolling inside `CoachingPeekBar` never accidentally collapses the sheet because swipe gestures are restricted to its drag handle.

**Plans**: TBD

### Phase 15: Authentic BWF Tournament Court & Visual Redesign

**Goal**: Players and school coaches see an authentic, outdoor-legible BWF Tournament Court with 9 clearly delineated tactical zones and clean broadcast-inspired coaching chrome instead of generic dark-neon AI styling.
**Depends on**: Phase 14
**Requirements**: `COURT-01`, `COURT-02`
**Success Criteria** (what must be TRUE):

  1. The tactical court SVG renders an authentic BWF emerald/teal tournament mat with crisp white regulation singles/doubles lines, subtly dimmed doubles alleys, a realistic net band, and cohesive slate/warm-neutral coaching chrome across both Green and Dark themes.
  2. The singles court is visibly divided into 9 clearly bounded tactical zones (Front / Mid / Back × Left / Center / Right) with unobtrusive, high-contrast plain-language zone labels that remain legible without obscuring player or shuttle pucks.
  3. Both the court mat and coaching chrome maintain crisp contrast and alignment when the `flex-1 min-h-0` court stage resizes across mobile portrait heights.

**Plans**: TBD

### Phase 16: Intuitive Shot Visualization & Plain-Language Localized UX

**Goal**: Any grassroots player or coach can immediately read what incoming shot arrived, compare the Top-3 numbered return options with win percentages directly on the court, and understand every label in plain `EN`, `ID`, `MS`, or `TH` language.
**Depends on**: Phase 15
**Requirements**: `UX-01`, `UX-02`, `UX-03`
**Success Criteria** (what must be TRUE):

  1. The court displays a visually distinct incoming shot arrow from Opponent to Shuttle with a clear stroke label so users immediately see what shot came over the net.
  2. All 3 predicted return options render numbered (`#1`, `#2`, `#3`) trajectory arrows with arrowheads, landing target rings, and compact tappable pill badges showing win probability `%` + shot name; tapping any badge highlights that option and synchronizes with the coaching bar.
  3. Switching across all 4 languages (`EN`, `ID`, `MS`, `TH`) replaces every cryptic acronym and engineering string (`DLT homography`, `TTS`, `Tier-2`, `PII`, `Acting Score`, `Ball Round`, raw `INA`/`MAS`/`THA` codes, `(v2 Preview)`) with plain, intuitive coaching terms from a zero-dependency local dictionary.

**Plans**: TBD

### Phase 17: Persistent Collapsible Split / Mini-Player Media Dock

**Goal**: Users can run Live Camera tracking or Video Analysis inside a collapsible top split/mini-player dock that stays alive when minimized and updates the tactical court underneath in real time while preserving the `<= 200 KB` gzipped main shell.
**Depends on**: Phase 14, Phase 16
**Requirements**: `DOCK-01`, `DOCK-02`, `DOCK-03`
**Success Criteria** (what must be TRUE):

  1. Live Camera and Video Analysis state live in a lazy-mounted `PersistentMediaDockHost` controlled by `useMediaDockController`, keeping the initial production main-shell bundle `<= 200 KB` gzipped.
  2. Minimizing Live Camera collapses the top split into a compact mini-player dock while keeping a single persistent `<video playsInline muted>` node active so pose/shuttle tracking, calibration, and live court updates continue uninterrupted until the user taps Stop.
  3. Loading a shot from Video Analysis collapses the dock into a compact `< Prev | Shot N/M | Next >` rally stepper bar that preserves the full extracted timeline and updates the tactical court live on every step without reopening a blocking modal.

**Plans**: TBD

### Phase 18: Automated Multi-Viewport Playwright Suite & Real-Device Validation

**Goal**: Mobile layout integrity, dock persistence, jargon removal, and bundle budgets are enforced by automated multi-viewport Playwright tests and paired with a practical physical-device QA protocol for rural Android and iOS phones.
**Depends on**: Phase 17
**Requirements**: `QA-01`, `QA-02`, `QA-03`
**Success Criteria** (what must be TRUE):

  1. Running the Playwright test suite against the built PWA (`vite preview`) passes across `360×640`, `375×667`, `390×844`, and `428×926` viewports (with simulated safe-area insets and all 4 languages `EN`/`ID`/`MS`/`TH`), mathematically asserting zero horizontal overflow, zero element clipping, and non-overlapping touch targets.
  2. Automated Playwright E2E tests pass for Live Camera dock minimize/expand persistence (using Chromium fake media stream), Video Analysis rally stepper persistence, and zero leaked jargon strings, while existing Vitest unit tests remain isolated (`e2e/**` excluded) and 100% green.
  3. The production build passes the `<= 200 KB` gzipped main-shell bundle check and includes a repeatable Real-Device Grassroots QA Protocol covering LAN Vite/HTTPS phone testing, iOS Safari + Android Chrome checklists, offline airplane-mode verification, and outdoor glare readability.

**Plans**: TBD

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
| 9. 4-Point DLT Homography & Kinematic Shot Classifier | v2.0 | 2/2 | Complete | 2026-11-17 |
| 10. On-Device Live Perception Engine & 2D Radar | v2.0 | 2/2 | Complete | 2026-11-17 |
| 11. Voice-Assisted Coaching Cues (TTS) | v2.0 | 1/1 | Complete | 2026-11-17 |
| 12. Server-Side Video Clip Analysis | v2.0 | 2/2 | Complete | 2026-11-17 |
| 13. Personalized Drill Generator & v2.0 Verification | v2.0 | 2/2 | Complete | 2026-11-17 |
| 14. Codebase Reliability Fixes & Zero-Clipping Mobile Shell | v2.1 | 3/3 | Complete    | 2026-11-20 |
| 15. Authentic BWF Tournament Court & Visual Redesign | v2.1 | 4/4 | Complete    | 2026-12-04 |
| 16. Intuitive Shot Visualization & Plain-Language Localized UX | v2.1 | 5/5 | Complete   | 2026-12-04 |
| 17. Persistent Collapsible Split / Mini-Player Media Dock | v2.1 | 3/3 | Complete    | 2026-12-08 |
| 18. Automated Multi-Viewport Playwright Suite & Real-Device Validation | v2.1 | 3/3 | Complete    | 2026-12-08 |
| 19. Inline Quick Shot Selector, Video Upload Wi-Fi Fix & Low-Angle CV Projection | v2.1 | 4/4 | Complete    | 2026-12-08 |

### Phase 19: Inline Quick Shot Selector, Video Upload Wi-Fi Fix & Low-Angle CV Projection

**Goal:** Deliver the deferred live-match UX and video-analysis fixes before closing v2.1: one-tap inline incoming shot selection on the main court screen, reliable online video upload detection in `tier2Client.ts`, accurate court projection for head-height/low-angle match videos in the server CV pipeline, plus the 2 minor Phase 18 review fixes.
**Depends on:** Phase 18
**Requirements**: `UX-19-01`, `CV-19-01`, `CV-19-02`, `QA-19-01`
**Success Criteria** (what must be TRUE):

  1. Players and coaches can select the incoming shot with a single thumb-tap directly on the main court screen without opening/closing `RadialStrokeWheel`, while keeping zero overflow/clipping across all 256 Full Cartesian Playwright layout states and `<= 200 KB` gzipped main-shell budget.
  2. Uploading a match video in `VideoAnalysisDock` when online succeeds against a reachable FastAPI backend (or reports the exact actionable backend-unreachable error rather than falsely claiming Wi-Fi is unavailable).
  3. Server-side video CV analysis on head-height / low-angle match footage projects players across the full court depth (front, mid, and back court) instead of collapsing both players near the net.
  4. The 2 advisory warnings from `18-REVIEW.md` (`check-bundle-budget.mjs` `modulepreload`/empty-entry guard and `max-h-full` in `CourtCalibrationModal` & `DrillPlanModal`) are resolved and all Vitest + Playwright + pytest suites pass.

**Plans:** 4/4 plans complete

Plans:
- [x] TBD (run /gsd-plan-phase 19 to break down) (completed 2026-12-08)

### Phase 20: GitHub Repository Hygiene, PWA GitHub Pages Deployment & Cloud Backend Hosting

**Goal:** [To be planned]
**Requirements**: TBD
**Depends on:** Phase 19
**Plans:** 0 plans

Plans:
- [ ] TBD (run /gsd-plan-phase 20 to break down)
