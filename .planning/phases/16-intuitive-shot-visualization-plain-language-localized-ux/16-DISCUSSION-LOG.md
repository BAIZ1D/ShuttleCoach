# Phase 16: Intuitive Shot Visualization & Plain-Language Localized UX - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md — this log preserves the alternatives considered.

**Date:** 2026-12-04
**Phase:** 16-intuitive-shot-visualization-plain-language-localized-ux
**Areas discussed:** Incoming shot arrow & label, Return arrows & tappable pill badges, Plain-language copy & playstyle names, 4-language localization scope (EN/ID/MS/TH)

---

## Incoming shot arrow & label

### Visual style for Opponent → Shuttle arrow

| Option | Description | Selected |
|--------|-------------|----------|
| Cobalt/sky-blue dashed arc matching Opp puck | Visually ties incoming shot to Opponent and never clashes with green/amber/orange return arrows | ✓ |
| Crisp white/ice-silver dashed arc with dark outline | Neutral broadcast look without adding another accent hue | |
| Red/coral dashed arc | Signals incoming threat/attack (may be close to low-win orange returns) | |
| You decide | Agent discretion | |

**User's choice:** Cobalt/sky-blue dashed arc matching the Opp puck.

### Incoming stroke label positioning & style

| Option | Description | Selected |
|--------|-------------|----------|
| Compact cobalt-tinted pill at arc midpoint (`↓ Clear`) | Non-interactive so it never interferes with dragging pucks | ✓ |
| Labeled pill near Opp puck (`Incoming: Clear`) | Keeps mid-court and net band completely clear | |
| Minimal floating text with dark halo along arrow path | Lightest visual footprint, less prominent outdoors | |
| You decide | Agent discretion | |

**User's choice:** Compact cobalt-tinted pill at the arc midpoint showing an incoming icon + localized stroke name (e.g., `↓ Clear`), non-interactive.

### Serve Start behavior (`code = 10`)

| Option | Description | Selected |
|--------|-------------|----------|
| Hide incoming arrow on Serve Start | Only show the 3 serve placement arrows since no opponent shot arrived yet | ✓ |
| Still show muted Opp → Shuttle arrow labeled "Serve" | Keeps visual layout identical across states | |
| Show subtle "Serve Start" badge near Me/Shuttle puck | No Opponent → Shuttle arrow | |
| You decide | Agent discretion | |

**User's choice:** Hide the incoming arrow on Serve Start — only show the 3 serve placement arrows.

---

## Return arrows & tappable pill badges

### Visual differentiation of `#1`, `#2`, `#3` return arrows

| Option | Description | Selected |
|--------|-------------|----------|
| Win-probability confidence colors synced with CoachingPeekBar | Active is thick solid + bright arrowhead + pulsing reticle; alternatives are dashed/lower-opacity + arrowheads + subtle landing rings | ✓ |
| Rank-based color coding | `#1` emerald/gold, `#2` amber, `#3` slate-white | |
| Active uses win-probability color, inactive muted white/slate | Inactive options stay neutral until tapped | |
| You decide | Agent discretion | |

**User's choice:** Keep win-probability confidence colors synced with `CoachingPeekBar`, with thick solid + pulsing reticle for active and dashed + arrowheads + subtle landing rings for alternatives.

### Tappable pill badge format

| Option | Description | Selected |
|--------|-------------|----------|
| All 3 pills show `#N Shot · XX%` | Active pill full-contrast highlighted, inactive pills slightly smaller/translucent | ✓ |
| Active `#1 Smash · 72%`, inactive compact `#2 61%` | Minimizes clutter on 360px screens, reveals shot name on tap | |
| Two-line mini-badges (`#1 72%` / shot name) | Narrower width near court sidelines | |
| You decide | Agent discretion | |

**User's choice:** All 3 pills show `#N Shot · XX%` with active full-contrast and inactive slightly smaller/translucent.

### Pill badge positioning & collision avoidance

| Option | Description | Selected |
|--------|-------------|----------|
| Anchor near each landing target ring | Offset slightly above/below with automatic SVG bounds clamping and vertical nudge separation | ✓ |
| Anchor along midpoint of each curved trajectory arrow | Naturally separates pills even when landing points are close | |
| Pin 3-pill strip in arena run-off above far baseline | Zero overlap on court, less direct spatial tie | |
| You decide | Agent discretion | |

**User's choice:** Anchor near each landing target ring with automatic SVG bounds clamping and vertical nudge separation when two pills overlap.

### Tap behavior on court pills

