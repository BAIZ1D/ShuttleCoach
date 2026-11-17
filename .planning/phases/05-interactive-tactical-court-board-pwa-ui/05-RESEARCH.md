# Phase 5: Interactive Tactical Court Board & PWA UI - Research

**Researched:** 2026-11-17
**Domain:** Mobile-First Interactive 2D SVG Court PWA (React + TypeScript + Tailwind CSS + PointerEvents + Vitest)
**Confidence:** HIGH

---

## User Constraints

> Copied verbatim from `.planning/phases/05-interactive-tactical-court-board-pwa-ui/05-CONTEXT.md`. Planner MUST honor all locked decisions.

### Implementation Decisions (Locked)

#### Mobile Layout & Court Theme
- **D-01 (Full-Screen Court + Floating FABs & Swipe-Up Drawer):** Court fills 90%+ of the mobile viewport (`360px–428px` zero-overflow), with floating controls and a bottom slide-up coaching drawer so players/coaches have maximum court touch area.
- **D-02 (Dual Court Theme with Toggle):** Default to Classic BWF Tournament Green (`#1B6B3A` with crisp white lines) for authentic court recognition and outdoor readability, with a High-Contrast Dark tactical slate toggle inside the settings drawer.
- **D-03 (Singles Lines + Faint Doubles Tramlines):** Highlight official BWF singles boundaries (`5.18m × 13.4m`, service lines, center line) in bright white, with subtle dashed/dimmed outer doubles tramlines rendered inside the `1.0m` run-off perimeter (`[-1.0m, 6.18m] × [-1.0m, 14.4m]`) for real-court spatial familiarity.
- **D-04 (Ultra-Minimal Top Corners):** Top margin contains only a Persona selector pill (`INA`/`MAS`/`THA`/`Neutral`) in one corner and a Menu/Settings button in the other, keeping the upper court completely unobstructed.

#### Touch Markers & Input Controls
- **D-05 (Multi-Touch Direct Drag + Tap-in-Half):** Support both direct dragging of pucks and tapping anywhere inside the respective half-court (near court $y \le 6.60\text{m}$ for "Me", far court $y \ge 6.80\text{m}$ for "Opponent") to snap/move markers, implemented with `PointerEvents` (`pointerId` tracking, `touch-action: none`) for true multi-touch so coaches can position both players simultaneously and rapidly. Minimum `48×48px` touch targets.
- **D-06 (Auto-Synced Shuttle + Optional Draggable Marker):** By default, incoming shuttle landing coordinates auto-sync to "My Position" (zero extra taps for common rallies), with a toggleable/draggable shuttlecock marker on the near court for stretched or out-of-position shots.
- **D-07 (Radial / Quick Wheel Incoming Stroke Selector):** Long-pressing or tapping the near-court shuttle/player trigger opens a radial/quick wheel selector for the 10 core BWF stroke classes (`0..9` from `policy_config.json`) plus `Serve Start` (`10`), with instant state dispatch (and accessible fallback controls in the drawer/keyboard).
- **D-08 (Sensible Match Defaults + Drawer Steppers):** Default to `0–0` score, `ball_round = 3` (open rally), `English` (`en`), and `Neutral` persona; expose `+/-` steppers for Acting/Opponent Score (`0–30`), Ball Round / Serve Start toggle (`ball_round === 1`), Language (`EN`/`ID`/`MS`/`TH`), and Theme inside the top-corner Menu/Settings drawer.

#### Tactical Overlay & Top-3 Arrows
- **D-09 (All 3 Trajectory Arrows with Focus Highlight):** Render all Top-3 candidate trajectories simultaneously on the court — solid thick curved Bezier arrow for the active/selected rank (default Rank 1), plus subtle dashed arrows for Ranks 2 & 3 that become the active focus when tapped.
- **D-10 (Faint 3×3 Grid + Shaded Target Cell & Reticle):** Render subtle dashed 3×3 landing zone lines on the far court (`Zones 1–9`), shading the active recommendation's target zone by win-probability confidence with a pulsing target reticle at the snapped `(landing_x_m, landing_y_m)` coordinate.
- **D-11 (Win-Probability Confidence Color-Coding):** Color-code trajectory arrows and target zone highlights by win probability: high (`≥60%`) in bright gold/emerald, medium (`45–59%`) in amber, and low/recovery (`<45%`) in coral/orange.

