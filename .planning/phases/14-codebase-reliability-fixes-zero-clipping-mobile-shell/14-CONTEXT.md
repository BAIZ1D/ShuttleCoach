# Phase 14: Codebase Reliability Fixes & Zero-Clipping Mobile Shell - Context

**Gathered:** 2026-11-20
**Status:** Ready for planning

<domain>
## Phase Boundary

Deliver a stable, zero-clipping 4-row `h-[100dvh]` mobile shell for `360×640` through `428×926` viewports with iOS safe-area support, while resolving core reliability and interaction bugs (`FIX-01`–`FIX-04`, `LAY-01`–`LAY-03`):
- Fix `drillGenerator.ts` stroke-code mapping mismatch against `policy_config.json`.
- Fix `useLivePerception` and `App.tsx` coordinate sync so player and shuttle positions update atomically without overwriting each other, and throttle continuous drill pose emissions (`>= 150 ms` / `0.12 m`).
- Debounce `recordWeakness()` `localStorage` writes (`>= 600 ms`) during 60Hz pointer drags.
- Remove duplicate `"Change Shot"` controls, leaked internal IDs (`AUDIO-01`), and developer-only controls (`Test v2 Staging Handshake`).
- Replace competing `position: fixed` overlays with a 4-row `100dvh` flex-column viewport shell (Header Bar → Persistent Media Dock slot → Auto-Sizing Court Stage → Coaching Bar) with `env(safe-area-inset-*)` padding.
- Make the shot selector, `CourtCalibrationModal`, `SettingsDrawer` score steppers, and `AudioCueBanner` fully responsive with zero horizontal/vertical clipping at `360px` width.
- Eliminate mobile browser interaction traps (`16px` `<select>`, remove `user-scalable=no`, drag-handle-only swipe on `CoachingPeekBar`, clean z-index hierarchy with `AudioCueBanner` above dock/chrome).

Out of scope for Phase 14: BWF Tournament Court visual redesign (Phase 15), incoming/numbered return arrows and 4-language plain-language localization dictionary (Phase 16), Live Camera/Video Analysis persistent dock internals (Phase 17), and Playwright multi-viewport QA suite (Phase 18).

</domain>

<decisions>
## Implementation Decisions

### Shot & Reset Action Placement
- **D-01:** Remove both the duplicate SVG `court-stroke-trigger` inside `CourtCanvas.tsx` and the floating `fixed bottom-20 right-3` action cluster in `App.tsx`.
- **D-02:** Place the single surviving `"Change Shot"` and `"Reset Rally"` controls in a compact, single-row action strip docked directly above the Coaching Bar in normal flex flow (Row 4 header / dock-above-coaching strip), keeping them within thumb reach without ever overlapping the SVG court or player pucks.
- **D-03:** Format the action strip for guaranteed single-row fit at `360px` across all 4 languages: active Incoming Shot pill (showing the current stroke name) on the left + a compact icon/short Reset button (`aria-label="Reset Rally"`) on the right.

### Mobile Shot Selector Layout
- **D-04:** Replace the hardcoded `328px` radial ring in `RadialStrokeWheel.tsx` with a compact, safe-area-padded responsive bottom-sheet grid on **all** viewports (`max-h-[85dvh] overflow-y-auto`, zero horizontal clipping at `360px`).
- **D-05:** Arrange the 10 core BWF strokes (`0..9`) in a **2-column grid (5 rows)** of `min-h-[48px]` tiles (~155px wide at `360px` so multi-word and future `ID`/`MS`/`TH` stroke labels never wrap awkwardly or truncate), paired with a full-width `"Serve Start"` (`code = 10`) button. Preserve existing `data-testid="stroke-option-{code}"` attributes.

### Expanded Coaching Bar Behavior
- **D-06:** Keep the collapsed `CoachingPeekBar` in Row 4 normal flex flow with `env(safe-area-inset-bottom)` padding, and restrict pointer swipe-to-expand/collapse gestures strictly to its dedicated drag handle so scrolling the Top-3 candidate list never collapses the sheet.
- **D-07:** When expanded, render the Top-3 coaching drawer as an **overlay sheet rising over the lower court** with a tap-outside scrim to collapse — keeping the SVG Court Stage dimensions completely stable without vertical layout jumps on `360×640` screens.
- **D-08:** Tapping a `#1`/`#2`/`#3` candidate card inside the expanded sheet updates `activeRank` and keeps the sheet open so players can compare all 3 tactical cues before dismissing via the chevron, handle swipe, or scrim tap.

### Narrow 360px Chrome & Score Steppers
- **D-09:** Stack the `SettingsDrawer` score steppers vertically on narrow screens (`grid-cols-1 sm:grid-cols-2`) to preserve full `48px` touch targets and generous spacing on `360px` phones while remaining side-by-side on wider viewports.
- **D-10:** Render `AudioCueBanner` as a responsive bounded toast (`max-w-[calc(100vw-24px)]`, wrapping cleanly up to 2 lines, `pointer-events-none`) positioned safely below the top safe-area inset and layered at the highest chrome z-index above the dock, header, and coaching bar.

