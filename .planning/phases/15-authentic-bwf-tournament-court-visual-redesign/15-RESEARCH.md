# Phase 15: Authentic BWF Tournament Court & Visual Redesign - Research

**Researched:** 2026-12-04
**Domain:** Interactive SVG Court Visualization, Mobile-First Theme Systems (Tailwind CSS 3.4 + React 19), Outdoor-Legible Sports Broadcast UI
**Confidence:** HIGH

## Summary

Phase 15 transforms ShuttleCoach SEA's tactical court and primary coaching chrome from a generic dark-neon (`#FACC15` + flat `#1B6B3A` / `#0F172A`) prototype into an authentic, outdoor-legible BWF Super 1000 Tournament Court aesthetic with 9 clearly delineated plain-language tactical zones (`COURT-01`, `COURT-02`). Codebase inspection confirms that the existing Phase 14 architecture is already cleanly structured for this redesign: `frontend/src/utils/courtGeometry.ts` encodes exact official BWF dimensions (`5.18m × 13.40m`, `0.46m` doubles alleys, `0.76m` back doubles service lines, `1.98m` short service offset, `VIEWBOX = '-100 -100 718 1540'`), `CourtCanvas.tsx` already separates SVG layers with stable `data-testid` hooks, and `useTacticalBoard.ts` already persists `CourtTheme = 'green' | 'dark'`.

Two critical implementation findings surfaced during codebase inspection:
1. **Avoid double-shading the active target zone**: `CourtOverlay.tsx` already renders `<rect data-testid="target-zone-highlight" data-zone={...} fill={activeColor} fillOpacity={0.22} />` (asserted by `CourtOverlay.test.tsx`). Rather than duplicating that translucent fill in `CourtCanvas.tsx`, `CourtCanvas` should accept an optional `activeTargetZone?: number | null` prop to elevate the active zone's crisp boundary frame and two-line label contrast while `CourtOverlay` retains `target-zone-highlight` (`fillOpacity={0.22}`).
2. **Thread `theme` across all chrome and light-mode status pills**: Currently, `TopCornerControls`, `CoachingPeekBar`, `RadialStrokeWheel`, and `AudioCueBanner` do not receive `theme`, and `OFFLINE_STATUS_META.pillClass` (`useOfflineStatus.ts`) hardcodes dark-theme light-tinted text (`text-emerald-300`, `text-amber-300`) that would fail WCAG AA contrast on a Warm-Neutral Light chrome surface. A lightweight, zero-dependency `frontend/src/utils/themeTokens.ts` module plus `frontend/src/utils/zoneLabels.ts` cleanly centralizes Green (Warm-Neutral Light) vs. Dark (Matte Broadcast Slate) chrome tokens, theme-aware status pills, and plain-language zone names ready for Phase 16 localization.

**Primary recommendation:** Implement Phase 15 with zero new external packages using two small shared utility modules (`zoneLabels.ts` and `themeTokens.ts`), upgrade `CourtCanvas.tsx` to a full-width BWF emerald-teal tournament mat with solid white regulation lines, dimmed doubles alleys, lightweight Broadcast Net Band, two-line plain-language 9-zone labels, high-contrast broadcast `Me`/`Opp` tokens, and a white shuttlecock silhouette, and propagate `theme={board.theme}` across `App.tsx`, `TopCornerControls`, `CoachingPeekBar`, `RadialStrokeWheel`, `SettingsDrawer`, and `AudioCueBanner`.

---

## User Constraints (from 15-CONTEXT.md)

> Copied verbatim from `.planning/phases/15-authentic-bwf-tournament-court-visual-redesign/15-CONTEXT.md`. Planner MUST honor all locked decisions and respect discretion/deferred boundaries.

### Locked Decisions

#### BWF Court Mat & Net Styling
- **D-01:** Use a **BWF Broadcast Arena** palette for the default Green theme — deep slate/charcoal arena run-off surround framing a rich emerald-teal tournament court mat (BWF Super 1000 / Yonex style) with subtly darkened doubles alleys.
- **D-02:** Use a **Night-Arena Deep Emerald** palette for the Dark theme — deep obsidian arena surround with a darker, low-glare muted emerald-teal court surface so the court retains authentic badminton identity in dark mode without neon styling.
- **D-03:** Render all official regulation BWF court lines as **crisp solid white lines** (both singles and doubles boundaries, short service lines, center service lines, and back doubles service lines), and apply a **subtle translucent dark dimming shade over the 0.46m doubles side alleys** (and optional back doubles strip) so singles boundaries pop immediately.
- **D-04:** Upgrade the center net (`y = 6.70m`) to a **Broadcast Net Band** — crisp white top tape, subtle dark net mesh band/shadow beneath, and compact dark metallic net posts positioned outside the doubles sidelines.