#### Coaching Card & Phase 5 Mock Engine
- **D-12 (Compact Peek Bar + Swipe-Up Coaching Drawer):** Bottom peek bar displays the active candidate's stroke name, win-probability %, and 1-line actionable coaching cue; swiping or tapping up expands the drawer to show all Top-3 candidates, persona differential badge (e.g., `+14% Net Attack under INA`), defensive/margin badges, and classifier/win metrics.
- **D-13 (English Default + Instant EN/ID/MS/TH Switching):** Default to English (`en`) coaching cues from `policy_config.json`, with instant client-side switching to Indonesian (`id`), Malay (`ms`), and Thai (`th`), plus persona differential badges when `INA`, `MAS`, or `THA` is selected.
- **D-14 (Geometry-Aware Deterministic `ITacticalPredictor` Mock):** Build a clean `ITacticalPredictor` TypeScript interface matching `TacticalQuery` / `TacticalRecommendation` (`src/models/schema.py`) backed by a geometry-aware deterministic mock in Phase 5 that reacts realistically to player/opponent positions, incoming stroke, and `INA`/`MAS`/`THA` boosts from `policy_config.json`, enforcing legal court snapping (`[0.10, 5.08] × [6.80, 13.30]`) and near-court invariance.
- **D-15 (Dedicated `frontend/` Vite PWA + Phase 6 Offline Status Slot):** Initialize the Vite + React + TypeScript + Tailwind CSS project inside `frontend/` (keeping Python `src/` clean), including a subtle `"Demo Engine"` status pill in the settings drawer staged for Phase 6's `"Offline Ready"` Workbox/Wasm indicator.

### The Agent's Discretion
- **Defensive Recovery & Margin Warning Court Cues:** Choose the cleanest non-cluttering visual signal on the 360px court for `has_margin_warning` (e.g., subtle amber warning ring on the target reticle) and `is_defensive_recovery` (e.g., subtle dashed T-point recovery marker at `(2.59m, 3.35m)`), paired with explicit badges in the coaching drawer.
- **Component & State Architecture:** Internal React hook/store structure, Tailwind design tokens, SVG coordinate projection helpers (`metersToSvg` / `svgToMeters`), and `vitest` component/geometry test organization inside `frontend/`.

### Deferred Ideas (Out of Scope)
- Lightweight On-Device Perception Pipeline (v2 / Future Phase): 4-step mobile CV pipeline (`YOLOv8n-pose`, `TrackNetV3-Lite`, 1D-CNN kinematic classifier) + live 2D court radar + TTS audio cues (`AUDIO-01`, `CV-01`).

---

## Project Constraints (from GEMINI.md & Specs)

- **Bundle Budget (`SRS.md` NFR-05, `GEMINI.md`):** Initial PWA shell (HTML + JS + CSS gzipped) MUST be `<= 200 KB` (`204,800 bytes`).
- **Frame Budget (`SRS.md` NFR-02):** Touch drag and SVG updates must target 60fps (`<= 16.6ms` frame dispatch) and idle at 0fps when markers are stationary.
- **Touch Targets (`05-CONTEXT.md` D-05, `SRS.md` NFR-15):** Minimum `48×48 CSS px` touch target bounding boxes with `>= 8px` spacing between adjacent targets.
- **Zero-PII & No Auth (`SRS.md` NFR-09, NFR-10):** Zero user accounts, zero tracking, zero network calls required for tactical board operation.
- **UI Design Contract (`05-UI-SPEC.md`):**
  - No `shadcn` or heavy component libraries (`shadcn_initialized: false`).
  - Only `lucide-react` for tree-shaken SVG icons.
  - System font stack (`Inter, system-ui, -apple-system, ...`) with `tabular-nums` for percentages and scores.
  - Exact color hex tokens for Tournament Green (`#1B6B3A` / `#14532D`), Dark Slate (`#0F172A` / `#020617`), Accent Gold (`#FACC15`), and Confidence Tiers (`#22C55E` >= 0.60, `#F59E0B` 0.45–0.59, `#F97316` < 0.45).
- **Single Source of Truth (`04-CONTEXT.md` D-04, `05-CONTEXT.md`):** Import/bundle `models/onnx/policy_config.json` directly rather than duplicating stroke names, regional boosts, court bounds, or `en`/`id`/`ms`/`th` coaching cues.

---

## Summary

Phase 5 builds the entire client-side interactive tactical board inside `frontend/` using Vite, React, TypeScript, and Tailwind CSS, decoupled from Phase 6's `onnxruntime-web` Web Worker via the `ITacticalPredictor` interface (`05-CONTEXT.md` D-14, D-15). All domain constants—10 core BWF strokes + Serve Start (`10`), `en`/`id`/`ms`/`th` coaching matrix, `INA`/`MAS`/`THA` regional boosts, court dimensions (`5.18m × 13.4m`), legal snapping bounds (`[0.10, 5.08] × [6.80, 13.30]`), and T-points—already exist in `models/onnx/policy_config.json` and `src/models/schema.py`, eliminating schema guesswork.

Two critical environment and stack details were uncovered during verification:
1. **Node.js Runtime vs Package Engines:** Non-interactive shells default to `node v20.20.2`, whereas `vitest@5.1.0` requires `node >= 22.12.0` (`fnm` has `v24.14.1` installed as default). Either run frontend commands with `fnm` (`v24.14.1`) activated, or pin `vite@^6.4.1` + `vitest@^3.2.4` (which support both Node 20 and Node 24 and align with `GEMINI.md` "Vite 6").
2. **Tailwind CSS v3 vs v4:** `npm view tailwindcss version` is `4.3.5` (v4 uses `@tailwindcss/vite` and `@import "tailwindcss";`), while `05-UI-SPEC.md` and `GEMINI.md` specify Tailwind `3.4+`. Either pin `tailwindcss@^3.4.17` with `postcss`/`autoprefixer` + `tailwind.config.js`, or use `tailwindcss@^4.3.5` + `@tailwindcss/vite`. Pinning `tailwindcss@^3.4.17` (or `vite@6` + `tailwindcss@3.4`) avoids v4 breaking config changes and matches `05-UI-SPEC.md` directly.

