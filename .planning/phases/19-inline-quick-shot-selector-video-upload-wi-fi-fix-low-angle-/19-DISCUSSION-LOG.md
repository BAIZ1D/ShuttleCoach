# Phase 19: Inline Quick Shot Selector, Video Upload Wi-Fi Fix & Low-Angle CV Projection - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md — this log preserves the alternatives considered.

**Date:** 2026-12-08
**Phase:** 19-inline-quick-shot-selector-video-upload-wi-fi-fix-low-angle-
**Areas discussed:** Inline Quick Shot Selector, Video Upload Wi-Fi Fix, Low-Angle / Head-Height CV Projection

---

## Inline Quick Shot Selector

### Q1: Row 4 layout for one-tap incoming shot selection
| Option | Description | Selected |
|--------|-------------|----------|
| Single-row horizontal scrollable shot strip | Common shots visible immediately for 1-tap selection, swipeable for all 11 strokes, Reset Rally pinned right; zero extra vertical height | ✓ |
| Top 4 quick-tap chips + "More" sheet button | Fixed row of 4 shots + sheet trigger for remaining strokes | |
| 2-row inline shot grid | 8–10 strokes visible simultaneously, takes ~48px from court stage | |
| You decide | Agent discretion | |

**User's choice:** Single-row horizontal scrollable shot strip.

### Q2: Coexistence with `RadialStrokeWheel`
| Option | Description | Selected |
|--------|-------------|----------|
| Keep `RadialStrokeWheel` as a compact "All" grid button on the strip | Pinned next to Reset Rally so users can open all 11 strokes in 2-column grid while keeping 1-tap inline primary | ✓ |
| Keep `RadialStrokeWheel` reachable only from `SettingsDrawer` | Maximum horizontal strip width on 360px | |
| Remove `RadialStrokeWheel` completely | Replace everywhere with inline strip | |
| You decide | Agent discretion | |

**User's choice:** Keep `RadialStrokeWheel` as a compact "All" grid button on the strip.

### Q3: Stroke ordering & external sync
| Option | Description | Selected |
|--------|-------------|----------|
| Match-frequency order + auto-scroll active chip into view | Most frequent rally shots first (Smash, Clear, Drop, Net, Lift/Lob, Drive, Serve Start, then rest) + smooth auto-scroll on external change | ✓ |
| Serve-first order + auto-scroll | Start with Serve Start first | |
| Exact `policy_config.json` code order (0..10) | Match `RadialStrokeWheel` order 1-to-1 | |
| You decide | Agent discretion | |

**User's choice:** Match-frequency order + auto-scroll active chip into view.

---

## Video Upload Wi-Fi Fix

### Q1: Backend URL resolution when `VITE_API_BASE_URL` is unset
| Option | Description | Selected |
|--------|-------------|----------|
| Smart default resolution + Vite dev/preview proxy | Use `VITE_API_BASE_URL` when set; else same-origin `/api` proxied by Vite dev & preview to `http://127.0.0.1:8000` | ✓ |
| Direct `localhost:8000` fallback only | Fails on separate phone over LAN without CORS/host tweaks | |
| Smart default + user-editable Server URL in `SettingsDrawer` | Adds configurable URL field in Settings | |
| You decide | Agent discretion | |

**User's choice:** Smart default resolution + Vite dev/preview proxy.

### Q2: Offline vs. server-unreachable UX distinction
| Option | Description | Selected |
|--------|-------------|----------|
| Separate offline vs. server-unreachable states + keep Analyze enabled when online | Only `navigator.onLine === false` is offline; structured plain 4-language errors + "Try Sample Rally" fallback | ✓ |
| Pre-flight health ping on dock open | Disable upload until `/api/v1/health` responds | |
| Keep single generic upload error when online | Remove false offline gate only | |
| You decide | Agent discretion | |

**User's choice:** Separate offline vs. server-unreachable states + keep Analyze enabled when online.

---

## Low-Angle / Head-Height CV Projection

### Q1: Server-side CV projection approach
| Option | Description | Selected |
|--------|-------------|----------|
| Real OpenCV foot/motion localization + perspective-aware homography in `cv_worker.py` (+ pass saved calibration points) | Detect near/far ground-contact centroids, apply 4-point DLT homography or low-angle trapezoid fallback | ✓ |
| Server-side `cv_worker.py` + Live Camera homography guard | Also modify frontend Live Camera projection | |
| Lightweight motion heuristic with half-court Y normalization | Minimal CV changes | |
| You decide | Agent discretion | |

