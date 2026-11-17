# Phase 10: On-Device Live Perception Engine & 2D Radar - Context

**Gathered:** 2026-11-17
**Status:** Ready for planning

<domain>
## Phase Boundary

Deliver real-time on-device live camera perception for Singles (`Live Match` and `Drill Mode`), combining lazy-loaded `@mediapipe/tasks-vision` `PoseLandmarker` Lite ankle/wrist tracking, 3-frame temporal differencing + 2D Kalman shuttle tracking with velocity-inflection hit detection, event-driven `classifyKinematic` + `OnnxTacticalPredictor` updates onto the live 2D court radar, and a Synthetic Rally Demo simulator — while preserving `<= 204,800` bytes main-shell gzipped size.

</domain>

<decisions>
## Implementation Decisions

### Pose Tracking & Lazy Asset Loading
- **D-01 (Dynamic Import of `@mediapipe/tasks-vision`):** Lazy-load `@mediapipe/tasks-vision` (`PoseLandmarker` Lite) only when Live Camera Mode is opened, keeping initial main-shell gzipped size strictly `<= 204,800` bytes.
- **D-02 (Ankle/Wrist/Shoulder Landmarks):** Extract ankles (`27`, `28`) midpoint projected via Phase 9 $H$ for `(x, y)` floor position, plus wrists (`15`, `16`) and shoulders (`11`, `12`) for overhead vs underhand height (`numPoses: 2` Live, `numPoses: 1` Drill).
- **D-03 (Graceful Camera Fallback + Synthetic Simulator):** Handle denied/missing `getUserMedia` gracefully and include a Synthetic Rally Demo mode to test live 2D radar + hit-inflection triggering without a physical tripod.

### Shuttle Kalman Hit-Inflection & Live 2D Radar
- **D-04 (3-Frame Differencing + 2D Kalman + Hit Inflection):** Detect moving shuttle candidates via 3-frame temporal differencing, track `(u, v, v_u, v_v)` with a 2D constant-velocity Kalman filter, and trigger `classifyKinematic` + `OnnxTacticalPredictor` once per opponent hit (`v_y` sign reversal or wrist proximity, 400ms refractory cooldown).
- **D-05 (Live 2D Radar Integration):** Feed detected `(player_x, player_y, opp_x, opp_y, incoming_stroke)` into `useTacticalBoard` so the existing BWF court SVG, Top-3 arrows, and coaching peek bar update in real time.
- **D-06 (Live Match & Drill Mode Toggle):** Support both `Live Match` (`numPoses: 2` + shuttle tracking) and `Drill Mode` (`numPoses: 1` + manual feed stroke selector).

</decisions>

<code_context>
## Existing Code Insights
- `frontend/src/perception/homography.ts`: Phase 9 pure TS 8×8 DLT solver + `localStorage` persistence.
- `frontend/src/perception/kinematicClassifier.ts`: Phase 9 `buildKinematicFeatures` + `onnxPredictor.classifyKinematic`.
- `frontend/src/hooks/useTacticalBoard.ts`: Central court state ready for live radar updates.
</code_context>

<specifics>
## Specific Ideas
- Event-driven triggering (~1–2 Hz on opponent hit) instead of 30 Hz continuous inference.
</specifics>

<deferred>
## Deferred Ideas
None.
</deferred>