**Primary recommendation:** Scaffold `frontend/` with Vite 6 + React 19 + TypeScript + Tailwind CSS 3.4 + `lucide-react` + Vitest 3.2 + React Testing Library, use a `viewBox="-100 -100 718 1540"` SVG court (`1m = 100` SVG units, Y-inverted so near court `y <= 6.60m` is at the bottom) with `PointerEvents` `pointerId` tracking (`touch-action: none`), and back `ITacticalPredictor` with a pure-TS geometry-aware deterministic predictor consuming `policy_config.json`.

---

## Architectural Responsibility Map

| Capability | Primary Tier | Secondary Tier | Rationale |
|------------|-------------|----------------|-----------|
| BWF Court SVG, 3×3 Grid, Trajectory Arrows, Reticle | Browser / Client (`CourtCanvas`) | — | Pure SVG presentation driven by reactive state; 0fps when idle (`SRS.md` NFR-02). |
| Multi-Touch Pointer Tracking & Coordinate Projection | Browser / Client (`useCourtPointers`) | — | `PointerEvents` (`pointerId` Map + `setPointerCapture`) and `getBoundingClientRect()`/`viewBox` inverse mapping belong strictly in the DOM/SVG interaction layer. |
| Rally State, Clamping, Near-Court Invariance | Browser / Client (`useTacticalBoard` store) | — | Enforces `y_player <= 6.60m`, `y_opp >= 6.80m`, `[-1.0, 6.18] × [-1.0, 14.4]` envelope, and `ball_round === 1` sentinel before calling `ITacticalPredictor`. |
| Tactical Prediction (Phase 5 Mock / Phase 6 ONNX) | Browser / Client (`ITacticalPredictor` service) | — | Interface boundary decouples UI from inference engine; Phase 5 uses deterministic geometry-aware mock, Phase 6 swaps in Web Worker Wasm. |
| Multilingual Cues & Regional Policy Config | Static Bundle (`policy_config.json`) | — | Bundled JSON from `models/onnx/policy_config.json`; zero network dependency. |

---

## Standard Stack

### Core
| Library | Verified Version | Purpose | Why Standard |
|---------|-----------------|---------|--------------|
| `react` / `react-dom` | `19.3.1` [ASSUMED]* | UI component runtime | Specified in `GEMINI.md` and `05-CONTEXT.md`. Minimal footprint (~45KB gzipped with React 19). |
| `typescript` | `^5.7` (latest `7.0.2` on npm) [ASSUMED]* | Static typing for `TacticalQuery` / `TacticalRecommendation` | Prevents coordinate unit/axis bugs between meters and SVG units. |
| `vite` | `6.4.1` (latest `8.3.8` on npm) [ASSUMED]* | Bundler & dev server | `GEMINI.md` specifies Vite 6; `vite@6.4.1` supports both Node 20.20.2 and Node 24.14.1. |
| `@vitejs/plugin-react` | `^4.3` (for Vite 6) / `6.3.0` (for Vite 8) [ASSUMED]* | React JSX/Fast Refresh | Standard Vite React plugin. |
| `tailwindcss` | `^3.4.17` (latest `4.3.5` on npm) [ASSUMED]* | Mobile-first utility styling | Matches `05-UI-SPEC.md` (`v3.4+`) and `GEMINI.md` (`3.4+`); purges unused CSS to <5KB gzipped. |
| `lucide-react` | `1.73.0` [ASSUMED]* | Tree-shaken SVG icons | Explicitly specified in `05-UI-SPEC.md` and `GEMINI.md`. |

### Supporting (Dev / Test)
| Library | Verified Version | Purpose | When to Use |
|---------|-----------------|---------|-------------|
| `vitest` | `^3.2.4` (latest `5.1.0` requires Node >=22.12) [ASSUMED]* | Unit & component test runner | Geometry, clamping, predictor mock, and React component tests. |
| `@testing-library/react` | `16.3.3` [ASSUMED]* | DOM/ARIA interaction tests | Testing pointer/click interactions, drawer expand, language switch. |
| `@testing-library/jest-dom` | `7.0.1` [ASSUMED]* | DOM matchers (`toBeInTheDocument`, `toHaveAttribute`) | Assertions in Vitest setup. |
| `jsdom` | `31.0.1` [ASSUMED]* | Browser DOM environment for Vitest | Running RTL tests in Node. |
| `postcss` / `autoprefixer` | `8.5.33` / `10.6.2` [ASSUMED]* | Tailwind v3 CSS processing | Required by Tailwind CSS 3.4+. |

*\*Note: Tagged `[ASSUMED]` per Package Legitimacy Protocol because `slopcheck` CLI was not installed; all package names, versions, and `postinstall=none` were verified via `npm view`.*