**User's choice:** Real OpenCV foot/motion localization + perspective-aware homography in `cv_worker.py` (+ pass saved calibration points).

### Q2: Uncalibrated video camera-angle handling in `VideoAnalysisDock`
| Option | Description | Selected |
|--------|-------------|----------|
| Automatic low-angle fallback + simple Camera Angle toggle ("Court Level" default vs "High Angle") | Uses saved 4-point calibration if present; else preset trapezoid tuned for selected angle | ✓ |
| Fully automatic with zero extra UI controls | No toggle in `VideoAnalysisDock` | |
| Prompt 4-point corner tap on first video frame before upload | Adds setup step per clip | |
| You decide | Agent discretion | |

**User's choice:** Automatic low-angle fallback + simple Camera Angle toggle ("Court Level" default vs "High Angle").

### Q3: Occlusion & noisy lighting fallback behavior
| Option | Description | Selected |
|--------|-------------|----------|
| Graceful degradation + depth-spread guarantee | Fall back smoothly without collapsing both players onto `y ≈ 6.7 m` | ✓ |
| Strict detection only | Error if either player obscured | |
| You decide | Agent discretion | |

**User's choice:** Graceful degradation + depth-spread guarantee.

### Q4: Target real-world camera geometry & mode
| Option | Description | Selected |
|--------|-------------|----------|
| Behind the baseline (longitudinal view) | Near player in lower frame, far opponent in upper frame, phone ~1.7–2.2 m high behind back line | ✓ |
| Behind baseline + slight diagonal corner angle | Diagonal corner view | |
| Side-court angle | Horizontal sideline view | |
| Both behind-baseline and Live Camera | Include Live Camera mode | |

**User's choice:** Behind the baseline (longitudinal view, ~1.7–2.2 m high).

### Q5: Incoming landing point & stroke-type derivation
| Option | Description | Selected |
|--------|-------------|----------|
| Derive landing point and stroke type from projected player positions & motion | Anchor landing near receiving player's projected contact point and infer stroke type from depth + motion cues | ✓ |
| Real projected player positions + existing stroke templates | Keep template stroke codes | |
| You decide | Agent discretion | |

**User's choice:** Derive landing point and stroke type from projected player positions & motion.

### Q6: Rally shot extraction resolution
| Option | Description | Selected |
|--------|-------------|----------|
| Higher rally resolution (up to ~12–15 shots, ~4–5 Hz scan) | Downscaled frames to stay fast on M1 8GB RAM | ✓ |
| Keep current 3–6 shots cap | Short stepper timeline | |
| You decide | Agent discretion | |

**User's choice:** Higher rally resolution (up to ~12–15 shots, ~4–5 Hz scan).

### Q7: Uncalibrated court boundary estimation
| Option | Description | Selected |
|--------|-------------|----------|
| Low-angle trapezoid + observed player-foot depth calibration | Immune to wood/concrete school courts, lighting, and spectator clutter | ✓ |
| Attempt OpenCV green-mat / white-line court detection first | HSV green-mat + Hough lines with fallback | |
| You decide | Agent discretion | |

**User's choice:** Low-angle trapezoid + observed player-foot depth calibration.

### Q8: Portrait/Landscape support & adjacent-court filtering
| Option | Description | Selected |
|--------|-------------|----------|
| Support both Landscape (16:9) & Portrait (9:16) videos + center-court ROI mask | Adapt default trapezoid to aspect ratio and mask outer sideline margins | ✓ |
| Landscape (16:9) only | Assume horizontal recording | |
| Also apply low-angle foot-projection guard to Live Camera | Share with Live Camera | |
| You decide | Agent discretion | |

**User's choice:** Support both Landscape (16:9) & Portrait (9:16) videos + center-court ROI mask.

---

## the agent's Discretion
- Exact `data-testid` naming for the inline shot strip, inline stroke chips, `"All"` trigger, and Camera Angle toggle.
- Exact horizontal scroll edge-fade CSS and scrollbar hiding on mobile browsers.
- Exact OpenCV foreground/motion contour parameters, frame downscale width, low-angle trapezoid normalized coordinates, and optional `IN-01` polish in `frontend/e2e/helpers/safeArea.ts`.

## Deferred Ideas
- None — discussion stayed within phase scope.