#### 9-Zone Grid & Plain-Language Labels
- **D-05:** Render the 9-zone tactical grid on the **far (opponent) target half only** (matching Zones 1–9 in `discretizeZone()` and the ML model), keeping the near half uncluttered for dragging `Me` and `Shuttle`.
- **D-06:** Replace raw numbers `1`–`9` inside the 9 far-court cells with **two-line plain-language labels** (`Front / Left`, `Front / Center`, `Front / Right`, `Mid / Left`, `Mid / Center`, `Mid / Right`, `Back / Left`, `Back / Center`, `Back / Right`) styled at legible, unobtrusive contrast so they remain readable outdoors without obscuring player pucks or Phase 16 trajectory arrows.
- **D-07:** Highlight the **active recommended target zone** (corresponding to `activeRank`'s `landing_zone`) with a **subtle translucent highlight fill** on the court mat so the player's eye locks onto the target cell immediately.
- **D-08:** Sync `CoachingPeekBar` zone badges (both collapsed header and expanded `#1`/`#2`/`#3` candidate cards) to display matching plain-language zone names (`Front Left`, `Mid Center`, `Back Right`, etc.) instead of `Zone 1`–`Zone 9` via a single shared zone-label helper ready for Phase 16's 4-language localization.

#### Player & Shuttle Puck Styling
- **D-09:** Redesign `Me` and `Opp` markers as **Broadcast High-Contrast Tokens** — solid filled circular tokens with crisp white outer rings and subtle drop shadows for outdoor sunlight legibility (preserving existing `48px` transparent touch hit targets and `data-puck` / `data-testid` attributes).
- **D-10:** Color-code `Me` in **warm amber/gold** (dark high-contrast `"Me"` label) and `Opp` in **crisp cobalt / sky blue** (white `"Opp"` label) so both contrast cleanly against the emerald mat and never clash with green/amber/red win-probability confidence indicators.
- **D-11:** Replace the flat yellow diamond shuttle marker (`puck-shuttle`) with a **recognizable white badminton shuttlecock silhouette** (feathered skirt + cork tip with a crisp dark contrast outline).

#### Coaching Chrome & Theme Cohesion
- **D-12:** Differentiate chrome surface polarity by theme: **Warm-Neutral Light chrome** (crisp off-white/stone surfaces with deep charcoal text and clean slate borders) in the default **Green** theme for outdoor daylight readability, and **Matte Broadcast Slate chrome** (refined dark slate surfaces without neon glow) in the **Dark** theme.
- **D-13:** Replace the ubiquitous `#FACC15` neon-yellow accent across chrome with a **Tournament Emerald + Restrained Warm Gold** palette — BWF emerald-teal for active interactive states (selected persona pill, active candidate card border, focus rings) paired with muted warm gold for key coaching highlights.
- **D-14:** Apply the unified Green/Dark theme tokens across the **main shell and primary sheets** — `TopCornerControls` (Header Bar), `App.tsx` (Row 4 Action Strip & root background), `CoachingPeekBar` (collapsed bar + expanded overlay sheet), `RadialStrokeWheel` (shot selector sheet), `SettingsDrawer`, and `AudioCueBanner`.

### the agent's Discretion
- Exact hex/Tailwind color token values within the locked BWF Broadcast Arena / Night-Arena Deep Emerald / Warm-Neutral Light / Matte Slate palettes, ensuring WCAG AA+ outdoor contrast and crisp alignment across `360×640` through `428×926` viewports.
- Exact SVG filter/drop-shadow implementation (preferring lightweight SVG primitives without heavy blur cost on budget mobile GPUs) and shared helper module structure for zone names and theme tokens.
- Keeping `LiveCameraModal`, `VideoAnalysisModal`, `CourtCalibrationModal`, and `DrillPlanModal` visually coherent without refactoring their modal/dock architecture (which belongs to Phase 17).

### Deferred Ideas (Out of Scope)
- **Separate Player vs. Coach role modes:** Split player-focused controls and coach-focused controls into distinct modes so everything is not packed into one interface — future phase / v2.2 roadmap backlog.
- **Modal close/reopen reliability & non-obstructive overlays audit:** Audit every modal (`LiveCameraModal`, `VideoAnalysisModal`, `CourtCalibrationModal`, `DrillPlanModal`, `SettingsDrawer`) for cases where closing breaks subsequent reopening or obstructs the court underneath — directly addressed by Phase 17 and Phase 18.
- **Out of scope for Phase 15 (explicit Phase Boundary):** Incoming shot arrow, numbered `#1`/`#2`/`#3` return arrows with win-percentage pill badges, and full 4-language plain-language localization dictionary (Phase 16); persistent collapsible Live Camera / Video Analysis Media Dock (Phase 17); automated multi-viewport Playwright QA suite and real-device QA protocol (Phase 18).

---

## Project Constraints (from GEMINI.md & REQUIREMENTS.md)

- **Client Performance:** In-browser ONNX inference `< 50ms`; avoid heavy SVG `<filter>` Gaussian blurs or complex DOM animations that degrade 60fps dragging on budget rural smartphones. `[VERIFIED: GEMINI.md]`
- **Bundle Budget:** Main-shell production bundle MUST remain `<= 200 KB` gzipped (current `index-*.js` is ~313 KB uncompressed / ~98 KB gzipped, `index-*.css` is ~26 KB uncompressed / ~5.5 KB gzipped). Zero new external UI/i18n/animation libraries (`framer-motion`, `i18next`, `vaul`, `d3` are explicitly out of scope). `[VERIFIED: REQUIREMENTS.md, frontend/dist/assets]`
- **Connectivity:** 100% offline-first PWA — all court visuals must be inline SVG + Tailwind utility classes with zero external fonts, image URLs, or CDN assets. `[VERIFIED: GEMINI.md]`
- **Coordinate Invariance:** `CourtCanvas` MUST keep `viewBox="-100 -100 718 1540"` and `preserveAspectRatio="xMidYMid meet"` inside the `flex-1 min-h-0` Court Stage so `svgToMeters()` pointer drag math remains 100% exact. `[VERIFIED: frontend/src/utils/courtGeometry.ts]`
- **Mobile Shell Invariance (Phase 14):** Preserve the 4-row `h-[100dvh] flex flex-col` shell, `env(safe-area-inset-*)` padding, `min-h-[48px]` touch targets, `text-base` (`16px`) on `<select>`, z-index hierarchy (`z-10` header/stage → `z-20` action strip/peek bar → `z-30` expanded coaching sheet → `z-50` modals/drawers → `z-[70]` `AudioCueBanner`), and `coaching-drag-handle` swipe isolation. `[VERIFIED: frontend/src/App.test.tsx, CoachingPeekBar.test.tsx, SettingsDrawer.test.tsx]`

---

## Architectural Responsibility Map

| Capability | Primary Tier | Secondary Tier | Rationale |
|------------|-------------|----------------|-----------|
| BWF Court SVG Rendering (mat, lines, alleys, net, 9-zone grid, pucks) | **Browser / Client** | — | Pure deterministic inline SVG driven by `courtGeometry.ts` and React props; zero network dependency for offline PWA. |
| Shared Plain-Language Zone Labeling (`1–9` → `Front Left`..`Back Right`) | **Browser / Client** | — | Pure TypeScript lookup table in `frontend/src/utils/zoneLabels.ts` shared by `CourtCanvas` and `CoachingPeekBar`, extensible in Phase 16 for `EN`/`ID`/`MS`/`TH`. |
| Dual-Theme Coaching Chrome Tokenization (`green` Warm-Neutral Light vs `dark` Matte Slate) | **Browser / Client** | — | Pure Tailwind utility token map in `frontend/src/utils/themeTokens.ts` consumed by shell components; zero runtime CSS-in-JS overhead. |
| PWA Shell & Theme Metadata (`theme-color` meta & manifest) | **CDN / Static** | **Browser / Client** | Static `index.html` and VitePWA manifest updated to match the BWF emerald-teal mat color on mobile browser status bars. |

---

## Standard Stack

### Core (Existing — Zero New Packages Required)
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| **React** | `19.1.0` `[VERIFIED: frontend/package.json]` | Component UI & declarative inline SVG rendering | Already installed; zero overhead for SVG court and themed chrome. |
| **TypeScript** | `5.7.3` `[VERIFIED: frontend/package.json]` | Strict typing for `CourtTheme`, zone labels, and theme token contracts | Prevents theme/zone mismatches at compile time. |
| **Tailwind CSS** | `3.4.17` `[VERIFIED: frontend/package.json]` | Mobile-first utility styling for Warm-Neutral Light and Matte Slate chrome | Already configured (`tailwind.config.js` scans `./src/**/*.{ts,tsx}`); static class strings are tree-shaken into ~5-6 KB gzipped CSS. |
| **Lucide React** | `0.511.0` `[VERIFIED: frontend/package.json]` | Crisp vector UI icons for header, action strip, coaching sheet, settings | Already installed; tree-shaken per-icon imports. |
| **Vite + vite-plugin-pwa** | `6.4.1` / `2.0.0` `[VERIFIED: frontend/package.json]` | Production bundling and Workbox offline precaching | Already configured; enforces fast builds and offline asset caching. |

### Supporting (Test & Verification)
| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| **Vitest** | `3.2.4` (resolved `3.2.7`) `[VERIFIED: frontend/package.json, npm test]` | Fast unit & component test runner | Per-task and full-suite verification of SVG attributes, zone labels, and theme switching. |
| **@testing-library/react** | `16.3.0` `[VERIFIED: frontend/package.json]` | DOM & accessibility assertions | Verifying `data-testid`, `aria-*`, plain-language zone labels, and theme classes. |

### Alternatives Considered
| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| Static Tailwind class map (`themeTokens.ts`) | CSS custom properties (`:root[data-theme="..."]`) | Static Tailwind utility strings in `themeTokens.ts` are 100% type-checked, require zero `tailwind.config.js` token plumbing, and preserve exact Tailwind purging without risking dynamic class interpolation bugs. |
| Lightweight offset SVG shadow circles + `paintOrder="stroke"` | SVG `<filter><feDropShadow /></filter>` | Native SVG Gaussian blur filters cause significant rasterization overhead on budget Android WebViews during 60Hz puck dragging; offset translucent `<circle>` shadows + `paintOrder="stroke"` render at 60fps on all devices. |

**Installation:**
None — zero new packages are installed in Phase 15.

---

## Package Legitimacy Audit

No external packages are added or upgraded in Phase 15. All dependencies are pre-existing in `frontend/package.json` and already verified in prior phases.

---

## Architecture Patterns

### System Architecture Diagram

```mermaid
flowchart TD
    A[useTacticalBoard Hook] -->|theme: green or dark| B[App.tsx 4-Row 100dvh Shell]
    A -->|query + recommendation + activeRank| B
    B -->|theme + activeTargetZone| C[CourtCanvas.tsx Inline SVG]
    B -->|recommendation + activeRank| D[CourtOverlay.tsx SVG Children]
    B -->|theme| E[TopCornerControls / Action Strip / AudioCueBanner]
    B -->|theme + recommendation| F[CoachingPeekBar.tsx]
    B -->|theme| G[RadialStrokeWheel / SettingsDrawer]

    Z[utils/zoneLabels.ts] -->|Two-line SVG labels| C
    Z -->|Inline badge text| F
    T[utils/themeTokens.ts] -->|BWF Court SVG palette| C
    T -->|Warm-Neutral Light vs Matte Slate chrome classes| B
    T -->|Chrome classes| E
    T -->|Chrome + status pill classes| F
    T -->|Chrome + status pill classes| G
```

### Recommended Project Structure
```
frontend/src/
├── utils/
│   ├── courtGeometry.ts      # Existing BWF dimensions, VIEWBOX, metersToSvg, svgToMeters, discretizeZone
│   ├── zoneLabels.ts         # NEW: Shared Zone 1-9 plain-language labels (line1, line2, full) + Phase 16 i18n hook
│   └── themeTokens.ts        # NEW: BWF Court SVG palettes + Warm-Neutral Light / Matte Slate Tailwind chrome tokens
├── components/
│   ├── CourtCanvas.tsx       # UPDATED: BWF mat, solid white lines, dimmed alleys, Broadcast Net Band, 9-zone grid, broadcast pucks, shuttlecock
│   ├── CourtOverlay.tsx      # MINOR UPDATE: Replace #FACC15 on t-point-recovery-marker with restrained warm gold (#D97706 / #F59E0B); keep target-zone-highlight & confidence colors intact
│   ├── TopCornerControls.tsx # UPDATED: Accept theme prop; apply Light/Dark chrome + Tournament Emerald active persona pill
│   ├── CoachingPeekBar.tsx   # UPDATED: Accept theme prop; sync plain-language zone names via zoneLabels.ts; apply Light/Dark chrome
│   ├── RadialStrokeWheel.tsx # UPDATED: Accept theme prop; apply Light/Dark sheet chrome + Tournament Emerald selected stroke
│   ├── SettingsDrawer.tsx    # UPDATED: Use existing theme prop to style drawer in Light/Dark chrome + Tournament Emerald accents
│   └── AudioCueBanner.tsx    # UPDATED: Accept theme prop; high-contrast outdoor-legible toast without #FACC15 neon glow
└── App.tsx                   # UPDATED: Root arena bg, Row 4 Action Strip theming, pass theme to all chrome & activeTargetZone to CourtCanvas
```

### Pattern 1: BWF Tournament Court SVG Layer Stack (`CourtCanvas.tsx`)
**What:** Strict bottom-to-top SVG layer ordering inside `viewBox="-100 -100 718 1540"` so singles boundaries, dimmed doubles alleys, 9-zone labels, broadcast net band, overlays, and pucks never fight visually or shift pointer math.
**Exact SVG Coordinates (1m = 100 SVG units, inverted Y):** `[VERIFIED: frontend/src/utils/courtGeometry.ts]`
- `VIEWBOX`: `x = -100..618` (`width = 718`), `y = -100..1440` (`height = 1540`)
- Full Doubles Tournament Mat (`court-surface`): `x = -46` (`doublesLeftX`), `y = 0` (`topLeft.y`), `width = 610` (`doublesRightX - doublesLeftX`), `height = 1340` (`courtHeightSvg`)
- Singles Court Bounds: `x = 0..518`, `y = 0..1340`
- Left Doubles Alley Dimming: `x = -46`, `y = 0`, `width = 46`, `height = 1340`
- Right Doubles Alley Dimming: `x = 518`, `y = 0`, `width = 46`, `height = 1340`
- Short Service Lines (full doubles width per BWF Law 1): `y = 472` (far) and `y = 868` (near), `x = -46..564`
- Doubles Back Service Lines: `y = 76` (far) and `y = 1264` (near), `x = -46..564`
- Center Service Lines: `x = 259`, `y = 0..472` (far) and `y = 868..1340` (near)
- 9-Zone Far-Court Grid (`y = 0..670`, `x = 0..518`):
  - Columns: `x = 0 | 172.67 | 345.33 | 518`
  - Rows: `y = 0` (13.40m Back) `| 223.33` (11.1667m) `| 446.67` (8.9333m) `| 670` (6.70m Net/Front)
- Broadcast Net Band (`y = 670`): spans `x = -62` to `x = 580` (posts at `x = -64` and `x = 582`, safely inside `[-100, 618]`).

**Layer Order (bottom → top):**
1. `court-runoff` — Arena surround rect filling full `VIEWBOX`
2. `court-surface` — Full doubles tournament mat rect (`-46, 0, 610, 1340`)
3. `doubles-alley-dimming` — Subtle translucent dark rects over the two `0.46m` side alleys (making the `5.18m` singles court pop)
4. `doubles-tramlines` — Crisp solid white outer doubles boundary (`-46, 0, 610, 1340`), doubles back service lines (`y=76`, `y=1264`), and short service line alley extensions (`stroke="#FFFFFF"`, `strokeWidth="3.5"`, `strokeOpacity="0.88"`)
5. `far-court-grid` — Subtle dashed 3×3 cell dividers (`rgba(255,255,255,0.34)`, `strokeWidth="2.5"`, `strokeDasharray="10 8"`), optional crisp active-zone cell outline when `activeTargetZone` is set, and 9 two-line plain-language `<text>` labels with `<tspan>` + `paintOrder="stroke"` contrast halo
6. `singles-lines` — Official solid white singles rectangle (`0, 0, 518, 1340`), short service lines (`y=472`, `y=868`), and center service lines (`stroke="#FFFFFF"`, `strokeWidth="4.5"`)
7. `net-line` — Broadcast Net Band (dark mesh shadow band + fine mesh lines + crisp white 8px top tape + compact dark metallic net posts outside doubles sidelines)
8. `{children}` (`CourtOverlay`) — `target-zone-highlight` (`fillOpacity={0.22}`), trajectory arrows, pulsing target reticle, T-point recovery cue
9. `puck-shuttle` — Recognizable white badminton shuttlecock silhouette (when `independentShuttle` is true)
10. `puck-opponent` — Broadcast High-Contrast Cobalt Blue token (`Opp`)
11. `puck-player` — Broadcast High-Contrast Warm Amber/Gold token (`Me`)

### Pattern 2: Locked Color & Contrast Token Specification (`themeTokens.ts`)
All contrast ratios verified using WCAG 2.1 relative luminance formula ($L = 0.2126 R + 0.7152 G + 0.0722 B$):

#### Court SVG Palette (`COURT_PALETTE`)
| Token | Green Theme (BWF Broadcast Arena) | Dark Theme (Night-Arena Deep Emerald) | Contrast / Rationale |
|-------|-----------------------------------|---------------------------------------|----------------------|
| `runoff` | `#1E293B` (Slate 800) | `#020617` (Slate 950) | Deep arena surround framing the court mat without harsh black-on-light contrast |
| `surface` | `#0D6E5B` (BWF Emerald-Teal) | `#0A3D36` (Deep Muted Emerald) | White `#FFFFFF` lines achieve **6.2:1** on `#0D6E5B` and **12.1:1** on `#0A3D36` (WCAG AA+/AAA) |
| `alleyDim` | `rgba(2, 6, 23, 0.26)` | `rgba(2, 6, 23, 0.38)` | Subtly dims `0.46m` doubles side alleys so singles boundaries pop |
| `lineWhite` | `#FFFFFF` | `#F1F5F9` | Crisp regulation BWF lines; low-glare off-white in dark mode |
| `netTape` | `#FFFFFF` | `#E2E8F0` | Broadcast top tape with dark mesh shadow band `rgba(2, 6, 23, 0.48)` |
| `netPost` | `#334155` (ring `#94A3B8`) | `#1E293B` (ring `#64748B`) | Compact dark metallic posts outside doubles sidelines |
| `zoneLabel` | `rgba(255, 255, 255, 0.76)` | `rgba(241, 245, 249, 0.68)` | Active zone boosts to `0.98`; `paintOrder="stroke"` dark halo `rgba(2, 6, 23, 0.45)` ensures outdoor legibility |
| `meFill` / `meText` | `#F59E0B` / `#0F172A` | `#F59E0B` / `#0F172A` | Warm amber/gold token + crisp white ring; `#0F172A` on `#F59E0B` = **9.16:1** (WCAG AAA) |
| `oppFill` / `oppText` | `#1D4ED8` / `#FFFFFF` | `#2563EB` / `#FFFFFF` | Cobalt blue token + crisp white ring; `#FFFFFF` on `#1D4ED8` = **6.70:1** (WCAG AA+); `#2563EB` = **5.17:1** |

#### Coaching Chrome Palette (`CHROME_TOKENS`)
| Surface / Role | Green Theme (Warm-Neutral Light) | Dark Theme (Matte Broadcast Slate) | WCAG Contrast |
|----------------|----------------------------------|------------------------------------|---------------|
| Root App Background | `bg-[#1E293B]` | `bg-[#020617]` | Matches `court-runoff` seamlessly across all mobile aspect ratios |
| Primary Bar / Sheet Surface | `bg-stone-50/95 border-stone-300 text-slate-900` | `bg-slate-900/95 border-slate-800 text-slate-100` | `slate-900` on `stone-50` = **17.4:1**; `slate-100` on `slate-900` = **15.8:1** |
| Secondary Card / Input Surface | `bg-white border-stone-200` / `bg-stone-100` | `bg-slate-950/60 border-slate-800` / `bg-slate-800` | Crisp elevation without dark neon borders |
| Muted / Helper Text | `text-slate-600` | `text-slate-300` / `text-slate-400` | `slate-600` on `stone-50` = **7.2:1** (WCAG AAA) |
| Active Interactive Accent (Tournament Emerald) | `bg-emerald-700 text-white` / `border-emerald-700 bg-emerald-50 text-emerald-900` | `bg-emerald-600 text-white` / `border-emerald-500 bg-emerald-500/15 text-emerald-300` | `#FFFFFF` on `#047857` (`emerald-700`) = **5.48:1** (WCAG AA+) |
| Restrained Warm Gold Highlight | `border-amber-600/40 bg-amber-50 text-amber-900` | `border-amber-400/45 bg-amber-400/15 text-amber-300` | Replaces harsh `#FACC15` neon yellow while preserving warm coaching emphasis |
| Focus Ring | `focus-visible:ring-emerald-600` | `focus-visible:ring-emerald-400` | High-visibility keyboard/a11y focus indicator |
| Status Pill (`ready`/`offline`) | `border-emerald-600/35 bg-emerald-50 text-emerald-800` | `border-emerald-500/40 bg-emerald-500/15 text-emerald-300` | Preserves `dotClass` (`bg-emerald-400`, `bg-amber-400`, `bg-slate-400`) |

### Pattern 3: Shared Zone Label Helper (`frontend/src/utils/zoneLabels.ts`)
```typescript
import type { Language } from '../types/tactical';

export interface ZoneLabelEntry {
  readonly line1: string;
  readonly line2: string;
  readonly full: string;
}

const ZONE_LABELS_EN: Record<number, ZoneLabelEntry> = {
  1: { line1: 'Front', line2: 'Left', full: 'Front Left' },
  2: { line1: 'Front', line2: 'Center', full: 'Front Center' },
  3: { line1: 'Front', line2: 'Right', full: 'Front Right' },
  4: { line1: 'Mid', line2: 'Left', full: 'Mid Left' },
  5: { line1: 'Mid', line2: 'Center', full: 'Mid Center' },
  6: { line1: 'Mid', line2: 'Right', full: 'Mid Right' },
  7: { line1: 'Back', line2: 'Left', full: 'Back Left' },
  8: { line1: 'Back', line2: 'Center', full: 'Back Center' },
  9: { line1: 'Back', line2: 'Right', full: 'Back Right' },
};

export function getZoneLabelParts(
  zone: number,
  _language: Language = 'en'
): ZoneLabelEntry {
  const safeZone = Number.isInteger(zone) ? zone : Math.trunc(zone);
  return (
    ZONE_LABELS_EN[safeZone] ?? {
      line1: 'Out',
      line2: '',
      full: 'Out of Bounds',
    }
  );
}

export function getZoneLabel(zone: number, language: Language = 'en'): string {
  return getZoneLabelParts(zone, language).full;
}
```
*Phase 16 readiness:* Adding `id`, `ms`, and `th` dictionaries inside `zoneLabels.ts` in Phase 16 automatically localizes both `CourtCanvas` and `CoachingPeekBar` without changing any component signatures.

### Anti-Patterns to Avoid
- **Dynamic Tailwind class string interpolation** (e.g., `` `bg-${color}-700` ``): Tailwind 3.4's static content scanner will purge dynamically constructed class names, causing unstyled transparent panels in production builds. Always write full literal class strings inside `themeTokens.ts`.
- **Heavy SVG `<filter>` blur effects on draggable pucks**: Causes jank on low-end Android phones during 60Hz dragging. Use simple offset `<circle fill="rgba(2, 6, 23, 0.35)" />` primitives instead.
- **Modifying `VIEWBOX` or `metersToSvg()`/`svgToMeters()`**: Any change to `VIEWBOX` (`-100 -100 718 1540`) breaks pointer drag calibration and `courtGeometry.test.ts`.
- **Changing `getConfidenceColor()` hex codes (`#22C55E`, `#F59E0B`, `#F97316`)**: `CourtOverlay.test.tsx` explicitly asserts those exact stroke hexes on `trajectory-arrow-1/2/3`, and win-probability confidence colors are intentionally distinct from the `Me` (amber) / `Opp` (cobalt) / `Emerald` chrome accents.
- **Changing copy strings that belong to Phase 16 (`UX-03`)**: Keep existing label text in `SettingsDrawer.tsx` (`Tournament Green`, `High-Contrast Dark`, `Acting Score`, `Ball Round`, `Video Analysis (v2 Preview)`) unchanged so Phase 14/existing tests remain green; Phase 16 handles the 4-language plain-language copy overhaul.

---

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Court coordinate math & zone boundaries | Hardcoded pixel numbers inside `CourtCanvas.tsx` | `COURT`, `VIEWBOX`, `metersToSvg()` from `frontend/src/utils/courtGeometry.ts` | Guarantees pixel-perfect alignment between BWF lines, 9-zone dividers, `CourtOverlay` highlights, and `useCourtPointers` drag math across all viewports. |
| Theme CSS engine or context provider | Custom CSS-in-JS runtime or React Context wrapper | Pure `theme: CourtTheme` prop + static `themeTokens.ts` map | Only 6 direct child components of `App.tsx` need `theme`; passing `theme={board.theme}` keeps bundle size tiny and makes every component trivially unit-testable in isolation. |
| Custom SVG icon paths for UI chrome | Hand-coded `<svg>` icons in buttons | Existing `lucide-react` icons | Already installed and tree-shaken; only the badminton shuttlecock silhouette on the court SVG should be custom inline SVG (Lucide has no shuttlecock icon). |

---

## Runtime State Inventory

Phase 15 is a visual redesign and display-label upgrade (`Zone 1–9` → `Front Left`..`Back Right`), not a schema or key rename. Verified across all 5 runtime state categories:

| Category | Items Found | Action Required |
|----------|-------------|-----------------|
| **Stored data** | `localStorage` keys `shuttlecoach.settings.v1` (stores `theme: 'green' \| 'dark'`) and `shuttlecoach.weakness.v1` (stores numeric `zone: 1..9`). | None — `CourtTheme` union (`'green' \| 'dark'`) and numeric zone IDs (`1..9`) are unchanged. |
| **Live service config** | None — purely client-side PWA frontend visual layer. | None. |
| **OS-registered state** | None — browser PWA only. | None. |
| **Secrets/env vars** | None — zero env vars referenced by visual/theme layer. | None. |
| **Build artifacts** | `frontend/dist/` and Workbox precache manifest cache compiled CSS/JS and `index.html` (`theme-color`). | Automatic regeneration via `npm run build` (`vite build` + `VitePWA`). |

---

## Common Pitfalls

### Pitfall 1: Existing Unit Test Regressions on Color Hexes & Zone Numbers
**What goes wrong:** Updating `CourtCanvas.tsx` colors and zone labels will immediately break 3 existing assertions in `frontend/src/components/CourtCanvas.test.tsx`:
- Lines 15–17: `expect(screen.getByText(String(zone))).toBeInTheDocument()` (raw `1`–`9` numbers removed by **D-06**).
- Lines 25–26: `expect(runoff).toHaveAttribute('fill', '#14532D')` and `expect(surface).toHaveAttribute('fill', '#1B6B3A')` (updated by **D-01**).
- Line 35: `expect(surface).toHaveAttribute('fill', '#0F172A')` (updated by **D-02**).
**How to avoid:** Update `CourtCanvas.test.tsx` in the same task/plan as `CourtCanvas.tsx` to assert the new BWF Broadcast Arena / Night-Arena Deep Emerald hex tokens, all 9 plain-language two-line zone labels, `doubles-alley-dimming`, Broadcast Net Band, broadcast player tokens, and shuttlecock silhouette.

### Pitfall 2: Double-Shading Active Target Zone (`CourtCanvas` + `CourtOverlay`)
**What goes wrong:** `CourtOverlay.tsx` already renders `<rect data-testid="target-zone-highlight" data-zone={...} fill={activeColor} fillOpacity={0.22} />`. Adding a second translucent zone fill in `CourtCanvas` causes muddy double-blending and/or duplicate `data-testid="target-zone-highlight"` failures.
**How to avoid:** Keep `target-zone-highlight` (`fillOpacity={0.22}`) owned by `CourtOverlay.tsx` (preserving `CourtOverlay.test.tsx` 100%). Pass `activeTargetZone?: number | null` to `CourtCanvas` solely to render a crisp subtle inner cell highlight border (`stroke="rgba(255,255,255,0.65)"`) and elevate that cell's two-line label opacity (`0.98` vs `0.72`).

### Pitfall 3: Low-Contrast Status Pills on Warm-Neutral Light Chrome
**What goes wrong:** `OFFLINE_STATUS_META[state].pillClass` in `useOfflineStatus.ts` uses `text-emerald-300`, `text-amber-300`, and `text-slate-300`, designed exclusively for `bg-slate-900`. Rendered on `bg-stone-50` in Green theme, light-300 text becomes unreadable outdoors (~1.6:1 contrast).
**How to avoid:** Provide theme-aware status pill classes (`light` vs `dark`) via `themeTokens.ts` (or `pillClassByTheme` in `useOfflineStatus.ts`), while keeping `dotClass` (`bg-amber-400`, `bg-emerald-400`, `bg-slate-400`) untouched so `TopCornerControls.test.tsx` continues to pass.

### Pitfall 4: Breaking `CoachingPeekBar`, `TopCornerControls`, `SettingsDrawer`, or `AudioCueBanner` Phase 14 Layout Invariants
**What goes wrong:** While restyling chrome for Warm-Neutral Light / Matte Slate, accidentally removing `shrink-0`, `z-10`/`z-20`/`z-30`/`z-[70]`, `pb-[env(safe-area-inset-bottom)]`, `pt-[max(0.75rem,env(safe-area-inset-top))]`, `min-h-[48px]`, `min-w-[48px]`, `text-base` on `<select>`, `grid-cols-1 sm:grid-cols-2` on score steppers, or `touch-none` on `coaching-drag-handle`.
**How to avoid:** Keep structural/layout Tailwind classes fixed in each component and only swap surface/border/text/accent classes from `themeTokens.ts`. Run `npm test` after every component update.

### Pitfall 5: SVG Text Overflow in Narrow 360px Portrait Viewports
**What goes wrong:** Two-line zone labels (`Front / Center`, `Back / Center`) can collide with cell dividers or opponent pucks if `fontSize` is too large.
**How to avoid:** Each singles zone cell is `172.67 × 223.33` SVG units (`518 / 3` by `670 / 3`). Using `fontSize="22"` with `fontWeight="700"` and `letterSpacing="0.5"` keeps `"Center"` (~74 SVG units wide) well under 45% of cell width, leaving ample breathing room around the `Opp` puck (`r = 26`) and Phase 16 arrows.

---

## Code Examples

### Broadcast Player Tokens & Shuttlecock Silhouette (Lightweight SVG)
```tsx
{/* Opponent Position Puck (Broadcast Cobalt Token) */}
<g
  data-puck="opponent"
  data-testid="puck-opponent"
  transform={`translate(${opponentSvg.x}, ${opponentSvg.y})`}
  className="cursor-grab active:cursor-grabbing"
>
  <circle r="48" fill="transparent" pointerEvents="all" />
  <circle cy="3" r="28" fill="rgba(2, 6, 23, 0.36)" pointerEvents="none" />
  <circle r="26" fill={palette.oppFill} stroke="#FFFFFF" strokeWidth="4.5" />
  <text
    y="1"
    fill="#FFFFFF"
    fontSize="17"
    fontWeight="700"
    textAnchor="middle"
    dominantBaseline="central"
    pointerEvents="none"
  >
    Opp
  </text>
</g>

{/* My Position Puck (Broadcast Warm Gold Token) */}
<g
  data-puck="player"
  data-testid="puck-player"
  transform={`translate(${playerSvg.x}, ${playerSvg.y})`}
  className="cursor-grab active:cursor-grabbing"
>
  <circle r="48" fill="transparent" pointerEvents="all" />
  <circle cy="3" r="28" fill="rgba(2, 6, 23, 0.36)" pointerEvents="none" />
  <circle r="26" fill={palette.meFill} stroke="#FFFFFF" strokeWidth="4.5" />
  <text
    y="1"
    fill="#0F172A"
    fontSize="18"
    fontWeight="700"
    textAnchor="middle"
    dominantBaseline="central"
    pointerEvents="none"
  >
    Me
  </text>
</g>

{/* White Badminton Shuttlecock Silhouette */}
{independentShuttle && (
  <g
    data-puck="shuttle"
    data-testid="puck-shuttle"
    transform={`translate(${shuttleSvg.x}, ${shuttleSvg.y})`}
    className="cursor-grab active:cursor-grabbing"
  >
    <circle r="48" fill="transparent" pointerEvents="all" />
    <ellipse cx="0" cy="14" rx="11" ry="4" fill="rgba(2, 6, 23, 0.32)" pointerEvents="none" />
    {/* Feathered skirt */}
    <path
      d="M -14 -15 L 14 -15 L 8 4 L -8 4 Z"
      fill="#FFFFFF"
      stroke="#0F172A"
      strokeWidth="3.2"
      strokeLinejoin="round"
    />
    {/* Subtle feather ribs */}
    <line x1="-5" y1="-13" x2="-3" y2="3" stroke="#94A3B8" strokeWidth="1.5" />
    <line x1="0" y1="-13" x2="0" y2="3" stroke="#94A3B8" strokeWidth="1.5" />
    <line x1="5" y1="-13" x2="3" y2="3" stroke="#94A3B8" strokeWidth="1.5" />
    {/* Rounded cork tip + crimson BWF band */}
    <path
      d="M -8 4 A 8 8 0 0 0 8 4 Z"
      fill="#F8FAFC"
      stroke="#0F172A"
      strokeWidth="3.2"
      strokeLinejoin="round"
    />
    <line x1="-7" y1="4" x2="7" y2="4" stroke="#DC2626" strokeWidth="2.5" />
  </g>
)}
```

### Two-Line Plain-Language Zone Labels (`CourtCanvas.tsx`)
```tsx
{FAR_ZONE_CENTERS.map(({ zone, xM, yM }) => {
  const pos = metersToSvg(xM, yM);
  const { line1, line2 } = getZoneLabelParts(zone);
  const isActiveZone = activeTargetZone === zone;
  return (
    <text
      key={zone}
      data-testid={`zone-label-${zone}`}
      data-active={isActiveZone ? 'true' : 'false'}
      x={pos.x}
      y={pos.y}
      fill={isActiveZone ? '#FFFFFF' : palette.zoneLabel}
      stroke="rgba(2, 6, 23, 0.45)"
      strokeWidth="3"
      strokeLinejoin="round"
      paintOrder="stroke"
      fontSize="22"
      fontWeight="700"
      textAnchor="middle"
      dominantBaseline="central"
      pointerEvents="none"
    >
      <tspan x={pos.x} dy="-0.45em">{line1}</tspan>
      <tspan x={pos.x} dy="1.15em">{line2}</tspan>
    </text>
  );
})}
```

---

## Assumptions Log

| # | Claim | Section | Risk if Wrong |
|---|-------|---------|---------------|
| A1 | Secondary modals (`LiveCameraModal`, `VideoAnalysisModal`, `CourtCalibrationModal`, `DrillPlanModal`) can keep their existing dark slate styling with optional `#FACC15` → emerald/amber accent polish without refactoring their modal structure (which moves to Phase 17). | User Constraints (Discretion) | Low — explicitly permitted under `15-CONTEXT.md` Discretion. |

All factual claims about existing files, versions, test suites, SVG geometry, and bundle sizes were verified directly against the repository in this session.

---

## Environment Availability

| Dependency | Required By | Available | Version | Fallback |
|------------|------------|-----------|---------|----------|
| Node.js | Vite build & Vitest suite | ✓ | `v20.20.2` `[VERIFIED]` | — |
| npm | Script execution (`npm test`, `npm run build`, `npm run typecheck`) | ✓ | `10.8.2` `[VERIFIED]` | — |
| Vitest | Automated unit/component verification | ✓ | `3.2.7` `[VERIFIED]` | — |

---

## Validation Architecture

### Test Framework
| Property | Value |
|----------|-------|
| Framework | Vitest `3.2.7` + `@testing-library/react` `16.3.0` + `jsdom` `25.0.1` |
| Config file | `frontend/vite.config.ts` (`test.environment = 'jsdom'`, `setupFiles = './src/test/setup.ts'`) |
| Quick run command | `cd frontend && npx vitest run src/components/CourtCanvas.test.tsx src/components/CoachingPeekBar.test.tsx src/components/TopCornerControls.test.tsx src/components/RadialStrokeWheel.test.tsx src/components/SettingsDrawer.test.tsx src/components/AudioCueBanner.test.tsx src/App.test.tsx` |
| Full suite command | `cd frontend && npm run typecheck && npm test && npm run build` |

### Phase Requirements → Test Map
| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| `COURT-01` | Authentic BWF emerald-teal mat (Green) & Night-Arena Deep Emerald (Dark), solid white regulation lines, dimmed doubles alleys, Broadcast Net Band, broadcast `Me`/`Opp` tokens, white shuttlecock silhouette | unit | `cd frontend && npx vitest run src/components/CourtCanvas.test.tsx` | ✅ (update assertions) |
| `COURT-01` | Cohesive Warm-Neutral Light (Green) & Matte Broadcast Slate (Dark) coaching chrome across `App`, `TopCornerControls`, `CoachingPeekBar`, `RadialStrokeWheel`, `SettingsDrawer`, `AudioCueBanner`, zero neon `#FACC15` in primary chrome | unit | `cd frontend && npx vitest run src/App.test.tsx src/components/TopCornerControls.test.tsx src/components/CoachingPeekBar.test.tsx src/components/RadialStrokeWheel.test.tsx src/components/SettingsDrawer.test.tsx src/components/AudioCueBanner.test.tsx` | ✅ (extend with theme assertions) |
| `COURT-02` | Shared `zoneLabels.ts` maps Zones `1–9` to `Front Left`..`Back Right` with safe fallback for `10`/`NaN` | unit | `cd frontend && npx vitest run src/utils/zoneLabels.test.ts` | ❌ Wave 0 (new test file) |
| `COURT-02` | 9 clearly delineated far-court zones render two-line plain-language labels (`Front / Left`..`Back / Right`), active target zone highlights, and `CoachingPeekBar` displays matching plain-language zone names instead of `Zone N` | unit | `cd frontend && npx vitest run src/components/CourtCanvas.test.tsx src/components/CoachingPeekBar.test.tsx` | ✅ (update & extend) |
| `COURT-01` / Budget | Production main-shell bundle remains `<= 200 KB` gzipped and TypeScript compiles cleanly | build smoke | `cd frontend && npm run typecheck && npm run build` | ✅ |

### Sampling Rate
- **Per task commit:** Targeted `npx vitest run <modified-test-files>` (< 10s)
- **Per wave merge:** `cd frontend && npm run typecheck && npm test`
- **Phase gate:** Full suite green (`26+` test files, `119+` tests) + `npm run build` gzipped bundle check before `/gsd-verify-work`

### Wave 0 Gaps
- [ ] `frontend/src/utils/zoneLabels.test.ts` — unit tests for `getZoneLabel()` and `getZoneLabelParts()` covering Zones `1–9` and out-of-bounds/NaN fallbacks (`COURT-02`).

---

## Security Domain

### Applicable ASVS Categories
| ASVS Category | Applies | Standard Control |
|---------------|---------|-----------------|
| V2 Authentication | no | Pure client-side offline PWA UI layer; no auth flows. |
| V3 Session Management | no | No server sessions; theme preference stored locally in `localStorage`. |
| V4 Access Control | no | No multi-user or privileged endpoints touched. |
| V5 Input Validation | yes | Type-safe `CourtTheme = 'green' \| 'dark'` union with fallback to `'green'` in `themeTokens.ts`; finite integer clamping/fallback in `getZoneLabel(zone)` for out-of-range/NaN zone values; React JSX auto-escaping on all SVG `<text>`/`<tspan>` labels (zero `dangerouslySetInnerHTML`). |
| V6 Cryptography | no | No cryptographic operations. |

### Known Threat Patterns for React + Inline SVG Frontend
| Pattern | STRIDE | Standard Mitigation |
|---------|--------|---------------------|
| SVG/DOM XSS via unsanitized label injection | Tampering | All zone labels and chrome strings are static TypeScript constants rendered as React JSX text nodes; never use `dangerouslySetInnerHTML` or raw `innerHTML`. |
| Invalid `localStorage` theme value crashing render | Denial of Service | Index `COURT_PALETTE[theme] ?? COURT_PALETTE.green` and `CHROME_TOKENS[theme] ?? CHROME_TOKENS.green` defensively. |

---

## Sources

### Primary (HIGH confidence)
- Codebase inspection: `frontend/src/components/CourtCanvas.tsx`, `CourtOverlay.tsx`, `TopCornerControls.tsx`, `CoachingPeekBar.tsx`, `RadialStrokeWheel.tsx`, `SettingsDrawer.tsx`, `AudioCueBanner.tsx`, `App.tsx`, `utils/courtGeometry.ts`, `hooks/useOfflineStatus.ts`, `package.json`, `vite.config.ts`, `index.css`.
- Existing test suite verification: `npm test` executed in `frontend/` (26 test files, 119/119 tests passing).
- Phase context & project requirements: `.planning/phases/15-authentic-bwf-tournament-court-visual-redesign/15-CONTEXT.md`, `.planning/REQUIREMENTS.md`, `.planning/ROADMAP.md`, `GEMINI.md`.

### Secondary (MEDIUM confidence)
- BWF Laws of Badminton (Law 1 — Court and Court Equipment: `6.10m × 13.40m` doubles, `5.18m` singles, `0.46m` side alleys, `0.76m` back doubles service line, `1.98m` short service line, `40mm` solid white lines) — cross-verified against `frontend/src/utils/courtGeometry.ts`.

---

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH — verified directly from `frontend/package.json` and existing passing test suite; zero new dependencies.
- Architecture: HIGH — every affected component, prop interface, SVG coordinate, and existing test assertion was inspected directly.
- Pitfalls: HIGH — exact failing test lines, `CourtOverlay` double-highlight risk, and light-mode status pill contrast trap identified from live source code.

**Research date:** 2026-12-04
**Valid until:** 2027-01-03 (30 days — stable frontend stack)
