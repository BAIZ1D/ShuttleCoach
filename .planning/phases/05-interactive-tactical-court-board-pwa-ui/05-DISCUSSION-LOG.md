# Phase 5: Interactive Tactical Court Board & PWA UI - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md — this log preserves the alternatives considered.

**Date:** 2026-11-13
**Phase:** 05-interactive-tactical-court-board-pwa-ui
**Areas discussed:** Mobile layout & court theme, Touch markers & input controls, Tactical overlay & Top-3 arrows, Coaching card & Phase 5 mock engine

---

## Mobile layout & court theme

| Option | Description | Selected |
|--------|-------------|----------|
| Sticky court + compact bottom card | Court stays visible in top ~55% of viewport with coaching card & quick controls anchored below, expandable for details | |
| Vertical scroll stack | Top header, full-aspect court, coaching card, and controls stacked vertically with page scroll | |
| Full-screen court + floating FABs | Court fills 90%+ of screen with floating action buttons and slide-up drawer | ✓ |

**User's choice:** Full-screen court + floating FABs — Court fills 90%+ of screen with floating action buttons and slide-up drawer

| Option | Description | Selected |
|--------|-------------|----------|
| Classic BWF tournament green | Deep emerald court (#1B6B3A) with crisp white lines and dark slate surround | |
| Dark tactical slate | Deep charcoal court (#0F172A) with neon emerald/cyan lines | |
| Theme toggle (BWF Green default + High-Contrast Dark) | Default to BWF tournament green with a quick header toggle for dark mode | ✓ |

**User's choice:** Theme toggle (BWF Green default + High-Contrast Dark) — Default to BWF tournament green with a quick header toggle for dark mode

| Option | Description | Selected |
|--------|-------------|----------|
| Singles lines + faint doubles tramlines | Highlight official singles boundary (5.18m × 13.4m) in bright white, with subtle dashed/dimmed outer doubles tramlines inside the 1.0m run-off buffer | ✓ |
| Pure singles court only | Render strictly the 5.18m × 13.4m singles lines and service boxes inside the 1.0m run-off surround | |
| You decide | Choose the cleanest SVG geometry for 360px–428px viewports | |

**User's choice:** (Recommended) Singles lines + faint doubles tramlines

| Option | Description | Selected |
|--------|-------------|----------|
| Minimal floating pill bar | App badge, Persona selector pill, Language switcher, and Theme toggle | |
| Ultra-minimal (Persona + Menu only) | Only Persona pill and hamburger/settings button in top corners, keeping 100% of top margin clear | ✓ |
| Standard solid top bar | Fixed 48px header with title, persona, language, and theme toggle | |

**User's choice:** Ultra-minimal (Persona + Menu only) — Only Persona pill and hamburger/settings button in top corners, keeping 100% of top margin clear

---

## Touch markers & input controls

| Option | Description | Selected |
|--------|-------------|----------|
| Direct drag + tap-in-half | Drag either puck anywhere in its legal half (near/far), or tap on a half to snap that player's puck there immediately | ✓ |
| Mode-pill tap placement | Select active marker pill ('Me' / 'Opponent' / 'Shuttle') then tap court to place | |
| Drag-only pucks | Users drag the 48x48px player pucks directly with finger touch | |

**User's choice:** Direct drag + tap-in-half with multi-touch support
**Notes:** User specifically requested multi-touch support so coaches can position player and opponent pucks rapidly at the same time.

| Option | Description | Selected |
|--------|-------------|----------|
| Auto-sync to My Position + optional Shuttle puck | By default, incoming shuttle lands at 'My Position' (zero extra taps), with a toggleable/draggable shuttle marker for stretched/out-of-position shots | ✓ |
| Always show 3rd Shuttle puck | Always render a draggable shuttlecock marker on near court separate from 'My Position' | |
| Always sync to My Position | Incoming landing always equals 'My Position' (simplest 2-puck court) | |

**User's choice:** (Recommended) Auto-sync to My Position + optional Shuttle puck

| Option | Description | Selected |
|--------|-------------|----------|
| Floating stroke FAB → bottom grid sheet | Tapping the incoming-stroke FAB opens a 2-column touch grid of the 10 core BWF strokes + 'Serve Start' | |
| Horizontal scrollable chip bar | Always-visible compact horizontal chip strip docked near the bottom of the court | |
| Radial/quick wheel on tap | Long-press or tap near-court shuttle to open a radial stroke picker | ✓ |

**User's choice:** Radial/quick wheel on tap — Long-press or tap near-court shuttle to open a radial stroke picker

| Option | Description | Selected |
|--------|-------------|----------|
| Sensible defaults + drawer steppers | Default to 0-0 / Rally (round 3), with +/- steppers for Score, Ball Round (incl. Serve toggle), Language (EN/ID/MS/TH), and Theme inside the top-corner Menu/Settings drawer | ✓ |
| Always-visible mini score pill | Show a compact '0 - 0 • R3' pill on the court edge that opens a quick popover on tap | |
| Omit score/round from UI | Hardcode neutral 0-0 mid-rally defaults in v1 UI | |

**User's choice:** (Recommended) Sensible defaults + drawer steppers

---

## Tactical overlay & Top-3 arrows

| Option | Description | Selected |
|--------|-------------|----------|
| All 3 arrows with focus highlight | Solid thick arrow for the active/selected rank (default Rank 1), plus subtle dashed arrows for Ranks 2 & 3 that become primary when tapped | ✓ |
| Single active arrow only | Show only the currently selected candidate's arrow; switch via Rank 1/2/3 pills | |
| Always show all 3 equally | Render all 3 trajectory arrows at full opacity with numbered badges (1, 2, 3) | |

**User's choice:** (Recommended) All 3 arrows with focus highlight

| Option | Description | Selected |
|--------|-------------|----------|
| Faint 3x3 grid + shaded target cell | Subtle dashed 3x3 zone lines on the far court with the active recommendation's target zone shaded by win-probability color + pulsing target reticle at (x, y) | ✓ |
| Target zone highlight only | Clean far court without 3x3 grid lines; only highlight the active target zone rectangle + target reticle | |
| Full 3x3 heatmap | Shade all 9 zones by relative win-probability score with numeric labels | |

**User's choice:** (Recommended) Faint 3x3 grid + shaded target cell

| Option | Description | Selected |
|--------|-------------|----------|
| Color-coded by win-probability confidence | High win prob (>=60%) = bright gold/emerald, medium (45-59%) = amber, low/recovery (<45%) = coral/orange, with curved Bezier flight path + arrowhead | ✓ |
| Color-coded by tactical intent | Attacking = coral-red, placement/deception = gold, recovery/defense = sky-cyan | |
| Uniform high-contrast gold | Single signature gold arrow (#FACC15) for maximum contrast | |

**User's choice:** (Recommended) Color-coded by win-probability confidence

| Option | Description | Selected |
|--------|-------------|----------|
| T-point recovery ghost + amber margin ring | Show a subtle dashed arrow back to T-point when defensive recovery is triggered, and an amber warning ring on target reticle when near lines | |
| Badges in coaching card only | Keep the court SVG clean and show 'Defensive Recovery' and 'Aggressive Margin' badges inside the coaching card | |
| You decide | Choose the cleanest visual signal without cluttering the 360px court | ✓ |

**User's choice:** You decide

---

## Coaching card & Phase 5 mock engine

| Option | Description | Selected |
|--------|-------------|----------|
| Compact peek bar + swipe-up drawer | Bottom peek bar shows active Rank 1 stroke, win%, and 1-line cue; swipe/tap up expands full Top-3 list, persona delta badge, and metrics | ✓ |
| Floating dismissible card | Compact coaching card floats over the bottom 25% of the court with a collapse/hide toggle button | |
| Split drawer tabs | Bottom drawer has tabs for 'Advice' and 'Alternatives' | |

**User's choice:** (Recommended) Compact peek bar + swipe-up drawer

| Option | Description | Selected |
|--------|-------------|----------|
| English default + instant EN/ID/MS/TH switch | Default to English with instant switching to Indonesian, Malay, and Thai, plus persona delta badge when INA/MAS/THA is active | ✓ |
| Auto-detect browser locale | Detect navigator.language on first load with manual override in settings drawer | |
| Bilingual (Local + English) | Show selected local language cue with small English stroke name subtitle | |

**User's choice:** (Recommended) English default + instant EN/ID/MS/TH switch

| Option | Description | Selected |
|--------|-------------|----------|
| Geometry-aware deterministic mock | Reacts realistically to player/opponent positions, incoming stroke, and INA/MAS/THA boosts from policy_config.json | ✓ |
| Static preset scenarios | Returns fixed canned recommendations for 3-4 preset rally states | |
| You decide | Build a clean ITacticalPredictor interface with a deterministic mock ready for Phase 6 swap | |

**User's choice:** (Recommended) Geometry-aware deterministic mock

| Option | Description | Selected |
|--------|-------------|----------|
| frontend/ directory + Phase 6 status slot | Initialize Vite+React+TS+Tailwind in frontend/ (keeping Python src/ clean), with a subtle 'Demo Engine' status pill in the drawer ready for Phase 6 'Offline Ready' wiring | ✓ |
| Root-level src/web/ | Place Vite frontend inside root alongside Python src/ | |
| You decide | Standardize project layout for Phase 5 & Phase 6/7 integration | |

**User's choice:** (Recommended) frontend/ directory + Phase 6 status slot

---

## The Agent's Discretion

- Cleanest non-cluttering visual signal on the 360px court for `has_margin_warning` and `is_defensive_recovery` (e.g., amber target ring + subtle T-point recovery indicator alongside coaching card badges).

## Deferred Ideas

- **Lightweight On-Device Perception Pipeline (v2 / Future Phase):** 4-step mobile CV pipeline (<15–20 MB total, 30+ FPS on mobile NPU/GPU) combining 4-point manual court calibration (homography $H$), `YOLOv8n-pose` / `MediaPipe Pose Lite` ankle tracking, `TrackNetV3-Lite` / motion frame-differencing shuttle tracking, and a `<0.5 MB` kinematic 1D-CNN / LightGBM incoming-shot classifier with event-driven hit triggering, live 2D radar, and TTS audio cues (`CV-01`, `AUDIO-01`).