| Option | Description | Selected |
|--------|-------------|----------|
| Select rank & sync court + CoachingPeekBar header without auto-opening drawer | Keeps court unobstructed while comparing options | ✓ |
| Select on first tap; tapping already-active pill expands drawer | Two-tap expansion shortcut | |
| Select and auto-expand CoachingPeekBar | Immediate full detail view | |
| You decide | Agent discretion | |

**User's choice:** Always select that rank and sync the court + `CoachingPeekBar` header without auto-opening the drawer.

---

## Plain-language copy & playstyle names

### Top-left regional playstyle pills (`Neutral` / `INA` / `MAS` / `THA`)

| Option | Description | Selected |
|--------|-------------|----------|
| Plain localized country names (`All`, `Indonesia`, `Malaysia`, `Thailand`) | Compact responsive pill text fitting cleanly on 360px header row | ✓ |
| Flag + country name | Very clear visually; tighter padding on 360px | |
| Playstyle-descriptive labels (`Balanced`, `Attacking`, `Counter`, `Control`) | Removes country names/codes from header | |
| You decide | Agent discretion | |

**User's choice:** Plain localized country names — `All`, `Indonesia`, `Malaysia`, `Thailand`.

### Technical jargon replacement tone

| Option | Description | Selected |
|--------|-------------|----------|
| Friendly grassroots coaching terminology across entire UI | My Score, Rally Shot #, Court Line Setup, Voice Coaching, Online Sync, Match Video Analysis, Live Camera Coach, Practice Drills (drop all `(v2)` tags) | ✓ |
| Even simpler/shorter labels | Ultra-short labels for budget phones | |
| Formal badminton terms | Player Score, Rally Count, Camera Court Alignment, Spoken Cues | |
| You decide | Agent discretion | |

**User's choice:** Friendly grassroots coaching terminology across the entire UI.

### CoachingPeekBar candidate card stats & regional badge

| Option | Description | Selected |
|--------|-------------|----------|
| Plain localized labels (`Pro Pick XX%` + `Win XX%`, `+15% Net Shot (Indonesia style)`) | Localized across EN/ID/MS/TH with zero raw INA/MAS/THA | ✓ |
| Keep only `Win XX%` + rewrite regional badge | Reduces numbers on cards | |
| Keep `Shot XX%` + `Win XX%` + rewrite regional badge only | Minimal change to stat labels | |
| You decide | Agent discretion | |

**User's choice:** Plain localized coaching labels — `Pro Pick XX%` + `Win XX%`, and `+15% Net Shot (Indonesia style)`.

---

## 4-language localization scope (EN/ID/MS/TH)

### Coverage across the app

| Option | Description | Selected |
|--------|-------------|----------|
| Full UI coverage | Court (zones, Me/Opp, shot pills), Action Strip, Header, CoachingPeekBar, Shot Selector, SettingsDrawer, AudioCueBanner, and all 4 modals | ✓ |
| Main coaching flow only | Secondary modals stay in plain English | |
| You decide | Agent discretion | |

**User's choice:** Full UI coverage across all screens and modals.

### Badminton stroke names in ID / MS / TH

| Option | Description | Selected |
|--------|-------------|----------|
| Natural grassroots badminton terms used by local SEA coaches | ID: Smes/Lob/Dropshot/Netting; MS: Smesy/Lob/Jaring; TH: ตบ/เคลียร์/หยอด/หน้าเน็ต | ✓ |
| Keep English BWF stroke names across all 4 languages | Translate surrounding UI copy only | |
| Strict formal dictionary translations | Zero English loanwords | |
| You decide | Agent discretion | |

**User's choice:** Natural grassroots badminton terms used by local SEA coaches.

### Language switcher placement

| Option | Description | Selected |
|--------|-------------|----------|
| Keep in SettingsDrawer (near top of Settings) | Keeps 360px main header uncluttered, persisted in localStorage | ✓ |
| Add compact cycling pill in Header Bar | One-tap switching, tight on 360px | |
| Add compact cycling button in Row 4 Action Strip | One-tap switching next to Reset Rally | |
| You decide | Agent discretion | |

**User's choice:** Keep it in `SettingsDrawer` (near the top of Settings), persisted in `localStorage`.

---

## the agent's Discretion

- Internal TypeScript i18n dictionary architecture (`frontend/src/i18n/`) while preserving the `<= 200 KB` gzipped main-shell bundle budget.
- Exact SVG pill padding, font sizing, contrast styling, and overlap-nudge math in `CourtOverlay.tsx` / `bezierPath.ts`.
- Updating Vitest text assertions for renamed plain-language strings while preserving `data-testid` hooks.

## Deferred Ideas

None — discussion stayed within phase scope.
