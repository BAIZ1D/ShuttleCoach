# Phase 5: Interactive Tactical Court Board & PWA UI - Context

**Gathered:** 2026-11-13
**Status:** Ready for planning

<domain>
## Phase Boundary

Build the mobile-first, responsive 2D badminton tactical court board PWA in `frontend/` using Vite, React, TypeScript, and Tailwind CSS. The phase delivers:
1. Official BWF singles court SVG (`5.18m × 13.4m`, net at `6.7m`, `1.0m` run-off buffer) with faint doubles tramlines and dual theme support (BWF Tournament Green default + High-Contrast Dark).
2. Full-screen mobile-first layout (`360px–428px` target) with ultra-minimal top corner controls (Persona pill + Menu/Settings drawer), floating action controls, and a compact bottom coaching peek bar + swipe-up drawer.
3. Multi-touch pointer-event court manipulation (`≥48×48px` touch targets) for positioning "My Position" (near court), "Opponent Position" (far court), and an optional "Incoming Shuttle" marker, plus a radial/quick wheel stroke selector for the 10 core BWF strokes + Serve Start.
4. Tactical overlay rendering Top-3 candidate flight trajectory arrows (solid primary + subtle dashed alternatives, color-coded by win-probability confidence), faint 3×3 far-court target grid with shaded landing cell and pulsing reticle, and multilingual youth coaching cues (`en`, `id`, `ms`, `th`) powered by a geometry-aware deterministic `ITacticalPredictor` mock ready for Phase 6 ONNX Web Worker integration.

</domain>

<decisions>
## Implementation Decisions

### Mobile Layout & Court Theme
- **D-01 (Full-Screen Court + Floating FABs & Swipe-Up Drawer):** Court fills 90%+ of the mobile viewport (`360px–428px` zero-overflow), with floating controls and a bottom slide-up coaching drawer so players/coaches have maximum court touch area.
- **D-02 (Dual Court Theme with Toggle):** Default to Classic BWF Tournament Green (`#1B6B3A` with crisp white lines) for authentic court recognition and outdoor readability, with a High-Contrast Dark tactical slate toggle inside the settings drawer.
- **D-03 (Singles Lines + Faint Doubles Tramlines):** Highlight official BWF singles boundaries (`5.18m × 13.4m`, service lines, center line) in bright white, with subtle dashed/dimmed outer doubles tramlines rendered inside the `1.0m` run-off perimeter (`[-1.0m, 6.18m] × [-1.0m, 14.4m]`) for real-court spatial familiarity.
- **D-04 (Ultra-Minimal Top Corners):** Top margin contains only a Persona selector pill (`INA`/`MAS`/`THA`/`Neutral`) in one corner and a Menu/Settings button in the other, keeping the upper court completely unobstructed.

### Touch Markers & Input Controls
- **D-05 (Multi-Touch Direct Drag + Tap-in-Half):** Support both direct dragging of pucks and tapping anywhere inside the respective half-court (near court $y \le 6.60\text{m}$ for "Me", far court $y \ge 6.80\text{m}$ for "Opponent") to snap/move markers, implemented with `PointerEvents` (`pointerId` tracking, `touch-action: none`) for true multi-touch so coaches can position both players simultaneously and rapidly. Minimum `48×48px` touch targets.
- **D-06 (Auto-Synced Shuttle + Optional Draggable Marker):** By default, incoming shuttle landing coordinates auto-sync to "My Position" (zero extra taps for common rallies), with a toggleable/draggable shuttlecock marker on the near court for stretched or out-of-position shots.
- **D-07 (Radial / Quick Wheel Incoming Stroke Selector):** Long-pressing or tapping the near-court shuttle/player trigger opens a radial/quick wheel selector for the 10 core BWF stroke classes (`0..9` from `policy_config.json`) plus `Serve Start` (`10`), with instant state dispatch (and accessible fallback controls in the drawer/keyboard).
- **D-08 (Sensible Match Defaults + Drawer Steppers):** Default to `0–0` score, `ball_round = 3` (open rally), `English` (`en`), and `Neutral` persona; expose `+/-` steppers for Acting/Opponent Score (`0–30`), Ball Round / Serve Start toggle (`ball_round === 1`), Language (`EN`/`ID`/`MS`/`TH`), and Theme inside the top-corner Menu/Settings drawer.

