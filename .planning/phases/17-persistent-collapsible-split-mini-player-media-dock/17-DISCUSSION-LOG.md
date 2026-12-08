# Phase 17: Persistent Collapsible Split / Mini-Player Media Dock - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md — this log preserves the alternatives considered.

**Date:** 2026-12-04
**Phase:** 17-persistent-collapsible-split-mini-player-media-dock
**Areas discussed:** Live Camera split & mini-player, Video Analysis dock & rally stepper, Mode switching & calibration handoff, Dock visual theme & entry points

---

## Live Camera split & mini-player

### Q1: Expanded dock behavior above the court
| Option | Description | Selected |
|--------|-------------|----------|
| Compact split (~40% max height) + auto-minimize on Start/Demo | Court stays visible during setup, then auto-collapses to the mini-player strip when Live Camera or Practice Demo starts (expandable anytime) | ✓ |
| Compact split (~40% max height), manual minimize only | Court stays visible underneath while expanded, and stays expanded until you tap Minimize | |
| Taller setup panel (~60% max height) + auto-minimize on Start/Demo | More room for setup controls, then collapses to the mini-player strip as soon as tracking or Demo starts | |
| You decide | Choose the best ergonomic split height for 360×640 phones | |

**User's choice:** Compact split (~40% max height) + auto-minimize on Start/Demo
**Notes:** User emphasized that Practice Demo and Drill Mode currently cover the whole screen and stop when closed; keeping the court visible underneath and auto-minimizing on start directly solves this.

### Q2: Minimized mini-player strip content
| Option | Description | Selected |
|--------|-------------|----------|
| Compact 1-row mini-player (~60px) with live video thumbnail | Scales the persistent `<video>` to a small preview thumbnail (or compact Demo icon), alongside status + hits/stroke + Expand & Stop buttons | ✓ |
| Text-only mini-bar (~52px) without visible thumbnail | Keeps the persistent `<video>` mounted invisibly via CSS so more horizontal space goes to status, hits, stroke name, Expand, and Stop | |
| You decide | Pick the cleanest 360px layout while keeping the single `<video>` element mounted | |

**User's choice:** Compact 1-row mini-player (~60px) with live video thumbnail

### Q3: Minimize vs. Stop lifecycle
| Option | Description | Selected |
|--------|-------------|----------|
| Minimize never stops; Stop ends session & closes dock | While running, the header toggle minimizes to mini-player; tapping Stop (in expanded or mini-player) stops tracking/demo and dismisses the dock back to full court | ✓ |
| Minimize never stops; Stop pauses inside expanded dock | Tapping Stop stops tracking/demo but keeps the dock open in idle state so you can switch Live/Drill/Demo, then tap X to dismiss | |
| You decide | Choose the most natural minimize vs. stop lifecycle | |

**User's choice:** Minimize never stops; Stop ends session & closes dock

### Q4: Drill Mode feed stroke when minimized
| Option | Description | Selected |
|--------|-------------|----------|
| Show active drill stroke in mini-player; tap Expand to switch | Keeps the 360px mini-player uncluttered while letting you expand, change the drill feed stroke, and re-minimize without stopping the stream | ✓ |
| Inline compact stroke selector inside the Drill mini-player | Lets you change the feed stroke without expanding, trading off status space on 360px screens | |
| You decide | Balance 360px ergonomics for Drill Mode | |

**User's choice:** Show active drill stroke in mini-player; tap Expand to switch

---

## Video Analysis dock & rally stepper

### Q1: Expanded Video Analysis dock height
| Option | Description | Selected |
|--------|-------------|----------|
| Same compact Row 2 split dock (~40–45% max height, scrollable) | Keeps the court visible underneath during upload/sample selection and matches Live Camera's dock behavior | ✓ |
| Taller Row 2 dock (~60% max height) during setup/timeline | More vertical room for the upload form and shot list before collapsing to the stepper bar | |
| You decide | Choose the best split height for 360×640 screens | |

