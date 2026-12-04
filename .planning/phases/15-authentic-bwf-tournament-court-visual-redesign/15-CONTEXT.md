# Phase 15: Authentic BWF Tournament Court & Visual Redesign - Context

**Gathered:** 2026-12-04
**Status:** Ready for planning

<domain>
## Phase Boundary

Redesign the tactical SVG court and primary coaching chrome to an authentic, outdoor-legible BWF Tournament Court aesthetic with 9 clearly delineated plain-language tactical zones and cohesive Green/Dark themes (`COURT-01`, `COURT-02`):
- Authentic BWF emerald/teal tournament mat with deep slate/charcoal arena surround, crisp solid white regulation singles/doubles lines, subtly dimmed doubles alleys, and a realistic broadcast net band.
- 9 clearly bounded tactical zones (Front / Mid / Back × Left / Center / Right) on the far target half with crisp boundary guides, unobtrusive two-line plain-language labels, active target zone highlighting, and matching plain-language zone names in `CoachingPeekBar`.
- High-contrast broadcast-style player (`Me`, `Opp`) tokens and recognizable white badminton shuttlecock silhouette.
- Cohesive Warm-Neutral Light chrome in Green theme (for outdoor sunlight legibility) and Matte Broadcast Slate chrome in Dark theme across the main shell and primary sheets (`TopCornerControls`, Action Strip, `CoachingPeekBar`, `RadialStrokeWheel`, `SettingsDrawer`, `AudioCueBanner`), replacing generic dark-neon `#FACC15` styling.

Out of scope for Phase 15: Incoming shot arrow, numbered `#1`/`#2`/`#3` return arrows with win-percentage pill badges, and full 4-language plain-language localization dictionary (Phase 16); persistent collapsible Live Camera / Video Analysis Media Dock (Phase 17); automated multi-viewport Playwright QA suite and real-device QA protocol (Phase 18).

</domain>

<decisions>
## Implementation Decisions

### BWF Court Mat & Net Styling
- **D-01:** Use a **BWF Broadcast Arena** palette for the default Green theme — deep slate/charcoal arena run-off surround framing a rich emerald-teal tournament court mat (BWF Super 1000 / Yonex style) with subtly darkened doubles alleys.
- **D-02:** Use a **Night-Arena Deep Emerald** palette for the Dark theme — deep obsidian arena surround with a darker, low-glare muted emerald-teal court surface so the court retains authentic badminton identity in dark mode without neon styling.
- **D-03:** Render all official regulation BWF court lines as **crisp solid white lines** (both singles and doubles boundaries, short service lines, center service lines, and back doubles service lines), and apply a **subtle translucent dark dimming shade over the 0.46m doubles side alleys** (and optional back doubles strip) so singles boundaries pop immediately.
- **D-04:** Upgrade the center net (`y = 6.70m`) to a **Broadcast Net Band** — crisp white top tape, subtle dark net mesh band/shadow beneath, and compact dark metallic net posts positioned outside the doubles sidelines.