### Alternatives Considered
| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| Inline SVG Court | HTML5 `<canvas>` | `<canvas>` requires manual hit-testing, DPR scaling, and lacks native DOM/ARIA accessibility for trajectory arrows and zones. SVG scales crisply at any DPR and stays <10KB. |
| Custom Tailwind Drawer + Radial Wheel | Radix UI / Headless UI / shadcn | Adds 15–40KB+ JS bundle overhead and violates `05-UI-SPEC.md` (`shadcn_initialized: false`). Custom ARIA sheet + radial buttons keep shell well under 200KB. |
| `vitest@5.1.0` + `vite@8.3.8` | `vitest@^3.2.4` + `vite@^6.4.1` | `vitest@5.1.0` fails on Node `20.20.2` (`engines.node >= 22.12.0`). Using Vite 6 + Vitest 3.2 works in both default shell (`v20.20.2`) and `fnm` (`v24.14.1`). |

**Installation (inside `frontend/`):**
```bash
npm install react@19 react-dom@19 lucide-react
npm install -D vite@^6.4.1 @vitejs/plugin-react@^4.3.4 typescript@^5.7.0 @types/react@19 @types/react-dom@19 tailwindcss@^3.4.17 postcss autoprefixer vitest@^3.2.4 @testing-library/react @testing-library/jest-dom jsdom
```

---

## Package Legitimacy Audit

> `slopcheck` was not installed in the environment (`slopcheck=missing`). Per protocol, all packages are tagged `[ASSUMED]` and verified via `npm view` for registry existence, version, and `scripts.postinstall`.

| Package | Registry | Verified Version | postinstall | slopcheck | Disposition |
|---------|----------|------------------|-------------|-----------|-------------|
| `react` | npm | `19.3.1` | `none` | `[ASSUMED]` | Approved (verify via checkpoint) |
| `react-dom` | npm | `19.3.1` | `none` | `[ASSUMED]` | Approved (verify via checkpoint) |
| `lucide-react` | npm | `1.73.0` | `none` | `[ASSUMED]` | Approved (verify via checkpoint) |
| `vite` | npm | `6.4.1` / `8.3.8` | `none` | `[ASSUMED]` | Approved (`^6.4.1` for Node 20/24 compat) |
| `@vitejs/plugin-react` | npm | `6.3.0` | `none` | `[ASSUMED]` | Approved (match Vite major) |
| `typescript` | npm | `7.0.2` | `none` | `[ASSUMED]` | Approved (`^5.7` recommended for TS ecosystem stability) |
| `@types/react` | npm | `19.3.0` | `none` | `[ASSUMED]` | Approved |
| `@types/react-dom` | npm | `19.3.0` | `none` | `[ASSUMED]` | Approved |
| `tailwindcss` | npm | `3.4.17` / `4.3.5` | `none` | `[ASSUMED]` | Approved (`^3.4.17` per `05-UI-SPEC.md`) |
| `postcss` | npm | `8.5.33` | `none` | `[ASSUMED]` | Approved |
| `autoprefixer` | npm | `10.6.2` | `none` | `[ASSUMED]` | Approved |
| `vitest` | npm | `3.2.4` / `5.1.0` | `none` | `[ASSUMED]` | Approved (`^3.2.4` for Node 20/24 compat) |
| `@testing-library/react` | npm | `16.3.3` | `none` | `[ASSUMED]` | Approved |
| `@testing-library/jest-dom` | npm | `7.0.1` | `none` | `[ASSUMED]` | Approved |
| `jsdom` | npm | `31.0.1` | `none` | `[ASSUMED]` | Approved |

**Packages removed due to `[SLOP]`:** none
**Packages flagged as `[SUS]`:** none

---

## Architecture Patterns

### System Architecture Diagram

```mermaid
flowchart LR
    Touch["Multi-Touch PointerEvents\n(Court SVG + Radial Wheel + Drawers)"] --> Proj["metersToSvg / svgToMeters\n& Half-Court Clamp"]
    Proj --> Store["useTacticalBoard Store\n(TacticalQuery + UI Preferences)"]
    Store -->|"predict(query)"| Predictor["ITacticalPredictor\n(Phase 5: MockTacticalPredictor)"]
    Config["policy_config.json\n(Strokes, Cues, Bounds, Boosts)"] --> Predictor
    Config --> UI["CoachingDrawer / TopBar / RadialWheel"]
    Predictor -->|"TacticalRecommendation\n(Top-3, Zones, WinProb)"| Store
    Store --> Overlay["CourtOverlay SVG\n(3x3 Grid, Bezier Arrows, Reticle)"]
    Store --> Peek["CoachingPeekBar & Drawer\n(EN/ID/MS/TH + Persona Badge)"]
```

### Recommended Project Structure

