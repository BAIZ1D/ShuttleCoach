# Requirements: ShuttleCoach SEA — Milestone v2.1 (Mobile UX Overhaul, Visual Redesign & Reliability)

**Defined:** 2026-11-20
**Core Value:** Deliver instant, high-accuracy tactical shot and landing zone recommendations that maximize point-winning probability directly on grassroots smartphones, functioning completely offline without expensive coaching staff or cloud computing overhead.

## v2.1 Requirements

Requirements for Milestone v2.1. Each maps to exactly one roadmap phase (Phases 14–18).

### Audit & Core Reliability (`FIX`)

- [ ] **FIX-01**: Fix `drillGenerator.ts` stroke-code mapping mismatch so every drill cue and audio callout matches `policy_config.json` stroke IDs (`0=smash`, `3=drive`, `4=net shot`, etc.)
- [ ] **FIX-02**: Fix `useLivePerception` and `App.tsx` coordinate sync so player court position and shuttle landing position are updated atomically without overwriting each other, and throttle continuous drill pose emissions (`>= 150 ms` / `0.12 m`)
- [ ] **FIX-03**: Debounce `recordWeakness()` `localStorage` writes (`>= 600 ms`) during player/shuttle dragging so 60Hz pointer drags never spam storage or skew weakness profiles
- [ ] **FIX-04**: Remove duplicate `"Change Shot"` controls, leaked internal IDs (`AUDIO-01`), and developer-only controls (`Test v2 Staging Handshake`) from the user interface

### Zero-Clipping Mobile Layout (`LAY`)

- [ ] **LAY-01**: Replace competing `position: fixed` overlays with a 4-row `h-[100dvh]` flex-column viewport shell (Header Bar → Persistent Media Dock → Auto-Sizing Court Stage → Coaching Bar) with `env(safe-area-inset-*)` padding so nothing clips behind iOS Dynamic Island, notch, or home indicator
- [ ] **LAY-02**: Make the shot selector (`RadialStrokeWheel` / compact grid sheet), `CourtCalibrationModal`, `SettingsDrawer` score steppers, and `AudioCueBanner` fully responsive with zero horizontal or vertical clipping across `360×640` to `428×926` viewports
- [ ] **LAY-03**: Eliminate mobile browser interaction traps: use `16px` (`text-base`) on `<select>` controls to prevent iOS auto-zoom, remove `user-scalable=no` from `index.html`, restrict `CoachingPeekBar` swipe gestures to its drag handle, and enforce a clean z-index hierarchy (`AudioCueBanner` always visible above dock/chrome)

### BWF Tournament Court & Visual Redesign (`COURT`)

- [ ] **COURT-01**: Redesign the tactical court SVG to an authentic BWF Tournament Court aesthetic — rich emerald/teal mat, crisp regulation white lines, subtle doubles-alley dimming, realistic net band, and high-contrast slate/warm-neutral coaching chrome (replacing generic AI dark-neon styling)
- [ ] **COURT-02**: Divide the singles court into 9 clearly delineated tactical zones (Front / Mid / Back × Left / Center / Right) with crisp boundary guides and legible, unobtrusive plain-language zone labels

### Intuitive Shot Arrows & Plain-Language UX (`UX`)

- [ ] **UX-01**: Render a distinct **incoming shot arrow** (Opponent → Shuttle) with a clear stroke label so players immediately see what shot came over the net
- [ ] **UX-02**: Render **numbered (`#1`, `#2`, `#3`) predicted return arrows** with arrowheads on all 3 options, clear landing target rings, and compact tappable percentage pill badges (win probability % + shot name) synchronized with the coaching bar
- [ ] **UX-03**: Replace all cryptic acronyms and developer jargon (`DLT homography`, `TTS`, `Tier-2`, `PII`, `Acting Score`, `Ball Round`, raw `INA`/`MAS`/`THA` codes, `(v2 Preview)`) with plain, intuitive coaching language localized across all 4 languages (`EN`, `ID`, `MS`, `TH`) via a lightweight zero-dependency dictionary