**User's choice:** Same compact Row 2 split dock (~40–45% max height, scrollable)

### Q2: Behavior when analysis finishes or "Try Sample Rally" is tapped
| Option | Description | Selected |
|--------|-------------|----------|
| Auto-load Shot 1 & auto-collapse to stepper bar | Immediately shows Shot 1 on the full court with `< Prev | Shot 1/M | Next >` ready (tap Expand anytime for the full list) | ✓ |
| Auto-load Shot 1, stay expanded until user taps a shot or Minimize | Updates the court live underneath while showing the full detected shot list first | |
| Stay expanded without auto-loading | User taps a shot / "Load onto Court" to apply it and collapse into the stepper bar | |

**User's choice:** Auto-load Shot 1 & auto-collapse to stepper bar

### Q3: Collapsed rally stepper layout on 360px phones
| Option | Description | Selected |
|--------|-------------|----------|
| Single compact row (~56px) | `<` \| `Shot N/M · Stroke` (truncated cleanly) \| `>` \| Expand \| Close (`X`), maximizing court height on 360×640 screens | ✓ |
| Two-row stepper (~72px) | Top row shows `Shot N/M · Stroke · 3.2s` + Expand/Close; bottom row has wider `< Prev` and `Next >` buttons | |
| You decide | Pick the cleanest 360px layout across all 4 languages (EN/ID/MS/TH) | |

**User's choice:** Single compact row (~56px)

### Q4: Minimize vs. Close (`X`) behavior for Video Analysis
| Option | Description | Selected |
|--------|-------------|----------|
| Minimize keeps upload/timeline alive; Close (`X`) dismisses dock & leaves court state intact | Minimizing during upload shows a compact progress bar; Close (`X`) cancels active uploads and collapses Row 2 while keeping the last loaded shot on the court | ✓ |
| Close (`X`) hides dock but remembers extracted timeline | Reopening Match Video Analysis later restores the previous timeline until a new clip is chosen | |
| You decide | Match Live Camera's Stop/Close semantics consistently | |

**User's choice:** Minimize keeps upload/timeline alive; Close (`X`) dismisses dock & leaves court state intact

---

## Mode switching & calibration handoff

### Q1: Switching between Live Camera and Video Analysis
| Option | Description | Selected |
|--------|-------------|----------|
| Single active dock mode — auto-replace cleanly | Opening Video Analysis stops any active Live Camera stream and switches Row 2 to Video Analysis (and vice versa), avoiding dual cameras/bars fighting over court coordinates | ✓ |
| Ask for confirmation before replacing an active Live Camera stream | Show a brief confirm prompt if Live Camera is actively tracking before switching to Video Analysis | |
| You decide | Pick the cleanest single-dock state machine | |

**User's choice:** Single active dock mode — auto-replace cleanly

### Q2: Opening Court Line Setup (calibration) while Live Camera is active
| Option | Description | Selected |
|--------|-------------|----------|
| Keep Live Camera dock alive & hot-apply new calibration | Opening Court Line Setup keeps the Live Camera dock mounted (minimized if needed), and saving new court lines immediately updates the live homography without dropping the stream | ✓ |
| Pause Live Camera during calibration & return to expanded dock | Stops the stream while calibrating so two screens never contend for the camera, then reopens the Live Camera dock with the new calibration loaded | |
| You decide | Handle calibration handoff safely for mobile browsers | |

**User's choice:** Keep Live Camera dock alive & hot-apply new calibration

### Q3: Launching Drill Mode from Practice Drills (`DrillPlanModal`)
| Option | Description | Selected |
|--------|-------------|----------|
| Open expanded Live Camera dock in Drill Mode with stroke preselected | Court is visible underneath and user taps Start Camera or Run Practice Demo (safe for browser camera/audio permissions) | ✓ |
| Auto-start Drill Practice Demo & minimize to mini-player immediately | Instant animated drill feedback on the court; user taps Expand to switch to real camera | |
| You decide | Pick the smoothest drill launch flow | |