### the agent's Discretion
- Exact z-index numeric tokens (e.g., Header/Dock/Court `z-10`, Coaching overlay scrim/sheet `z-30`, Settings/Shot Sheet/Calibration modals `z-50`, `AudioCueBanner` `z-[70]`) as long as `AudioCueBanner` is always visible above dock/chrome and modals never collide.
- Exact `CourtCalibrationModal` button wrapping/stacking and `TopCornerControls` Row 1 horizontal spacing at `360px` to guarantee zero horizontal overflow and `>= 44–48px` touch targets.
- Internal helper structure for atomic player+shuttle coordinate updates in `useTacticalBoard.ts` / `useLivePerception.ts` and `>= 600 ms` debouncing for `recordWeakness()`.

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Milestone & Phase Requirements
- `.planning/ROADMAP.md` — Phase 14 goal, dependencies, and 4 success criteria
- `.planning/REQUIREMENTS.md` — `FIX-01`..`FIX-04` and `LAY-01`..`LAY-03` requirement definitions and out-of-scope guardrails
- `.planning/PROJECT.md` — Core constraints (`<= 200 KB` gzipped main shell, offline-first PWA, mobile budget phones)

### Primary Source Files Affected
- `frontend/src/App.tsx` — Root shell layout, floating button removal, `onRadarUpdate` coordinate sync
- `frontend/src/components/TopCornerControls.tsx` — Header Bar (Row 1) conversion from `fixed` to flex flow + safe-area top
- `frontend/src/components/CoachingPeekBar.tsx` — Row 4 normal-flow bar, drag-handle-only swipe, overlay expansion + scrim
- `frontend/src/components/RadialStrokeWheel.tsx` — Responsive bottom-sheet 2-column grid + full-width Serve Start
- `frontend/src/components/CourtCanvas.tsx` — Removal of duplicate `court-stroke-trigger` SVG pill
- `frontend/src/components/SettingsDrawer.tsx` — `grid-cols-1 sm:grid-cols-2` score steppers, `16px` `<select>`, removal of `Test v2 Staging Handshake`
- `frontend/src/components/CourtCalibrationModal.tsx` — 360px responsive layout & button wrapping
- `frontend/src/components/AudioCueBanner.tsx` — Responsive bounded toast (`max-w-[calc(100vw-24px)]`, wrapping, top z-index)
- `frontend/src/drills/drillGenerator.ts` & `frontend/src/config/policyConfig.ts` — Stroke ID mapping alignment (`FIX-01`)
- `frontend/src/hooks/useLivePerception.ts` & `frontend/src/hooks/useTacticalBoard.ts` — Atomic coordinate sync, drill pose throttle, `recordWeakness()` debounce (`FIX-02`, `FIX-03`)
- `frontend/index.html` & `frontend/src/index.css` — Remove `user-scalable=no`, `viewport-fit=cover`, safe-area CSS helpers (`LAY-01`, `LAY-03`)

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- `frontend/src/config/policyConfig.ts` (`STROKE_OPTIONS`): Canonical source of truth for stroke IDs `0..9` + `10` (`Serve Start`) — must be the single reference for `drillGenerator.ts` and the shot selector grid.
- `frontend/src/hooks/useTacticalBoard.ts`: Central state hook for rally coordinates, stroke selection, weakness recording, and active rank.
- `frontend/src/hooks/useCourtPointers.ts`: Pointer-event drag handling on `CourtCanvas` SVG — must remain unobstructed by fixed overlays.

### Established Patterns
- Tailwind CSS 3.4 utility classes, Lucide React icons, zero third-party UI/animation libraries (preserves `99.2 KB` / `<= 200 KB` gzipped budget).
- `min-h-[48px]` / `min-w-[48px]` touch-target convention across interactive buttons.
- Existing `data-testid` selectors (`coaching-peek-bar`, `coaching-drawer-content`, `candidate-card-{rank}`, `stroke-option-{code}`, `audio-cue-banner`, `persona-pill-{item}`, `status-dot`) used by Vitest unit tests.

### Integration Points
- Row 2 (Persistent Media Dock slot) in `App.tsx` should be reserved as a clean empty/conditional flex slot in the 4-row `h-[100dvh]` shell so Phase 17 (`PersistentMediaDockHost`) plugs directly in without restructuring the shell.
- Removing `Test v2 Staging Handshake` from `SettingsDrawer.tsx` requires updating `SettingsDrawer.test.tsx` (and keeping `tier2Client.ts` exports intact if tested separately).

</code_context>

<specifics>
## Specific Ideas

- Keep the 4-row `h-[100dvh]` flex-column layout clean so Row 2 is ready for Phase 17's collapsible media dock without layout rework.
- Ensure `2-column` shot tiles in the bottom sheet give generous horizontal room for future `ID`/`MS`/`TH` plain-language shot names coming in Phase 16.

</specifics>

<deferred>
## Deferred Ideas

None — discussion stayed within phase scope.

</deferred>

---

*Phase: 14-codebase-reliability-fixes-zero-clipping-mobile-shell*
*Context gathered: 2026-11-20*