### Persistent Collapsible Media Dock (`DOCK`)

- [x] **DOCK-01**: Lift Live Camera (`useLivePerception`) and Video Analysis (`useVideoAnalysis`) state into a lazy-mounted `PersistentMediaDockHost` controlled by a lightweight `useMediaDockController` (`<= 200 KB` gzipped main shell preserved)
- [x] **DOCK-02**: Run Live Camera in a collapsible top split / mini-player dock keeping a single persistent `<video playsInline muted>` node so minimizing the camera keeps tracking and updating the live tactical court underneath without dropping the stream or calibration
- [x] **DOCK-03**: Run Video Analysis in the collapsible dock so tapping a shot or `"Load onto Court"` collapses into a compact `< Prev | Shot N/M | Next >` rally stepper bar that preserves the full extracted timeline and updates the court live

### Automated & Real-Device Validation (`QA`)

- [x] **QA-01**: Add a Playwright multi-viewport automated test suite (`360×640`, `375×667`, `390×844`, `428×926`, plus simulated safe-area insets and all 4 languages) asserting zero horizontal overflow, zero element clipping, and non-overlapping touch targets
- [x] **QA-02**: Add automated Playwright E2E tests verifying Live Camera dock minimize/expand persistence (with fake media stream), Video Analysis timeline stepper persistence, and zero leaked jargon strings, while keeping Vitest unit tests isolated and green
- [x] **QA-03**: Provide a practical Real-Device Grassroots QA Protocol (LAN phone testing over Vite/HTTPS, iOS Safari + Android Chrome checklist, offline airplane-mode & glare readability checks) and enforce the `<= 200 KB` gzipped main-shell bundle guardrail

## Future Requirements (Deferred to v2.2+)

- **DOUBLES-01**: Doubles match tactical modeling (4-player court positions, rotation zones, and doubles shuttle trajectories)

## Out of Scope

| Feature | Reason |
|---------|--------|
| 3D tilted court perspective | Distorts touch coordinate accuracy and adds WebGL/bundle overhead on budget phones |
| Free-floating draggable PiP overlay | Conflicts with `useCourtPointers` touch dragging on 360px phone screens |
| Heavy runtime UI/i18n/animation libraries (`framer-motion`, `i18next`, `vaul`, `d3`) | Violates `<= 200 KB` gzipped main-shell offline PWA budget |
| Native iOS/Android App Store binaries | PWA eliminates installation friction and storage barriers for rural grassroots users |

## Traceability

Which phases cover which requirements. Populated during roadmap creation.

| Requirement | Phase | Status |
|-------------|-------|--------|
| FIX-01 | Phase 14 | Pending |
| FIX-02 | Phase 14 | Pending |
| FIX-03 | Phase 14 | Pending |
| FIX-04 | Phase 14 | Pending |
| LAY-01 | Phase 14 | Pending |
| LAY-02 | Phase 14 | Pending |
| LAY-03 | Phase 14 | Pending |
| COURT-01 | Phase 15 | Pending |
| COURT-02 | Phase 15 | Pending |
| UX-01 | Phase 16 | Pending |
| UX-02 | Phase 16 | Pending |
| UX-03 | Phase 16 | Pending |
| DOCK-01 | Phase 17 | Complete |
| DOCK-02 | Phase 17 | Complete |
| DOCK-03 | Phase 17 | Complete |
| QA-01 | Phase 18 | Complete |
| QA-02 | Phase 18 | Complete |
| QA-03 | Phase 18 | Complete |

**Coverage:**
- v2.1 requirements: 18 total
- Mapped to phases: 18
- Unmapped: 0

---
*Requirements defined: 2026-11-20*
*Last updated: 2026-11-20 after Milestone v2.1 roadmap creation*