**User's choice:** Open expanded Live Camera dock in Drill Mode with stroke preselected

### Q4: Manual puck dragging & Reset Rally while dock is minimized
| Option | Description | Selected |
|--------|-------------|----------|
| Court stays 100% interactive without dismissing the dock | Manual puck drags and Reset Rally work freely; tapping Prev/Next or receiving the next live hit updates the court naturally | ✓ |
| Manual puck drag auto-pauses Practice Demo / Live Camera | Prevents the next tick from overwriting your manual puck exploration until you tap Resume | |
| You decide | Keep court interaction conflict-free | |

**User's choice:** Court stays 100% interactive without dismissing the dock

---

## Dock visual theme & entry points

### Q1: Media Dock styling across Green and Dark themes
| Option | Description | Selected |
|--------|-------------|----------|
| Match Phase 15 Green/Dark theme tokens | Warm-Neutral Light + Tournament Emerald in Green theme, Matte Broadcast Slate in Dark theme (removing legacy `#FACC15` neon yellow) | ✓ |
| Always-dark media dock chrome | Keep the dock dark slate in both themes like a video player bar while updating accents to Tournament Emerald | |
| You decide | Pick the most outdoor-legible dock styling | |

**User's choice:** Match Phase 15 Green/Dark theme tokens

### Q2: Launch entry points for Live Camera & Match Video Analysis
| Option | Description | Selected |
|--------|-------------|----------|
| Keep SettingsDrawer (+ DrillPlanModal) as launch points | Keeps 360px Header & Action Strip uncluttered; if a dock session is already running, tapping it in Settings simply expands the live dock without resetting it | ✓ |
| Add a quick Camera icon button to the Row 4 Action Strip | One-tap Live Camera launch from the court, sharing space with Change Shot and Reset Rally on 360px screens | |
| You decide | Balance quick access vs. 360px shell cleanliness | |

**User's choice:** Keep SettingsDrawer (+ DrillPlanModal) as launch points

### Q3: Lazy Suspense fallback in Row 2
| Option | Description | Selected |
|--------|-------------|----------|
| Compact themed loading strip (~48px) in Row 2 | Gives immediate feedback on slow rural 3G while the lazy dock chunk loads, without shifting or blocking the court | ✓ |
| Silent fallback (`fallback={null}`) | Row 2 stays empty until the lazy chunk finishes loading | |
| You decide | Handle lazy Suspense fallback cleanly | |

**User's choice:** Compact themed loading strip (~48px) in Row 2

### Q4: Number of dock states (retiring old blocking modals)
| Option | Description | Selected |
|--------|-------------|----------|
| 2 dock states only: Compact Split (~40%) ↔ Mini-Player (~56–60px) | Fully replaces the old blocking Live Camera & Video Analysis modals so the court is always visible underneath (keeping Calibration & Drills as focused dialogs) | ✓ |
| 3 dock states: Mini-Player ↔ Compact Split ↔ Full-Screen | Adds a third full-screen option in case users want a full-size video preview or long shot list | |
| You decide | Keep state transitions simple and predictable | |

**User's choice:** 2 dock states only: Compact Split (~40%) ↔ Mini-Player (~56–60px)

---

## the agent's Discretion

- Exact CSS/Tailwind wrapper layout keeping the single persistent `<video playsInline muted>` DOM element mounted across Split ↔ Mini-Player transitions.
- Exact `useMediaDockController` state shape, `useVideoAnalysis` hook extraction interface, and `data-testid` naming for Phase 18 Playwright E2E persistence tests.
- Migration of `LiveCameraModal.test.tsx` and `VideoAnalysisModal.test.tsx` to cover the docked components and persistence behavior.

## Deferred Ideas

- **Fast one-tap inline incoming shot selector:** Make "What shot came over?" directly tappable on the main court screen in one tap instead of opening and closing the shot selector sheet during fast-paced match play.