### Tactical Overlay & Top-3 Arrows
- **D-09 (All 3 Trajectory Arrows with Focus Highlight):** Render all Top-3 candidate trajectories simultaneously on the court — solid thick curved Bezier arrow for the active/selected rank (default Rank 1), plus subtle dashed arrows for Ranks 2 & 3 that become the active focus when tapped.
- **D-10 (Faint 3×3 Grid + Shaded Target Cell & Reticle):** Render subtle dashed 3×3 landing zone lines on the far court (`Zones 1–9`), shading the active recommendation's target zone by win-probability confidence with a pulsing target reticle at the snapped `(landing_x_m, landing_y_m)` coordinate.
- **D-11 (Win-Probability Confidence Color-Coding):** Color-code trajectory arrows and target zone highlights by win probability: high (`≥60%`) in bright gold/emerald, medium (`45–59%`) in amber, and low/recovery (`<45%`) in coral/orange.

### Coaching Card & Phase 5 Mock Engine
- **D-12 (Compact Peek Bar + Swipe-Up Coaching Drawer):** Bottom peek bar displays the active candidate's stroke name, win-probability %, and 1-line actionable coaching cue; swiping or tapping up expands the drawer to show all Top-3 candidates, persona differential badge (e.g., `+14% Net Attack under INA`), defensive/margin badges, and classifier/win metrics.
- **D-13 (English Default + Instant EN/ID/MS/TH Switching):** Default to English (`en`) coaching cues from `policy_config.json`, with instant client-side switching to Indonesian (`id`), Malay (`ms`), and Thai (`th`), plus persona differential badges when `INA`, `MAS`, or `THA` is selected.
- **D-14 (Geometry-Aware Deterministic `ITacticalPredictor` Mock):** Build a clean `ITacticalPredictor` TypeScript interface matching `TacticalQuery` / `TacticalRecommendation` (`src/models/schema.py`) backed by a geometry-aware deterministic mock in Phase 5 that reacts realistically to player/opponent positions, incoming stroke, and `INA`/`MAS`/`THA` boosts from `policy_config.json`, enforcing legal court snapping (`[0.10, 5.08] × [6.80, 13.30]`) and near-court invariance.
- **D-15 (Dedicated `frontend/` Vite PWA + Phase 6 Offline Status Slot):** Initialize the Vite + React + TypeScript + Tailwind CSS project inside `frontend/` (keeping Python `src/` clean), including a subtle `"Demo Engine"` status pill in the settings drawer staged for Phase 6's `"Offline Ready"` Workbox/Wasm indicator.

### The Agent's Discretion
- **Defensive Recovery & Margin Warning Court Cues:** Choose the cleanest non-cluttering visual signal on the 360px court for `has_margin_warning` (e.g., subtle amber warning ring on the target reticle) and `is_defensive_recovery` (e.g., subtle dashed T-point recovery marker at `(2.59m, 3.35m)`), paired with explicit badges in the coaching drawer.
- **Component & State Architecture:** Internal React hook/store structure, Tailwind design tokens, SVG coordinate projection helpers (`metersToSvg` / `svgToMeters`), and `vitest` component/geometry test organization inside `frontend/`.

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Project Specifications & Requirements
- `.planning/PROJECT.md` — Project scope, mobile-first PWA goals, and rural SEA constraints.
- `.planning/REQUIREMENTS.md` — `BOARD-01` through `BOARD-05` requirement definitions and acceptance criteria.
- `.planning/ROADMAP.md` — Phase 5 goals, success criteria, and plan breakdown (`05-01`, `05-02`, `05-03`).
- `.planning/STATE.md` — Current project progress and accumulated architectural decisions.
- `.planning/specs/SRS.md` — UI/PWA requirements (`BOARD-01..05`, `NFR-05` ≤200KB initial shell budget, `48×48px` touch targets, Flesch-Kincaid ≤6.0 cues).
- `.planning/specs/DIAGRAMS.md` — System Architecture & Component Interfaces (`ITacticalPredictor`), On-Court Tactile Query Sequence Diagram.