```text
frontend/
├── index.html
├── package.json
├── tsconfig.json
├── tailwind.config.js
├── postcss.config.js
├── vite.config.ts
└── src/
    ├── main.tsx
    ├── index.css                      # Tailwind directives + custom utility classes
    ├── App.tsx                        # Full-screen mobile shell (100dvh, zero overflow)
    ├── types/
    │   └── tactical.ts                # TacticalQuery, CandidateRecommendation, TacticalRecommendation, ITacticalPredictor
    ├── config/
    │   └── policyConfig.ts            # Typed wrapper importing models/onnx/policy_config.json
    ├── engine/
    │   └── mockPredictor.ts           # Geometry-aware deterministic ITacticalPredictor
    ├── utils/
    │   ├── courtGeometry.ts           # metersToSvg, svgToMeters, clampToHalfCourt, discretizeZone, snapToLegalCourt
    │   └── bezierPath.ts              # Quadratic Bezier trajectory path generator & confidence color helper
    ├── hooks/
    │   ├── useTacticalBoard.ts        # Central rally state, defaults, resetRally (<10ms), activeRank
    │   └── useCourtPointers.ts        # Multi-touch pointerId Map tracking + tap-in-half
    └── components/
        ├── TopCornerControls.tsx      # Persona pill (top-left) + Settings trigger (top-right)
        ├── CourtCanvas.tsx            # BWF SVG court + tramlines + 3x3 grid + pucks + overlay
        ├── CourtOverlay.tsx           # Top-3 Bezier arrows, shaded target cell, pulsing reticle, T-point recovery cue
        ├── RadialStrokeWheel.tsx      # Quick wheel for 10 strokes + Serve Start (10)
        ├── CoachingPeekBar.tsx        # 64px collapsed bar + swipe/tap-up expandable Top-3 drawer
        └── SettingsDrawer.tsx         # Scores (0-30), Ball Round/Serve Start, Language, Theme, Shuttle toggle, Demo Engine pill
```

### Pattern 1: Centimeter-Scaled Inverted-Y SVG Coordinate System
**What:** Use `viewBox="-100 -100 718 1540"` where `1 meter = 100 SVG units` (`1 SVG unit = 1 cm`), and invert Y so near-court (`y_m <= 6.60m`) renders at the bottom of the mobile screen and far-court (`y_m >= 6.80m`) renders at the top.
**Why:** Directly matches `05-CONTEXT.md` D-03 (`[-1.0m, 6.18m] × [-1.0m, 14.4m]`) and D-05 (near court `y <= 6.60m` for "Me", far court `y >= 6.80m` for "Opponent") while avoiding floating-point stroke-width issues on tiny `7.18 × 15.4` viewBoxes.
**Mapping:**
- `x_svg = x_m * 100` (`0m -> 0`, `5.18m -> 518`, `-1m -> -100`, `6.18m -> 618`)
- `y_svg = (13.4 - y_m) * 100` (`14.4m -> -100` top, `13.4m -> 0` far baseline, `6.7m -> 670` net, `0m -> 1340` near baseline, `-1.0m -> 1440` bottom)

### Pattern 2: Multi-Touch `PointerEvents` with `pointerId` Map
**What:** Store active drags in `Map<number, 'player' | 'opponent' | 'shuttle'>` keyed by `e.pointerId`, call `e.currentTarget.setPointerCapture(e.pointerId)` on `pointerdown`, and set `touch-action: none` on the court `<svg>`.
**Why:** Enables simultaneous 2-finger dragging of "My Position" and "Opponent Position" (`05-CONTEXT.md` D-05) without browser scroll/zoom interference.

### Pattern 3: `100dvh` Mobile-First Shell with Floating Layers
**What:** Root container uses `h-[100dvh] w-full overflow-hidden relative select-none` so mobile Safari/Chrome address bars never cause vertical scrolling or horizontal overflow across `360px–428px`.
**Why:** Satisfies `05-CONTEXT.md` D-01 (`90%+` court area, zero-overflow) and `05-UI-SPEC.md`.

### Anti-Patterns to Avoid
- **Using `window.TouchEvent` instead of `PointerEvent`:** Breaks desktop mouse testing and complicates multi-touch capture; `PointerEvents` unify mouse, touch, and stylus.
- **Hardcoding stroke strings or cues in components:** Always read from `policy_config.json` via `policyConfig.ts` so Phase 6 ONNX integration shares the exact same source of truth.
- **Animating SVG `d` attributes at 60fps when idle:** Only update on pointer/state change; use CSS `transform`/`opacity` animation only for the lightweight pulsing target reticle (`prefers-reduced-motion` aware).

---

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Stroke taxonomy, cues, court bounds, boosts | Hardcoded TS dictionaries | `models/onnx/policy_config.json` | Single source of truth exported by Phase 4 (`04-CONTEXT.md` D-04). |
| SVG icons (arrows, settings, globe, shield, etc.) | Custom `<path>` icons | `lucide-react` | Tree-shaken, accessible, specified in `05-UI-SPEC.md`. |
| CSS reset & responsive utilities | Hand-written media queries | Tailwind CSS `3.4+` | Purges to minimal CSS for the `<= 200KB` shell budget. |

---

## Common Pitfalls

### Pitfall 1: Node.js Version Mismatch in Non-Interactive Shells (`vitest@5` vs `node v20`)
**What goes wrong:** `vitest@5.1.0` requires `node >= 22.12.0`, but non-interactive shells without `.zshrc` resolve `/usr/local/bin/node` or `/opt/homebrew/bin/node` (`v20.20.2`), causing `vitest` to fail on startup.
**How to avoid:** Pin `vite@^6.4.1` and `vitest@^3.2.4` (which support `^18.0.0 || ^20.0.0 || >=22.0.0` and match `GEMINI.md` "Vite 6"), OR explicitly activate `fnm` (`v24.14.1`) in scripts. Pinning Vite 6 + Vitest 3.2 guarantees both environments work cleanly.

