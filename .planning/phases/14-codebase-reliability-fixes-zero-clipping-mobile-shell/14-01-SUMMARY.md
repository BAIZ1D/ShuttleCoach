---
phase: 14-codebase-reliability-fixes-zero-clipping-mobile-shell
plan: 01
subsystem: frontend-state
tags: [react, typescript, vitest, localstorage, perception, drills]

# Dependency graph
requires:
  - phase: 13-personalized-drill-generator-v2-verification
    provides: Drill generator, DrillPlanModal, weaknessProfiler, useTacticalBoard, useLivePerception
provides:
  - Canonical 0..9 stroke-aligned drill audio callouts in drillGenerator.ts across en/id/ms/th
  - Clean Voice Cue label in DrillPlanModal.tsx without leaked AUDIO-01 ID
  - Atomic applyRadarUpdate(update) helper and 600ms trailing debounce for recordWeakness() in useTacticalBoard.ts
  - Distinct playerX/Y and shuttleX/Y radar payloads plus 150ms/0.12m drill pose throttle in useLivePerception.ts
affects:
  - 14-02 (App.tsx onRadarUpdate wiring and mobile shell layout)
  - 16-intuitive-shot-visualization-plain-language-ux
  - 17-persistent-collapsible-media-dock

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "Atomic single-setQuery coordinate sync via AtomicBoardUpdate / applyRadarUpdate"
    - "600ms trailing debounce ref with unmount and resetProfile cleanup for localStorage weakness writes"
    - "Time + displacement gate (shouldEmitDrillPose: >=150ms AND >=0.12m) for continuous drill pose emissions"

key-files:
  created:
    - frontend/src/hooks/useTacticalBoard.test.ts
  modified:
    - frontend/src/drills/drillGenerator.ts
    - frontend/src/drills/drillGenerator.test.ts
    - frontend/src/components/DrillPlanModal.tsx
    - frontend/src/components/DrillPlanModal.test.tsx
    - frontend/src/hooks/useTacticalBoard.ts
    - frontend/src/hooks/useLivePerception.ts
    - frontend/src/hooks/useLivePerception.test.ts

key-decisions:
  - "Cancel pending weakness debounce timer inside prediction useEffect cleanup as well as on strong-zone resolution, resetProfile(), and unmount so in-flight drag transitions cannot log stale weak zones"
  - "Export pure helper shouldEmitDrillPose from useLivePerception.ts to enable deterministic unit testing of the 150ms / 0.12m drill-mode emission gate"

patterns-established:
  - "All incoming radar/timeline coordinates pass through clampToHalfCourt and clampRound inside applyRadarUpdate before mutating TacticalQuery state"
  - "All drill audio callouts map 1-to-1 against models/onnx/policy_config.json core_classes (0..9)"

requirements-completed:
  - FIX-01
  - FIX-02
  - FIX-03
  - FIX-04

# Metrics
duration: 7min
completed: 2026-11-20
---

# Phase 14 Plan 01: Core State, Perception & Drill-Mapping Reliability Fixes Summary

**Aligned 0..9 drill audio callouts to policy_config.json, removed the leaked AUDIO-01 label, added atomic player+shuttle radar updates with 150ms/0.12m drill throttling, and debounced 60Hz weakness localStorage writes by 600ms**

## Performance

- **Duration:** 7 min
- **Started:** 2026-11-20T02:02:29Z
- **Completed:** 2026-11-20T02:09:48Z
- **Tasks:** 3
- **Files modified:** 8 (7 modified, 1 created)

## Accomplishments
- Fixed the 3-way stroke permutation bug (`0=smash`, `3=drive`, `4=net shot`) in `AUDIO_CALLOUTS_BY_STROKE` across `en`, `id`, `ms`, and `th`, backed by an exhaustive 0..9 test against `CORE_CLASSES` (`FIX-01`).
- Replaced the leaked `AUDIO-01:` label in `DrillPlanModal.tsx` with `Voice Cue:` and updated `DrillPlanModal.test.tsx` (`FIX-04`).
- Exported `AtomicBoardUpdate` and `applyRadarUpdate` from `useTacticalBoard.ts` for single-`setQuery` clamped updates of player, shuttle, opponent, stroke code, and ball round, and added a 600ms trailing debounce timer for `recordWeakness()` with cleanup on strong-zone exit, `resetWeaknessProfile()`, and unmount (`FIX-02`, `FIX-03`).
- Extended `LiveRadarUpdate` with `shuttleX`/`shuttleY`/`ballRound`, separated `playerX`/`playerY` from `shuttleX`/`shuttleY` in `emitClassifiedHit` across demo and live camera loops, and gated drill-mode pose emissions via `shouldEmitDrillPose` (`>= 150 ms` and `>= 0.12 m`) (`FIX-02`).