### 9-Zone Grid & Plain-Language Labels
- **D-05:** Render the 9-zone tactical grid on the **far (opponent) target half only** (matching Zones 1–9 in `discretizeZone()` and the ML model), keeping the near half uncluttered for dragging `Me` and `Shuttle`.
- **D-06:** Replace raw numbers `1`–`9` inside the 9 far-court cells with **two-line plain-language labels** (`Front / Left`, `Front / Center`, `Front / Right`, `Mid / Left`, `Mid / Center`, `Mid / Right`, `Back / Left`, `Back / Center`, `Back / Right`) styled at legible, unobtrusive contrast so they remain readable outdoors without obscuring player pucks or Phase 16 trajectory arrows.
- **D-07:** Highlight the **active recommended target zone** (corresponding to `activeRank`'s `landing_zone`) with a **subtle translucent highlight fill** on the court mat so the player's eye locks onto the target cell immediately.
- **D-08:** Sync `CoachingPeekBar` zone badges (both collapsed header and expanded `#1`/`#2`/`#3` candidate cards) to display matching plain-language zone names (`Front Left`, `Mid Center`, `Back Right`, etc.) instead of `Zone 1`–`Zone 9` via a single shared zone-label helper ready for Phase 16's 4-language localization.

### Player & Shuttle Puck Styling
- **D-09:** Redesign `Me` and `Opp` markers as **Broadcast High-Contrast Tokens** — solid filled circular tokens with crisp white outer rings and subtle drop shadows for outdoor sunlight legibility (preserving existing `48px` transparent touch hit targets and `data-puck` / `data-testid` attributes).
- **D-10:** Color-code `Me` in **warm amber/gold** (dark high-contrast `"Me"` label) and `Opp` in **crisp cobalt / sky blue** (white `"Opp"` label) so both contrast cleanly against the emerald mat and never clash with green/amber/red win-probability confidence indicators.
- **D-11:** Replace the flat yellow diamond shuttle marker (`puck-shuttle`) with a **recognizable white badminton shuttlecock silhouette** (feathered skirt + cork tip with a crisp dark contrast outline).

### Coaching Chrome & Theme Cohesion
- **D-12:** Differentiate chrome surface polarity by theme: **Warm-Neutral Light chrome** (crisp off-white/stone surfaces with deep charcoal text and clean slate borders) in the default **Green** theme for outdoor daylight readability, and **Matte Broadcast Slate chrome** (refined dark slate surfaces without neon glow) in the **Dark** theme.
- **D-13:** Replace the ubiquitous `#FACC15` neon-yellow accent across chrome with a **Tournament Emerald + Restrained Warm Gold** palette — BWF emerald-teal for active interactive states (selected persona pill, active candidate card border, focus rings) paired with muted warm gold for key coaching highlights.
- **D-14:** Apply the unified Green/Dark theme tokens across the **main shell and primary sheets** — `TopCornerControls` (Header Bar), `App.tsx` (Row 4 Action Strip & root background), `CoachingPeekBar` (collapsed bar + expanded overlay sheet), `RadialStrokeWheel` (shot selector sheet), `SettingsDrawer`, and `AudioCueBanner`.

### the agent's Discretion
- Exact hex/Tailwind color token values within the locked BWF Broadcast Arena / Night-Arena Deep Emerald / Warm-Neutral Light / Matte Slate palettes, ensuring WCAG AA+ outdoor contrast and crisp alignment across `360×640` through `428×926` viewports.
- Exact SVG filter/drop-shadow implementation (preferring lightweight SVG primitives without heavy blur cost on budget mobile GPUs) and shared helper module structure for zone names and theme tokens.
- Keeping `LiveCameraModal`, `VideoAnalysisModal`, `CourtCalibrationModal`, and `DrillPlanModal` visually coherent without refactoring their modal/dock architecture (which belongs to Phase 17).

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Milestone & Phase Requirements
- `.planning/ROADMAP.md` — Phase 15 goal, dependencies, and 3 success criteria
- `.planning/REQUIREMENTS.md` — `COURT-01`, `COURT-02`, and out-of-scope guardrails (`<= 200 KB` gzipped main shell, no 3D court, no heavy UI libraries)
- `.planning/PROJECT.md` — Core constraints (outdoor grassroots legibility, offline-first PWA, budget mobile phones)
- `.planning/phases/14-codebase-reliability-fixes-zero-clipping-mobile-shell/14-CONTEXT.md` — Locked 4-row `h-[100dvh]` shell, Action Strip placement, overlay-expanding `CoachingPeekBar`, and 2-column shot selector grid

### Primary Source Files Affected
- `frontend/src/components/CourtCanvas.tsx` — BWF court mat, arena surround, solid regulation lines, dimmed doubles alleys, Broadcast Net Band, 9-zone plain-language grid + active zone highlight, broadcast `Me`/`Opp` tokens, white shuttlecock silhouette
- `frontend/src/utils/courtGeometry.ts` — Official BWF court dimensions (`5.18m × 13.40m`, `0.46m` doubles alley, `0.76m` back doubles, `discretizeZone()` 1–9 mapping)
- `frontend/src/App.tsx` — Root shell background, theme propagation to chrome & sheets, Row 4 Action Strip styling, passing active `landing_zone` to `CourtCanvas`
- `frontend/src/components/TopCornerControls.tsx` — Theme-aware Header Bar (Warm-Neutral Light in Green, Matte Slate in Dark, Tournament Emerald active persona pill)
- `frontend/src/components/CoachingPeekBar.tsx` — Theme-aware collapsed bar & expanded overlay sheet, plain-language zone names synced with court grid
- `frontend/src/components/RadialStrokeWheel.tsx` — Theme-aware responsive 2-column shot selector sheet
- `frontend/src/components/SettingsDrawer.tsx` — Theme-aware settings drawer chrome
- `frontend/src/components/AudioCueBanner.tsx` — Theme-aware high-contrast bounded toast
- `frontend/src/index.css` — CSS custom properties or reduced-motion safe styling if needed

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- `frontend/src/utils/courtGeometry.ts`: Already defines exact BWF dimensions (`COURT.widthM`, `COURT.lengthM`, `COURT.netYM`, `COURT.shortServiceOffsetM`, `COURT.doublesAlleyM`, `COURT.doublesBackM`), `VIEWBOX` (`-100 -100 718 1540`), `metersToSvg()`, `svgToMeters()`, and `discretizeZone()` (Zones 1–9).
- `frontend/src/types/tactical.ts`: Already defines `CourtTheme = 'green' | 'dark'`, persisted in `useTacticalBoard.ts` and toggled in `SettingsDrawer.tsx`.
- `frontend/src/components/CourtCanvas.tsx`: Already structures SVG layers cleanly (runoff → surface → doubles → far-court grid → singles lines → net → `{children}` (`CourtOverlay`) → shuttle → opponent → player) with `data-testid` hooks (`court-runoff`, `court-surface`, `doubles-tramlines`, `far-court-grid`, `singles-lines`, `net-line`, `puck-shuttle`, `puck-opponent`, `puck-player`).

### Established Patterns
- Tailwind CSS 3.4 utility classes + Lucide React icons; zero external UI/animation libraries (must stay well within the `<= 200 KB` gzipped main-shell budget).
- `preserveAspectRatio="xMidYMid meet"` inside `flex-1 min-h-0` Court Stage (`App.tsx`) — all SVG geometry must remain inside `VIEWBOX` (`-100 -100 718 1540`) so `svgToMeters()` pointer drag math stays 100% accurate.
- Existing `data-testid` attributes and `min-h-[48px]` touch targets must be preserved so Vitest unit tests remain green (updating assertions where `Zone N` text changes to plain-language zone names).

### Integration Points
- `CourtCanvas` can accept an optional `activeTargetZone?: number | null` prop (from `activeCandidate.landing_zone` in `App.tsx`) to render the subtle active-zone mat highlight without coupling `CourtCanvas` to recommendation internals.
- A lightweight shared helper (e.g., `getZoneLabel(zone: number)` in `courtGeometry.ts` or a dedicated `zoneLabels.ts`) will serve both `CourtCanvas.tsx` (two-line SVG labels) and `CoachingPeekBar.tsx` (inline badge text), giving Phase 16 a single clean hook to localize zone names across `EN`/`ID`/`MS`/`TH`.
- `TopCornerControls`, `CoachingPeekBar`, `RadialStrokeWheel`, and `AudioCueBanner` currently do not receive `theme` as a prop — passing `theme={board.theme}` (or setting a root `data-theme` / theme-class helper) cleanly unlocks Green (Warm-Neutral Light) vs Dark (Matte Slate) chrome.

</code_context>

<specifics>
## Specific Ideas

- BWF Super 1000 / Yonex tournament broadcast look: deep charcoal/slate arena surround framing a rich emerald-teal mat with crisp solid white regulation lines and subtly dimmed doubles alleys.
- Outdoor sunlight legibility is a top priority for grassroots players and school coaches: warm-neutral light chrome in the default Green theme, solid high-contrast broadcast tokens with white outer rings for `Me` (warm amber/gold) and `Opp` (cobalt/sky blue), and a recognizable white badminton shuttlecock silhouette.

</specifics>

<deferred>
## Deferred Ideas

- **Separate Player vs. Coach role modes:** Split player-focused controls and coach-focused controls into distinct modes so everything is not packed into one interface — future phase / v2.2 roadmap backlog.
- **Modal close/reopen reliability & non-obstructive overlays audit:** Audit every modal (`LiveCameraModal`, `VideoAnalysisModal`, `CourtCalibrationModal`, `DrillPlanModal`, `SettingsDrawer`) for cases where closing breaks subsequent reopening or obstructs the court underneath — directly addressed by Phase 17 (Persistent Collapsible Split / Mini-Player Media Dock) and Phase 18 (Automated Multi-Viewport Playwright E2E Suite & Real-Device QA).

</deferred>

---

*Phase: 15-authentic-bwf-tournament-court-visual-redesign*
*Context gathered: 2026-12-04*