### Pitfall 2: Tailwind CSS v4 vs v3 Configuration Mismatch
**What goes wrong:** Running `npm install tailwindcss` without a version installs `tailwindcss@4.3.5`, which removes `tailwind.config.js` / `@tailwind base;` directives and breaks PostCSS builds expecting v3.
**How to avoid:** Explicitly install `tailwindcss@^3.4.17` (matching `05-UI-SPEC.md` `v3.4+`).

### Pitfall 3: `svg.getScreenCTM()` Missing in `jsdom` Tests
**What goes wrong:** `jsdom` does not implement `SVGSVGElement.getScreenCTM()` or `createSVGPoint()`, causing unit/component tests that simulate pointer events to throw `TypeError`.
**How to avoid:** Implement `svgToMeters(clientX, clientY, rect)` using `svgElement.getBoundingClientRect()` combined with `preserveAspectRatio="xMidYMid meet"` math against `viewBox="-100 -100 718 1540"`. This works identically in real mobile browsers AND is 100% testable in `jsdom` by mocking `getBoundingClientRect()`.

### Pitfall 4: Y-Axis Inversion & Zone Numbering Confusion
**What goes wrong:** Drawing far-court Zones `1–9` upside down or confusing `y = 0` (near baseline) with `y = 13.4` (far baseline).
**How to avoid:** Follow `src/data/homography.py` `discretize_landing_zone` verbatim:
- Forecourt (`y in [6.70, 8.933)`): `1` (Left `x < 1.727`), `2` (Center), `3` (Right `x >= 3.453`)
- Midcourt (`y in [8.933, 11.167)`): `4` (Left), `5` (Center), `6` (Right)
- Rearcourt (`y in [11.167, 13.40]`): `7` (Left), `8` (Center), `9` (Right)
And enforce `y_player <= 6.60m` (near court) and `y_opp >= 6.80m` (far court) in `clampToHalfCourt`.

### Pitfall 5: Exceeding 200KB Gzipped Initial Shell Budget (`SRS.md` NFR-05)
**What goes wrong:** Importing all of `lucide-react` via barrel re-exports or bundling large assets pushes initial JS+CSS+HTML over 200KB gzipped.
**How to avoid:** Use named imports (`import { Settings, RotateCcw } from 'lucide-react'`) which Vite tree-shakes, avoid heavy state/animation libraries, and verify `dist/` gzipped asset sum in the build gate.

---

## Code Examples

### 1. SVG Coordinate Projection (`src/utils/courtGeometry.ts`)
```typescript
export const VIEWBOX = { minX: -100, minY: -100, width: 718, height: 1540 } as const;
export const COURT = { widthM: 5.18, lengthM: 13.4, netYM: 6.7 } as const;

export function metersToSvg(xM: number, yM: number): { x: number; y: number } {
  return {
    x: xM * 100,
    y: (COURT.lengthM - yM) * 100,
  };
}

export function svgToMeters(
  clientX: number,
  clientY: number,
  rect: DOMRect
): { xM: number; yM: number } {
  const scale = Math.min(rect.width / VIEWBOX.width, rect.height / VIEWBOX.height);
  const renderedWidth = VIEWBOX.width * scale;
  const renderedHeight = VIEWBOX.height * scale;
  const offsetX = rect.left + (rect.width - renderedWidth) / 2;
  const offsetY = rect.top + (rect.height - renderedHeight) / 2;

  const svgX = VIEWBOX.minX + (clientX - offsetX) / scale;
  const svgY = VIEWBOX.minY + (clientY - offsetY) / scale;

  return {
    xM: svgX / 100,
    yM: COURT.lengthM - svgY / 100,
  };
}
```

### 2. Quadratic Bezier Trajectory Arrow (`src/utils/bezierPath.ts`)
```typescript
export function buildTrajectoryPath(
  fromSvg: { x: number; y: number },
  toSvg: { x: number; y: number },
  arcOffsetPx = 36
): string {
  const midX = (fromSvg.x + toSvg.x) / 2;
  const midY = (fromSvg.y + toSvg.y) / 2;
  // Slight lateral/upward bow so overlapping arrows remain distinguishable
  const dx = toSvg.x - fromSvg.x;
  const ctrlX = midX + (dx >= 0 ? -arcOffsetPx : arcOffsetPx);
  const ctrlY = midY - arcOffsetPx * 0.4;
  return `M ${fromSvg.x.toFixed(1)} ${fromSvg.y.toFixed(1)} Q ${ctrlX.toFixed(1)} ${ctrlY.toFixed(1)} ${toSvg.x.toFixed(1)} ${toSvg.y.toFixed(1)}`;
}
```

