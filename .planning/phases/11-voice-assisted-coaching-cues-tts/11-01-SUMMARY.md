---
phase: 11-voice-assisted-coaching-cues-tts
plan: 01
subsystem: audio
tags: [web-speech-api, tts, multilingual, pwa, haptic-fallback, accessibility]

requires:
  - phase: 10-live-camera-perception-homography
    provides: LiveCameraModal and real-time 2D radar stroke/position updates
provides:
  - Multilingual Web Speech API voice coaching engine (`voiceCoach.ts`) with 10x3x4 static callout dictionary
  - Non-blocking visual fallback banner (`AudioCueBanner.tsx`) and `navigator.vibrate(40)` haptic cue
  - Opt-in voice controls, iOS gesture unlock, and offline voice status indicator in `SettingsDrawer`, `LiveCameraModal`, and `useTacticalBoard`
affects: [frontend-ui, live-camera, tactical-board]

tech-stack:
  added: []
  patterns:
    - "Static closed-set 10x3x4 callout dictionary preventing dynamic template evaluation or XSS"
    - "BCP-47 underscore normalization (`id_ID` -> `id-id`) and offline `localService` voice filtering"
    - "1.8s rate-limit cooldown + synchronous `speechSynthesis.cancel()` queue flushing"

key-files:
  created:
    - frontend/src/audio/voiceCoach.ts
    - frontend/src/audio/voiceCoach.test.ts
    - frontend/src/components/AudioCueBanner.tsx
    - frontend/src/components/AudioCueBanner.test.tsx
  modified:
    - frontend/src/hooks/useTacticalBoard.ts
    - frontend/src/components/SettingsDrawer.tsx
    - frontend/src/components/SettingsDrawer.test.tsx
    - frontend/src/components/LiveCameraModal.tsx
    - frontend/src/components/LiveCameraModal.test.tsx
    - frontend/src/App.tsx

key-decisions:
  - "Used static closed-set CALLOUT_DICTIONARY for all 10 core BWF strokes across 3 lateral zones in EN, ID, MS, TH."
  - "Defaulted voice coaching to OFF with synchronous user-gesture unlockVoice() in SettingsDrawer and LiveCameraModal for iOS Safari compatibility."
  - "Enforced 1800ms cooldown with null initial timestamp so first callout never triggers rate-limiting even at epoch 0."

patterns-established:
  - "Graceful offline TTS degradation: missing speechSynthesis or non-localService offline voice triggers AudioCueBanner + navigator.vibrate(40)."

requirements-completed: [AUDIO-01, AUDIO-02, AUDIO-03]

duration: 4min
completed: 2026-11-17
---

# Phase 11 Plan 01: Voice-Assisted Coaching Cues (TTS) Summary

**Multilingual Web Speech API voice coaching engine (`EN`, `ID`, `MS`, `TH`) with iOS gesture unlock, `cancel()` queue flushing, 1.8s cooldown, and automatic `AudioCueBanner` + `navigator.vibrate(40)` offline fallback.**

## Performance

- **Duration:** 4 min
- **Started:** 2026-11-17T06:12:30Z
- **Completed:** 2026-11-17T06:16:36Z
- **Tasks:** 2
- **Files modified:** 10

## Accomplishments
- Implemented `frontend/src/audio/voiceCoach.ts` with a static 10x3x4 `CALLOUT_DICTIONARY`, `zoneToDirection()`, `getCalloutPhrase()`, BCP-47 underscore normalization (`id_ID`, `ms_MY`), `voiceschanged` subscription, `unlockVoice()`, `testVoice()`, `cancel()` queue flushing, 1.8s cooldown, and `navigator.vibrate(40)` fallback.
- Built `frontend/src/components/AudioCueBanner.tsx` as a non-blocking (`pointer-events-none`) high-contrast `role="status"` visual flash banner.
- Wired `voiceEnabled` (default OFF), `voiceStatus`, `activeAudioCue`, `toggleVoice`, and `testVoice` into `useTacticalBoard.ts`, `SettingsDrawer.tsx`, `LiveCameraModal.tsx`, and `App.tsx`.
- Verified `tsc --noEmit`, 20 Vitest suites (91 tests), `npm run build`, and main-shell gzipped bundle size at `98,230` bytes (`<= 204,800` bytes).

## Task Commits

Each task was committed atomically:

1. **Task 1: Implement multilingual Web Speech API voiceCoach engine and unit tests** - `33355ea` (feat)
2. **Task 2: Build AudioCueBanner fallback UI and wire voice controls into board, SettingsDrawer, LiveCameraModal, and App** - `e917afd` (feat)

## Files Created/Modified
- `frontend/src/audio/voiceCoach.ts` - Web Speech API wrapper, 10x3x4 callout dictionary, cooldown, iOS unlock, and offline voice status detection
- `frontend/src/audio/voiceCoach.test.ts` - Unit tests for dictionary, normalization, `voiceschanged`, `cancel()`, 1.8s cooldown, and vibrate/visual fallback
- `frontend/src/components/AudioCueBanner.tsx` - Non-blocking visual cue banner for offline/missing-voice fallback
- `frontend/src/components/AudioCueBanner.test.tsx` - Component tests for `AudioCueBanner`
- `frontend/src/hooks/useTacticalBoard.ts` - Voice state, status subscription, recommendation cue dispatch, and 2.2s banner auto-clear
- `frontend/src/components/SettingsDrawer.tsx` - Voice Coaching (TTS) section with status pill (`Voice Ready` / `Voice Unavailable — Visual Cues Active`), toggle, and `Test Voice`
- `frontend/src/components/SettingsDrawer.test.tsx` - Tests for voice toggle, `Test Voice`, and status pill
- `frontend/src/components/LiveCameraModal.tsx` - Compact Voice Cues toggle and `Test Voice` row inside live modal
- `frontend/src/components/LiveCameraModal.test.tsx` - Tests for modal voice controls
- `frontend/src/App.tsx` - Renders `AudioCueBanner` and passes voice props to `SettingsDrawer` and `LiveCameraModal`

## Decisions Made
None - followed plan as specified.

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered
None.

## User Setup Required
None - no external service configuration required.

## Next Phase Readiness
- Phase 11 is complete; all `AUDIO-01`, `AUDIO-02`, and `AUDIO-03` requirements are satisfied and verified.
- Ready for Phase 12 (`server side video clip analysis`).

## Self-Check: PASSED
- `frontend/src/audio/voiceCoach.ts`: FOUND
- `frontend/src/audio/voiceCoach.test.ts`: FOUND
- `frontend/src/components/AudioCueBanner.tsx`: FOUND
- `frontend/src/components/AudioCueBanner.test.tsx`: FOUND
- Commit `33355ea`: FOUND
- Commit `e917afd`: FOUND
