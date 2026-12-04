---
phase: 15-authentic-bwf-tournament-court-visual-redesign
plan: 02
subsystem: ui
tags: [react, typescript, svg, bwf-court, vitest]

requires:
  - phase: 15-authentic-bwf-tournament-court-visual-redesign
    provides: Shared plain-language zone labels (`zoneLabels.ts`) and BWF dual-theme palettes (`themeTokens.ts`) from Plan 15-01
provides:
  - Authentic BWF Tournament Court inline SVG (`CourtCanvas.tsx`) with Green Broadcast Arena and Dark Night-Arena Deep Emerald palettes
  - Crisp solid white regulation singles/doubles lines, dimmed 0.46m doubles alleys, and Broadcast Net Band with net posts
  - 9 two-line plain-language tactical zone labels (`Front Left`..`Back Right`) with `activeTargetZone` crisp cell framing
  - Broadcast high-contrast `Me` (warm amber/gold) and `Opp` (cobalt blue) tokens and white badminton shuttlecock silhouette (`puck-shuttle`)
  - Restrained warm-gold (`#F59E0B`) T-point recovery cue in `CourtOverlay.tsx` with zero `#FACC15` neon-yellow strokes remaining
affects:
  - 15-03 (Primary coaching chrome theming)
  - 15-04 (App integration wiring activeTargetZone and final verification)
  - 16-tactical-arrows-multilingual-plain-language-ux

tech-stack:
  added: []
  patterns:
    - Lightweight SVG drop shadows (offset `<circle>` / `<ellipse>`) instead of heavy Gaussian blur filters for 60fps mobile drag performance
    - Strict `VIEWBOX` (`-100 -100 718 1540`) and `48px` puck hit-target preservation for zero-regression pointer coordinate mapping
    - Paint-order halo strokes on two-line `<tspan>` SVG zone labels for outdoor sunlight legibility

key-files:
  created: []
  modified:
    - frontend/src/components/CourtCanvas.tsx
    - frontend/src/components/CourtCanvas.test.tsx
    - frontend/src/components/CourtOverlay.tsx

key-decisions:
  - "Rendered activeTargetZone in CourtCanvas as a crisp unfilled border frame (`active-zone-frame`) so it complements CourtOverlay's existing 22%-opacity `target-zone-highlight` without double-filling the mat"
  - "Added full BWF Law 1 short-service line extensions across the 0.46m doubles alleys as solid white lines with translucent dark alley dimming so singles boundaries stand out immediately"

patterns-established:
  - "Court SVG Theme Lookup: Always resolve court colors via `getCourtPalette(theme)` and zone labels via `getZoneLabelParts(zone)`"
  - "Zero Neon Yellow: Use restrained warm gold (`#F59E0B`) instead of `#FACC15` across court tokens and recovery markers"

requirements-completed:
  - COURT-01
  - COURT-02

duration: 3 min
completed: 2026-12-04
---

# Phase 15 Plan 02: Authentic BWF Tournament Court SVG & Broadcast Pucks Summary

**Redesigned `CourtCanvas.tsx` to an authentic BWF Broadcast Arena / Night-Arena Deep Emerald tournament court with solid white regulation lines, dimmed doubles alleys, Broadcast Net Band, 9 two-line plain-language tactical zones with active-zone framing, high-contrast `Me`/`Opp` tokens, white shuttlecock silhouette, and warm-gold `CourtOverlay.tsx` recovery marker.**

## Performance

- **Duration:** 3 min
- **Started:** 2026-12-04T00:56:12Z
- **Completed:** 2026-12-04T00:59:10Z
- **Tasks:** 2
- **Files modified:** 3

