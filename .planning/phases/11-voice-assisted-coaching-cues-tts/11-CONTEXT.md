# Phase 11: Voice-Assisted Coaching Cues (TTS) - Context

**Gathered:** 2026-11-17
**Status:** Ready for planning

<domain>
## Phase Boundary

Deliver non-blocking, ultra-short multilingual (`EN`, `ID`, `MS`, `TH`) voice coaching cues for live drills and sparring using the browser Web Speech API (`window.speechSynthesis`), with explicit iOS user-gesture unlock, 1.8s rate-limit cooldown, and automatic visual/haptic fallback when offline devices lack native voice packs.

</domain>

<decisions>
## Implementation Decisions

- **D-01 (Web Speech API `voiceCoach.ts`):** Implement `frontend/src/audio/voiceCoach.ts` using `window.speechSynthesis` (`en-US`, `id-ID`, `ms-MY`, `th-TH` with underscore normalization), `voiceschanged` detection, explicit iOS user-gesture unlock, and `cancel()` queue-flushing.
- **D-02 (2–4 Word Directional Callouts + 1.8s Cooldown):** Map `(stroke_code, landing_zone)` to concise 2–4 word callouts in `EN`/`ID`/`MS`/`TH` (e.g., `"Cross drop"`, `"Deep lift"`, `"Drop silang"`) with a 1.8s rate-limit cooldown so live drills never queue stale speech.
- **D-03 (Visual/Haptic Fallback for Missing Voices):** When `speechSynthesis` is unsupported or no matching `localService`/language voice exists offline, display a crisp flash cue banner (`AudioCueBanner`) + optional `navigator.vibrate?.(40)` pulse and surface `Voice Unavailable — Visual Cues Active` in `SettingsDrawer`.
- **D-04 (Opt-In Toggle + `Test Voice` Trigger):** Default OFF; enabling in `SettingsDrawer` or `LiveCameraModal` performs the iOS unlock gesture and speaks a short confirmation/test cue.

</decisions>

<code_context>
## Existing Code Insights
- `frontend/src/hooks/useTacticalBoard.ts`: Emits `recommendation` updates on puck drags and live perception hits.
- `frontend/src/components/SettingsDrawer.tsx` & `LiveCameraModal.tsx`: Natural toggle/test locations.
</code_context>
