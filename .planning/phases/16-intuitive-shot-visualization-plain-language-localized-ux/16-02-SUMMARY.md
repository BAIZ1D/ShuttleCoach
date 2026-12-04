---
phase: 16-intuitive-shot-visualization-plain-language-localized-ux
plan: 02
subsystem: ui
tags: [svg, geometry, bezier, collision-avoidance, typescript, vitest]

# Dependency graph
requires:
  - phase: 15-authentic-bwf-tournament-court-visual-redesign
    provides: SVG court viewBox (-100 -100 718 1540), Me/Opp puck radii, and win-probability confidence colors
provides:
  - buildIncomingTrajectory helper with 34/30 SVG endpoint trimming, short/zero chord guards, and clamped B(0.5) midpoint
  - estimateSvgPillWidth helper supporting Latin and Thai combining vowel/tone marks
  - computeReturnPillLayouts helper with viewBox clamping, top-baseline flip, and priority-preserving vertical nudge separation
  - Comprehensive Vitest unit test suite covering all geometry and collision edge cases
affects: [16-03, CourtOverlay]

# Tech tracking
tech-stack:
  added: []
  patterns:
    - Pure zero-dependency SVG geometry helpers with non-finite input guards (T-16-04)
    - Priority-ordered bounding-box collision separation with re-clamped vertical nudges

key-files:
  created:
    - frontend/src/utils/bezierPath.test.ts
  modified:
    - frontend/src/utils/bezierPath.ts

key-decisions:
  - "Preserved input ordering in computeReturnPillLayouts output while sorting a working copy by active priority -> targetY -> rank for collision resolution."
  - "Curved incoming trajectory gently toward court center (x = 259) so midpoint pills remain inside singles bounds."

patterns-established:
  - "All SVG geometry helpers sanitize non-finite coordinates before math and clamp outputs strictly inside safe viewBox margins."

requirements-completed: [UX-01, UX-02]

# Metrics
duration: 3min
completed: 2026-12-04
---

# Phase 16 Plan 02: Incoming Trajectory & Return Pill Layout Math Summary

**Pure TypeScript SVG geometry utilities for trimmed incoming opponent shot arcs, clamped Bezier midpoints, and collision-free Top-3 return pill layouts with 13 passing Vitest unit tests**

## Performance

- **Duration:** 3 min
- **Started:** 2026-12-04T02:24:38Z
- **Completed:** 2026-12-04T02:27:40Z
- **Tasks:** 2
- **Files modified:** 2

## Accomplishments
- Extended `frontend/src/utils/bezierPath.ts` with `buildIncomingTrajectory`, `estimateSvgPillWidth`, `computeReturnPillLayouts`, and exported TypeScript interfaces (`IncomingTrajectoryGeometry`, `ReturnPillInput`, `ReturnPillLayout`) while keeping `getConfidenceColor` and `buildTrajectoryPath` intact.
- Implemented non-finite (`NaN`/`Infinity`) and short/zero-distance chord guards (`len < 72`, `len < 1`) plus strict SVG viewBox clamping (`[-70, 588] × [-70, 1410]` for midpoints; `[-86, 604] × [-84, 1424]` for pills) per Threat Register `T-16-04`.
- Added `frontend/src/utils/bezierPath.test.ts` (249 lines, 13 unit tests) verifying endpoint trimming, midpoint clamping, Thai combining-mark width estimation, top-baseline pill flipping, edge clamping, and co-located 3-pill overlap separation.

## Task Commits

Each task was committed atomically:

1. **Task 1: Implement incoming trajectory trimming/midpoint and return pill layout collision math** - `270f697` (feat)
2. **Task 2: Add comprehensive unit tests for bezierPath.ts geometry helpers** - `c28cc0c` (test)

## Files Created/Modified
- `frontend/src/utils/bezierPath.ts` - Pure SVG incoming arc trimming/midpoint sampling, Thai-aware pill width estimation, and priority-preserving return pill layout with viewBox clamping and vertical nudge separation.
- `frontend/src/utils/bezierPath.test.ts` - Vitest unit test suite covering confidence colors, incoming arc trimming/guards, Thai pill width estimation, edge clamping, top-baseline flip, and 3-pill overlap separation.

## Decisions Made
- Preserved caller input ordering in the array returned by `computeReturnPillLayouts` while sorting an internal working list (active pill first, then ascending `targetY`, then ascending `rank`) so Wave 2 `CourtOverlay.tsx` can zip layouts directly with candidate arrays or look them up by `rank`.
- Guarded custom trim totals exceeding `len - 4` with the same proportional `0.2 * len` fallback as `len < 72` to prevent inverted segments under any trim arguments.

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered
- None.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness
- `frontend/src/utils/bezierPath.ts` exports all pure geometry helpers required by Wave 2 (`16-03`, `CourtOverlay.tsx`) with zero external dependencies and 100% passing unit tests and TypeScript checks.

---
*Phase: 16-intuitive-shot-visualization-plain-language-localized-ux*
*Completed: 2026-12-04*