## Accomplishments
- Refactored `frontend/src/components/CourtCanvas.tsx` to consume `getCourtPalette(theme)` and `getZoneLabelParts(zone)` while preserving `viewBox="-100 -100 718 1540"`, `preserveAspectRatio="xMidYMid meet"`, `style={{ touchAction: 'none' }}`, and all `48px` pointer hit targets.
- Expanded `court-surface` to the full 6.10m × 13.40m doubles mat (`#0D6E5B` in Green, `#0A3D36` in Dark) framed by `#1E293B` / `#020617` arena surround, overlaid with `doubles-alley-dimming` on the 0.46m side alleys and crisp solid white singles/doubles regulation lines (`D-01`, `D-02`, `D-03`).
- Upgraded `net-line` at `y = 6.70m` to a Broadcast Net Band with dark `net-mesh-band`, subtle dashed mesh line, crisp white top tape, and compact metallic net posts outside the doubles sidelines (`D-04`).
- Replaced raw zone numbers `1`–`9` in `far-court-grid` with 9 two-line plain-language `<tspan>` labels (`Front Left`..`Back Right`) with halo contrast strokes and optional `activeTargetZone` crisp cell framing (`D-05`, `D-06`, `D-07`).
- Upgraded `puck-player` (`Me` warm amber `#F59E0B` + dark `#0F172A` text) and `puck-opponent` (`Opp` cobalt `#1D4ED8` + white text) to Broadcast High-Contrast Tokens with white outer rings and lightweight offset drop shadows, and replaced the yellow diamond `puck-shuttle` with a white feathered badminton shuttlecock silhouette with crimson cork band (`D-09`, `D-10`, `D-11`).
- Replaced all three `#FACC15` strokes in `CourtOverlay.tsx`'s `t-point-recovery-marker` with restrained warm gold `#F59E0B` (`D-13`) and expanded `CourtCanvas.test.tsx` to verify all BWF court visual and structural contracts.

## Task Commits

Each task was committed atomically:

1. **Task 1: Redesign CourtCanvas SVG to authentic BWF Tournament Court, 9 plain-language zones, and broadcast pucks** - `a7771a9` (feat)
2. **Task 2: Polish CourtOverlay recovery marker accent and update CourtCanvas unit tests** - `384bec8` (feat)

## Files Created/Modified
- `frontend/src/components/CourtCanvas.tsx` - Authentic BWF Tournament Court SVG with dimmed doubles alleys, solid white lines, Broadcast Net Band, 9 plain-language zone labels, `activeTargetZone` framing, broadcast `Me`/`Opp` tokens, and white shuttlecock silhouette
- `frontend/src/components/CourtOverlay.tsx` - Replaced `#FACC15` strokes on `t-point-recovery-marker` with restrained warm gold `#F59E0B`
- `frontend/src/components/CourtCanvas.test.tsx` - Expanded unit tests (6 tests) covering BWF Green/Dark palettes, solid white lines, dimmed alleys, Broadcast Net Band, 9 two-line plain-language zone labels, active zone framing, broadcast pucks, shuttlecock silhouette, and zero `#FACC15`

## Decisions Made
None - followed plan as specified.

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered
None.

## Verification
- `cd frontend && npx vitest run src/components/CourtCanvas.test.tsx src/components/CourtOverlay.test.tsx`: 2 test files passed, 9/9 tests passed.
- `cd frontend && npm run test -- --run`: 28 test files passed, 128/128 tests passed.
- `cd frontend && npx tsc --noEmit`: exited 0 with zero TypeScript errors.
- Static check: zero `#FACC15` occurrences in `frontend/src/components/CourtCanvas.tsx` and `frontend/src/components/CourtOverlay.tsx`.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness
- `CourtCanvas` is ready for `App.tsx` (Plan 15-04) to wire `activeTargetZone={activeCandidate?.landing_zone ?? null}`.
- All `CourtCanvas` and `CourtOverlay` unit tests and full frontend test suite are green.

## Self-Check: PASSED

---
*Phase: 15-authentic-bwf-tournament-court-visual-redesign*
*Completed: 2026-12-04*