### Data & Policy Contracts (Single Source of Truth)
- `src/models/schema.py` — Authoritative Pydantic v2 contracts (`TacticalQuery`, `CandidateRecommendation`, `TacticalRecommendation`) and court/envelope constants (`MIN_ENVELOPE_X/Y`, `MAX_ENVELOPE_X/Y`, `MIN_LEGAL_X/Y`, `MAX_LEGAL_X/Y`, `NET_Y`).
- `models/onnx/policy_config.json` — Exported `core_classes` (`0..9`), `iso_map`, `regional_boosts`, `tactical_coaching_matrix` (`en`, `id`, `ms`, `th`), `court`, `bounds`, and `t_points`.
- `.planning/phases/03-tactical-ml-model-development-evaluation/03-CONTEXT.md` — Near-court invariance (D-25), legal court snapping (D-26), Top-3 ranking (D-09), and persona differential badges (D-15).
- `.planning/phases/04-model-optimization-onnx-export/04-CONTEXT.md` — ONNX bundle layout (`models/onnx/`) and `policy_config.json` contract (D-04, D-05) for Phase 6 handoff.

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- `models/onnx/policy_config.json`: Complete JSON configuration with all 10 stroke labels, multilingual coaching cues (`en`, `id`, `ms`, `th`), regional boost multipliers, court dimensions, legal bounds, and T-point coordinates — can be imported/bundled directly in `frontend/`.
- `src/models/schema.py`: Exact field names, types, and clamping rules for `TacticalQuery` and `TacticalRecommendation` to mirror in TypeScript interfaces.

### Established Patterns
- Rotational invariance: Active player always in near court ($y \in [-1.0, 6.60\text{m}]$), opponent in far court ($y \in [6.80, 14.4\text{m}]$).
- Dual spatial representation: Physical meters (`5.18m × 13.4m`) alongside `[0, 1]` normalized coordinates.
- Sentinel handling: `ball_round === 1` maps to `incoming_core_type_code = 10` ('Serve Start').

### Integration Points
- `frontend/`: New Vite + React + TypeScript + Tailwind CSS PWA directory (alongside root `package.json`, `src/`, `models/`).
- `ITacticalPredictor` interface in `frontend/`: Decouples Phase 5 UI from Phase 6 `onnxruntime-web` Web Worker inference.

</code_context>

<specifics>
## Specific Ideas

- **Multi-Touch Rapid Coaching:** Coaches must be able to drag both "My Position" and "Opponent Position" pucks simultaneously using multi-touch `PointerEvents` so they can set up rally states rapidly courtside.
- **Radial Stroke Picker:** Quick radial wheel on near-court shuttle/player tap for fast one-handed incoming shot selection.
- **Clean Camera-Ready Input Boundary:** Keep court state decoupled so a future camera/CV perception adapter could feed `(player_x, player_y, opp_x, opp_y, incoming_stroke)` directly into the tactical engine.

</specifics>

<deferred>
## Deferred Ideas

- **Lightweight On-Device Perception Pipeline (v2 / Future Phase):** 4-step mobile CV pipeline (<15–20 MB total, 30+ FPS on mobile NPU/GPU) with event-driven triggering:
  1. *Court Calibration:* 4-point manual tap (or Hough lines) computing a 3×3 Homography Matrix $H$ once per match (`cv2.getPerspectiveTransform()`).
  2. *Player Tracking:* `YOLOv8n-pose` or `MediaPipe Pose Lite` (~3–6 MB INT8) projecting left/right ankle midpoints via $H$ to `(x, y)` court meters.
  3. *Shuttle Detection:* `TrackNetV3-Lite` or motion frame-differencing + tiny CNN (~2–4 MB) tracking 2D `(u, v)` trajectory and velocity inflection points.
  4. *Kinematic Incoming-Shot Classifier:* 1D-CNN / LightGBM (<0.5 MB) classifying incoming shot from 10–15 frames of `(shuttle_u, shuttle_v, wrist_y, speed)` and triggering tactical ONNX inference once per opponent hit (reducing battery/thermal load by ~95%), plus live 2D court radar / ultra-short TTS audio cues (`AUDIO-01`, `CV-01`).

</deferred>

---

*Phase: 05-interactive-tactical-court-board-pwa-ui*
*Context gathered: 2026-11-13*