### 3. `ITacticalPredictor` Contract (`src/types/tactical.ts`)
```typescript
export type Persona = 'INA' | 'MAS' | 'THA' | 'Neutral';
export type Language = 'en' | 'id' | 'ms' | 'th';

export interface TacticalQuery {
  player_x_m: number;
  player_y_m: number;
  opponent_x_m: number;
  opponent_y_m: number;
  incoming_core_type_code: number; // 0..9 or 10 (Serve Start)
  incoming_landing_x_m: number | null;
  incoming_landing_y_m: number | null;
  incoming_landing_zone: number; // 0..10
  acting_score: number; // 0..30
  opponent_score: number; // 0..30
  ball_round: number; // >= 1
  persona: Persona;
}

export interface CandidateRecommendation {
  rank: 1 | 2 | 3;
  stroke_code: number; // 0..9
  stroke_name: string;
  classifier_prob: number;
  win_prob: number;
  landing_x_m: number;
  landing_y_m: number;
  landing_x_norm: number;
  landing_y_norm: number;
  landing_zone: number; // 1..10
  has_margin_warning: boolean;
  is_defensive_recovery: boolean;
  tactical_cue: Record<Language, string>;
}

export interface TacticalRecommendation {
  primary: CandidateRecommendation;
  alternatives: CandidateRecommendation[];
  active_persona: Persona;
  differential_badge: string | null;
}

export interface ITacticalPredictor {
  predict(query: TacticalQuery): Promise<TacticalRecommendation> | TacticalRecommendation;
}
```

---

## State of the Art

| Old Approach | Current Approach | Impact |
|--------------|------------------|--------|
| `TouchEvent` + `MouseEvent` dual handlers | Unified `PointerEvents` (`pointerId` + `setPointerCapture` + `touch-action: none`) | Native multi-touch + mouse/stylus support in one handler. |
| `100vh` mobile viewport sizing | `100dvh` (`h-[100dvh]`) | Prevents mobile browser address bar from clipping the bottom coaching peek bar. |

---

## Assumptions Log

| # | Claim | Section | Risk if Wrong |
|---|-------|---------|---------------|
| A1 | All recommended npm packages (`react`, `react-dom`, `lucide-react`, `vite`, `@vitejs/plugin-react`, `typescript`, `tailwindcss`, `vitest`, `@testing-library/react`, `@testing-library/jest-dom`, `jsdom`) are clean/safe | Package Legitimacy Audit | Low — all are mainstream ecosystem packages with `postinstall=none` verified via `npm view`, though `slopcheck` was unavailable. |
| A2 | `vite@^6.4.1` + `tailwindcss@^3.4.17` + `react@19` bundle gzipped shell size stays well under `200KB` | Summary / Standard Stack | Low — React 19 + small SVG app typically bundles to ~60–90KB gzipped; verified by build budget gate in Validation Architecture. |

---

## Open Questions

1. **Vite JSON Import of `../models/onnx/policy_config.json` vs Copying into `frontend/src/config/`**
   - What we know: `models/onnx/policy_config.json` is at the repo root (`../models/onnx/policy_config.json` relative to `frontend/`). Vite allows importing JSON outside `frontend/` if `server.fs.allow` includes `..`, or `frontend/src/config/policy_config.json` can be synced/imported directly.
   - Recommendation: Configure `resolve.alias` or `server.fs.allow: ['..']` in `vite.config.ts` to import `../../models/onnx/policy_config.json` directly (single source of truth, zero duplication).

---

## Environment Availability

| Dependency | Required By | Available | Version | Fallback |
|------------|------------|-----------|---------|----------|
| Node.js | Vite, Vitest, TypeScript | ✓ | `v20.20.2` (system) / `v24.14.1` (`fnm`) | Pin `vite@^6.4.1` & `vitest@^3.2.4` for Node 20+ compatibility |
| npm | Package installation | ✓ | `10.8.2` | — |
| `slopcheck` | Package legitimacy scan | ✗ | — | `npm view` version + `postinstall` check + `[ASSUMED]` gate |

---

## Validation Architecture

### Test Framework
| Property | Value |
|----------|-------|
| Framework | Vitest `^3.2.4` + React Testing Library `16.3.3` + `jsdom` |
| Config file | `frontend/vitest.config.ts` (or `vite.config.ts` `test` block) — **Wave 0** |
| Quick run command | `cd frontend && npx vitest run` |
| Full suite command | `cd frontend && npx tsc --noEmit && npx vitest run && npm run build` |
| Bundle budget check | `cd frontend && node -e "const fs=require('fs'),zlib=require('zlib'),path=require('path'); const files=['index.html',...fs.readdirSync('dist/assets').map(f=>'assets/'+f)]; const gz=files.reduce((s,f)=>s+zlib.gzipSync(fs.readFileSync(path.join('dist',f))).length,0); console.log('Gzipped shell bytes:',gz); if(gz>204800) process.exit(1);"` |

