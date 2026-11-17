# Phase 13: Personalized Drill Generator & v2.0 Verification - Context

**Gathered:** 2026-11-17
**Status:** Ready for planning

<domain>
## Phase Boundary

Deliver the offline-first 10-stroke × 9-zone weakness profiler (`weaknessProfiler.ts`), deterministic 2–4 week progressive on-court drill generator (`drillGenerator.ts`), lazy-loaded `DrillPlanModal.tsx` with a 1-tap `"Start in Drill Mode"` bridge into `LiveCameraModal` + `AUDIO-01` voice cues, and execute the full `v2.0` end-to-end automated verification & `README.md` update (`EVAL2-01`).

</domain>

<decisions>
## Implementation Decisions

- **D-01 (Offline `localStorage` Weakness Profiler):** Implement `frontend/src/drills/weaknessProfiler.ts` storing 10-stroke × 9-zone weakness counts in `localStorage` (`shuttlecoach_weakness_profile_v2`), auto-recording low win-prob (`< 0.45`) or `is_defensive_recovery` states from `useTacticalBoard` with a 1-tap `Reset Profile` control.
- **D-02 (Progressive Multi-Week Drill Generator):** Implement `frontend/src/drills/drillGenerator.ts` generating 2–4 week on-court drill plans (target stroke, target zone, shuttle volume, recovery footwork cue, `AUDIO-01` callout) tailored to the top weaknesses (with sensible defaults when profile is empty).
- **D-03 (Lazy `DrillPlanModal` & Drill Mode Bridge):** Create lazy-loaded `frontend/src/components/DrillPlanModal.tsx` launched from `SettingsDrawer.tsx`, featuring a `"Start in Drill Mode"` button that opens `LiveCameraModal` pre-configured for `Drill Mode` (`numPoses: 1`) + `AUDIO-01` voice cues.
- **D-04 (Full `v2.0` Verification & `README.md` Update):** Execute `.venv/bin/pytest -q`, `cd frontend && npx tsc --noEmit && npx vitest run && npm run build`, verify `<= 204,800` B main-shell gzipped budget, and update `README.md` to reflect `v2.0` capabilities.

</decisions>
