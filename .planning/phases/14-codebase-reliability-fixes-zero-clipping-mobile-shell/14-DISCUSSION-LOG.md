# Phase 14: Codebase Reliability Fixes & Zero-Clipping Mobile Shell - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md — this log preserves the alternatives considered.

**Date:** 2026-11-20
**Phase:** 14-codebase-reliability-fixes-zero-clipping-mobile-shell
**Areas discussed:** Shot & Reset action placement, Mobile shot selector layout, Expanded Coaching Bar behavior, Narrow 360px chrome & score steppers

---

## Shot & Reset action placement

### Q1: Where should the single surviving "Change Shot" and "Reset Rally" controls live in the 4-row mobile shell?

| Option | Description | Selected |
|--------|-------------|----------|
| Compact action strip docked above the Coaching Bar | Keeps "Change Shot" + "Reset" in normal flex flow within thumb reach, never overlapping the SVG court or pucks | ✓ |
| Inside the Header Bar (Row 1) | Maximizes vertical space for the court, though tighter horizontally on 360px screens alongside Persona + Settings | |
| Bottom-left/right corners inside the Court Stage padding | Keeps a minimal translucent pill inside Row 3's run-off area without adding a new horizontal row | |
| You decide | Let planning choose the cleanest zero-overlap placement in the 4-row shell | |

**User's choice:** Compact action strip docked above the Coaching Bar

### Q2: How should the action strip above the Coaching Bar format "Change Shot" and "Reset Rally" so it never wraps or clips on 360px screens?

| Option | Description | Selected |
|--------|-------------|----------|
| Incoming Shot pill (with active stroke name) + compact Reset button | Shows the active incoming shot clearly on the left and a compact icon/short Reset button on the right, guaranteeing single-row fit at 360px across all 4 languages | ✓ |
| Full text labels on both buttons ("Change Shot (Clear)" + "Reset Rally") | Explicit text on both, truncating the stroke name if needed on narrow screens | |
| You decide | Let planning balance label clarity and 360px single-row fit | |

**User's choice:** Incoming Shot pill (with active stroke name) + compact Reset button
**Notes:** Duplicate SVG `court-stroke-trigger` in `CourtCanvas.tsx` and floating `fixed` buttons in `App.tsx` will both be removed.

---

## Mobile shot selector layout

### Q1: How should the incoming shot selector (10 strokes + Serve Start) be laid out across mobile and larger viewports?

| Option | Description | Selected |
|--------|-------------|----------|
| Compact responsive bottom-sheet grid on all viewports | Clean 2- or 3-column grid of 48px stroke tiles plus a full-width "Serve Start" button; zero clipping at 360px, effortless to scan and localize across EN/ID/MS/TH | ✓ |
| Hybrid (grid on narrow phones, radial wheel on wider screens >= 420px) | Keeps the radial ring feel on tablets/desktops while switching to a compact grid on narrow mobile screens | |
| Dynamically scaled radial wheel on all viewports | Keep the circular layout using responsive container sizing (e.g. `min(88vw, 312px)`) and smaller radius/pills | |
| You decide | Let planning pick the most reliable zero-clipping layout | |

**User's choice:** Compact responsive bottom-sheet grid on all viewports

### Q2: How should the 10 core strokes and "Serve Start" be arranged inside the bottom-sheet grid?

| Option | Description | Selected |
|--------|-------------|----------|
| 2-column grid (5 rows) + full-width "Serve Start" button | Wide ~155px tiles at 360px so multi-word and Thai/ID/MS stroke names never wrap awkwardly or truncate | ✓ |
| Grouped by court zone / shot type (Front / Mid / Back) | Categorized sections inside the sheet to help grassroots players find shots faster | |
| 3-column compact grid | Minimizes vertical height on short 640px screens, with tighter ~102px tiles | |
| You decide | Let planning pick the grid columns/grouping for 360×640 ergonomics | |

**User's choice:** 2-column grid (5 rows) + full-width "Serve Start" button
**Notes:** Preserve `data-testid="stroke-option-{code}"` hooks for existing tests.

---

## Expanded Coaching Bar behavior

### Q1: When the Coaching Bar is expanded, should it rise as an overlay sheet over the court or resize the Court Stage in flex flow?

| Option | Description | Selected |
|--------|-------------|----------|
| Overlay sheet rising over the lower court (with tap-outside scrim to collapse) | Keeps the SVG court size completely stable without layout jump, and gives the Top-3 cards comfortable reading room on 360×640 screens | ✓ |
| Inline flex expansion (pushes/shrinks the Court Stage above) | Keeps the full court unobstructed while expanded, though the court gets very small on 640px-tall phones | |
| You decide | Let planning pick the smoothest expansion behavior for 360×640 to 428×926 viewports | |

**User's choice:** Overlay sheet rising over the lower court (with tap-outside scrim to collapse)

### Q2: When a user taps a Top-3 candidate card inside the expanded Coaching Bar, should the sheet stay open or auto-collapse?

| Option | Description | Selected |
|--------|-------------|----------|
| Stay open while comparing (matches current behavior) | Lets players read and compare all 3 cues before dismissing via the chevron, handle swipe, or tapping the scrim above | ✓ |
| Auto-collapse on card tap | Immediately collapses the sheet when a rank (#1/#2/#3) is picked so the full court trajectory is unobstructed | |
| You decide | Keep whichever feels most natural with the scrim overlay | |

**User's choice:** Stay open while comparing (matches current behavior)

---

## Narrow 360px chrome & score steppers

### Q1: How should the score steppers in SettingsDrawer adapt on narrow 360px screens?

| Option | Description | Selected |
|--------|-------------|----------|
| Stack score steppers vertically as full-width rows on narrow screens (`grid-cols-1 sm:grid-cols-2`) | Preserves full 48px touch targets and generous spacing on 360px phones, side-by-side on wider screens | ✓ |
| Keep 2-column grid at 360px with tighter padding and 44px buttons | Keeps the Settings drawer shorter vertically while staying just inside 360px | |
| You decide | Let planning pick the cleanest zero-clipping layout for 360px SettingsDrawer | |

**User's choice:** Stack score steppers vertically as full-width rows on narrow screens (`grid-cols-1 sm:grid-cols-2`)

### Q2: How should AudioCueBanner handle longer coaching callouts on 360px screens while staying layered above the dock and chrome?

| Option | Description | Selected |
|--------|-------------|----------|
| Responsive bounded toast (`max-w-[calc(100vw-24px)]`, wraps cleanly up to 2 lines, layered above dock/chrome) | Never clips horizontally on 360px screens even with longer localized cues, stays non-blocking (`pointer-events-none`) | ✓ |
| Single-line bounded pill with text truncation | Keeps the banner strictly one line high on all screens, truncating long cues with an ellipsis | |
| You decide | Let planning pick the cleanest non-clipping banner formatting | |

**User's choice:** Responsive bounded toast (`max-w-[calc(100vw-24px)]`, wraps cleanly up to 2 lines, layered above dock/chrome)

---

## the agent's Discretion

- Exact z-index numeric tokens (ensuring `AudioCueBanner` always layers above dock/chrome).
- Exact `CourtCalibrationModal` button wrapping and Row 1 `TopCornerControls` horizontal spacing at `360px`.
- Internal helper design for atomic coordinate sync, drill pose throttling, and `recordWeakness()` debouncing.

## Deferred Ideas

None — discussion stayed within phase scope.