## Task Commits

Each task was committed atomically:

1. **Task 1: Align drillGenerator stroke IDs with policy_config.json and remove AUDIO-01 leak in DrillPlanModal** - `0e8e4d8` (fix)
2. **Task 2: Add atomic applyRadarUpdate and 600ms debounced recordWeakness to useTacticalBoard** - `a20331c` (feat)
3. **Task 3: Separate shuttleX/Y in useLivePerception emitClassifiedHit and throttle drill-mode pose emissions** - `3262864` (fix)

## Files Created/Modified
- `frontend/src/drills/drillGenerator.ts` - Fixed `AUDIO_CALLOUTS_BY_STROKE` keys 0, 3, and 4 to match `models/onnx/policy_config.json` across `en`/`id`/`ms`/`th`.
- `frontend/src/drills/drillGenerator.test.ts` - Added exhaustive 0..9 stroke-code alignment test across all 4 languages.
- `frontend/src/components/DrillPlanModal.tsx` - Replaced `AUDIO-01:` with `Voice Cue:`.
- `frontend/src/components/DrillPlanModal.test.tsx` - Updated expected stroke 3 callout to `'Flat drive rally'` and asserted `Voice Cue:` renders without `AUDIO-01`.
- `frontend/src/hooks/useTacticalBoard.ts` - Added `AtomicBoardUpdate`, `applyRadarUpdate`, and 600ms trailing debounced `recordWeakness()` with timer cleanup.
- `frontend/src/hooks/useTacticalBoard.test.ts` - Created unit test suite covering atomic updates, clamping, `independentShuttle` behavior, 60Hz drag debouncing, and timer cancellation.
- `frontend/src/hooks/useLivePerception.ts` - Extended `LiveRadarUpdate`, separated `shuttleX`/`shuttleY` in `emitClassifiedHit`, and added `shouldEmitDrillPose` (150ms / 0.12m) drill throttle.
- `frontend/src/hooks/useLivePerception.test.ts` - Added tests for distinct `shuttleX`/`shuttleY` emission in demo mode and `shouldEmitDrillPose` throttling.

## Decisions Made
- Cancelled the pending weakness debounce timer in the prediction `useEffect` cleanup (in addition to strong-zone resolution, `resetProfile()`, and unmount) to prevent stale timers from firing during slow async predictions while dragging.
- Exported `shouldEmitDrillPose` as a pure helper in `useLivePerception.ts` so the 150ms / 0.12m drill throttle contract is directly unit-tested without brittle RAF mocking.

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered
- Initial TypeScript check flagged `prev.incoming_landing_x_m` / `prev.incoming_landing_y_m` as `number | null | undefined` inside `applyRadarUpdate`; added nullish coalescing fallback (`?? clampedPlayer.xM` / `?? clampedPlayer.yM`) before passing to `discretizeZone`.

## Verification

- `cd frontend && npx vitest run src/drills/drillGenerator.test.ts src/components/DrillPlanModal.test.tsx src/hooks/useTacticalBoard.test.ts src/hooks/useLivePerception.test.ts` — 4 test files passed, 15 tests passed.
- `cd frontend && npm run typecheck` (`tsc --noEmit`) — passed with 0 errors.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness
- `useTacticalBoard.applyRadarUpdate` and `useLivePerception` distinct `shuttleX`/`shuttleY` payloads are ready to be wired in `App.tsx` during Plan 14-02.
- No blockers remaining for Plan 14-02.

---
*Phase: 14-codebase-reliability-fixes-zero-clipping-mobile-shell*
*Completed: 2026-11-20*