### Phase Requirements → Test Map
| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| BOARD-01 | BWF singles court SVG (`5.18m × 13.4m`, run-off `[-1, 6.18] × [-1, 14.4]`, tramlines, 3×3 grid, green/dark theme toggle) | unit + component | `cd frontend && npx vitest run src/utils/courtGeometry.test.ts src/components/CourtCanvas.test.tsx` | ❌ Wave 0 |
| BOARD-02 | Multi-touch `PointerEvents` drag + tap-in-half for My Position (`y <= 6.60`), Opponent (`y >= 6.80`), optional Shuttle, `>=48px` targets | unit + component | `cd frontend && npx vitest run src/hooks/useCourtPointers.test.ts src/components/CourtCanvas.test.tsx` | ❌ Wave 0 |
| BOARD-03 | Radial stroke selector for 10 BWF strokes (`0..9`) + `Serve Start` (`10`), plus accessible drawer fallback & `ball_round === 1` sentinel | component | `cd frontend && npx vitest run src/components/RadialStrokeWheel.test.tsx` | ❌ Wave 0 |
| BOARD-04 | Top-3 Bezier trajectory arrows (Rank 1 solid, Ranks 2-3 dashed + tap-to-focus), 3×3 shaded target zone, pulsing reticle, confidence colors | unit + component | `cd frontend && npx vitest run src/engine/mockPredictor.test.ts src/components/CourtOverlay.test.tsx` | ❌ Wave 0 |
| BOARD-05 | Compact 64px peek bar + expandable Top-3 coaching drawer, instant `EN`/`ID`/`MS`/`TH` cues, `INA`/`MAS`/`THA` differential badge, `Demo Engine` pill | component | `cd frontend && npx vitest run src/components/CoachingPeekBar.test.tsx src/components/SettingsDrawer.test.tsx` | ❌ Wave 0 |
| NFR-05 | Production build initial shell gzipped size `<= 200KB` (`204,800` bytes) | build gate | `cd frontend && npm run build` + gzip size script above | ❌ Wave 0 |

### Sampling Rate
- **Per task commit:** `cd frontend && npx tsc --noEmit && npx vitest run`
- **Per wave merge:** Full suite + `npm run build` + `<= 200KB` gzipped shell check
- **Phase gate:** Full suite green + `<= 200KB` budget verified before `/gsd-verify-work`

### Wave 0 Gaps
- [ ] `frontend/package.json` & `frontend/tsconfig.json` & `frontend/vite.config.ts` — project scaffold + Vitest `jsdom` setup
- [ ] `frontend/src/test/setup.ts` — `@testing-library/jest-dom` matchers
- [ ] Test files listed in Requirements → Test Map above

---

## Security Domain

### Applicable ASVS Categories
| ASVS Category | Applies | Standard Control |
|---------------|---------|-----------------|
| V2 Authentication | no | Zero-auth offline PWA (`SRS.md` NFR-10) |
| V3 Session Management | no | Stateless / ephemeral client UI state |
| V4 Access Control | no | Public grassroots educational tool |
| V5 Input Validation | yes | Strict TypeScript clamping (`[-1.0, 6.18] × [-1.0, 14.4]`, near-court `y <= 6.60`, far-court `y >= 6.80`, scores `0..30`, `ball_round >= 1`, `Number.isFinite` guards) |
| V6 Cryptography | no | No crypto in Phase 5 (SHA-256 model check in Phase 6) |

### Known Threat Patterns for React/SVG PWA
| Pattern | STRIDE | Standard Mitigation |
|---------|--------|---------------------|
| DOM XSS via SVG/labels | Tampering | Render all SVG & coaching text via React JSX interpolation (never `dangerouslySetInnerHTML`); cues sourced from static bundled `policy_config.json`. |
| NaN / Out-of-bounds coordinate injection | Tampering / DoS | Clamp all pointer coordinates with `Number.isFinite` + `Math.min/Math.max` before state dispatch. |

---

## Sources

### Primary (HIGH confidence)
- `.planning/phases/05-interactive-tactical-court-board-pwa-ui/05-CONTEXT.md` — Locked decisions D-01..D-15
- `.planning/phases/05-interactive-tactical-court-board-pwa-ui/05-UI-SPEC.md` — Visual/interaction contract
- `src/models/schema.py` & `src/models/policy.py` & `src/data/homography.py` — Authoritative schemas, clamping, and 9-zone discretization
- `models/onnx/policy_config.json` — Single-source-of-truth stroke classes, cues (`en`/`id`/`ms`/`th`), boosts, court bounds
- `.planning/specs/SRS.md` & `.planning/specs/DIAGRAMS.md` — NFR-02 (60fps), NFR-05 (<=200KB), NFR-15 (48px targets), `ITacticalPredictor`
- `npm view` registry queries — Verified package versions, peerDependencies, Node engine constraints, and `postinstall=none`

---

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH — all package versions and Node engine constraints verified against npm registry and local Node/fnm environment.
- Architecture: HIGH — all data contracts (`TacticalQuery`, `TacticalRecommendation`, `policy_config.json`, `discretize_landing_zone`) inspected directly in repo.
- Pitfalls: HIGH — Node 20 vs Vitest 5 engine mismatch, Tailwind v3 vs v4 config split, `jsdom` `getScreenCTM()` absence, and Y-axis inversion all verified directly.

**Research date:** 2026-11-17
**Valid until:** 2026-12-17 (30 days)
