---
phase: 11-voice-assisted-coaching-cues-tts
verified: 2026-11-17T06:12:00Z
status: gaps_found
score: 0/4 must-haves verified
gaps:
  - truth: "User can opt in to voice coaching (default OFF) in SettingsDrawer or LiveCameraModal, triggering iOS-compatible user-gesture unlock and a short confirmation cue."
    status: failed
    reason: "Phase 11 Plan 11-01 has not been executed; 11-01-SUMMARY.md and all voice coaching UI/state wiring are missing."
    artifacts:
      - path: ".planning/phases/11-voice-assisted-coaching-cues-tts/11-01-SUMMARY.md"
        issue: "File does not exist"
      - path: "frontend/src/hooks/useTacticalBoard.ts"
        issue: "No voiceEnabled, voiceStatus, activeAudioCue, or voiceCoach wiring"
      - path: "frontend/src/components/SettingsDrawer.tsx"
        issue: "No voice toggle, Test Voice trigger, or 'Voice Unavailable — Visual Cues Active' status"
      - path: "frontend/src/components/LiveCameraModal.tsx"
        issue: "No voice coaching toggle"
    missing:
      - "Execute 11-01-PLAN.md to implement voice toggle, iOS unlock gesture, and Test Voice trigger in useTacticalBoard.ts, SettingsDrawer.tsx, and LiveCameraModal.tsx"
  - truth: "Tactical recommendations emit concise 2-4 word callouts in EN, ID, MS, or TH mapped from (stroke_code, landing_zone) with speechSynthesis.cancel() queue flushing and a 1.8s rate-limit cooldown."
    status: failed
    reason: "frontend/src/audio/voiceCoach.ts and its test suite do not exist."
    artifacts:
      - path: "frontend/src/audio/voiceCoach.ts"
        issue: "File does not exist (frontend/src/audio/ directory missing)"
      - path: "frontend/src/audio/voiceCoach.test.ts"
        issue: "File does not exist"
    missing:
      - "Create frontend/src/audio/voiceCoach.ts with multilingual 10x3 callout dictionary, speechSynthesis.cancel() flush, 1.8s cooldown, and underscore lang normalization"
      - "Create frontend/src/audio/voiceCoach.test.ts"
  - truth: "Devices lacking window.speechSynthesis or an offline localService/matching-language voice automatically fall back to AudioCueBanner visual flash + navigator.vibrate(40) haptic pulse and show 'Voice Unavailable — Visual Cues Active' in SettingsDrawer."
    status: failed
    reason: "AudioCueBanner.tsx, its tests, and App.tsx/SettingsDrawer.tsx fallback wiring do not exist."
    artifacts:
      - path: "frontend/src/components/AudioCueBanner.tsx"
        issue: "File does not exist"
      - path: "frontend/src/components/AudioCueBanner.test.tsx"
        issue: "File does not exist"
      - path: "frontend/src/App.tsx"
        issue: "No <AudioCueBanner rendered"
    missing:
      - "Create frontend/src/components/AudioCueBanner.tsx and AudioCueBanner.test.tsx"
      - "Wire activeAudioCue into frontend/src/App.tsx and offline voice fallback status into SettingsDrawer.tsx"
  - truth: "Main-shell gzipped bundle remains <= 204,800 bytes and all TypeScript, Vitest, and Vite production build checks pass."
    status: partial
    reason: "Baseline frontend checks pass (tsc exit 0, 18 files / 82 tests passed, Vite build succeeded, main-shell gzipped = 98,078 B <= 204,800 B), but Phase 11 voice coaching code is not yet present in the build."
    artifacts:
      - path: "frontend/dist/assets/index-CaCQPPkA.js"
        issue: "Built without Phase 11 modules"
    missing:
      - "Re-run tsc, vitest, and Vite build + gzipped size check after executing 11-01-PLAN.md"
---

# Phase 11: Voice-Assisted Coaching Cues (TTS) Verification Report

**Phase Goal:** Players practicing on-court with earbuds or a phone speaker receive concise, non-blocking tactical voice cues in `EN`, `ID`, `MS`, or `TH`, with automatic visual/haptic fallback on offline devices missing native voice packs.
**Verified:** 2026-11-17T06:12:00Z
**Status:** gaps_found
**Re-verification:** No — initial verification

## Goal Achievement

Phase 11 has **not been executed yet**. `.planning/phases/11-voice-assisted-coaching-cues-tts/11-01-SUMMARY.md` is absent, `.planning/ROADMAP.md` lists Phase 11 as `Not started (0/TBD)`, `.planning/REQUIREMENTS.md` lists `AUDIO-01`, `AUDIO-02`, and `AUDIO-03` as `Pending`, and none of the Phase 11 source files or symbol references exist in `frontend/src/`.

### Observable Truths

| # | Truth | Status | Evidence |
| --- | --- | --- | --- |
| 1 | User can opt in to voice coaching (default OFF) in SettingsDrawer or LiveCameraModal, triggering iOS-compatible user-gesture unlock and a short confirmation cue. | ✗ FAILED | `11-01-SUMMARY.md` missing; `rg "voiceCoach\|voiceEnabled" frontend/src` returned 0 matches. |
| 2 | Tactical recommendations emit concise 2-4 word callouts in EN, ID, MS, or TH mapped from `(stroke_code, landing_zone)` with `speechSynthesis.cancel()` queue flushing and a 1.8s rate-limit cooldown. | ✗ FAILED | `frontend/src/audio/voiceCoach.ts` and `frontend/src/audio/voiceCoach.test.ts` do not exist (`frontend/src/audio/` directory missing). |
| 3 | Devices lacking `window.speechSynthesis` or an offline `localService`/matching-language voice automatically fall back to `AudioCueBanner` visual flash + `navigator.vibrate(40)` haptic pulse and show `Voice Unavailable — Visual Cues Active` in `SettingsDrawer`. | ✗ FAILED | `frontend/src/components/AudioCueBanner.tsx` and `AudioCueBanner.test.tsx` do not exist; `rg "AudioCueBanner\|Voice Unavailable" frontend/src` returned 0 matches. |
| 4 | Main-shell gzipped bundle remains `<= 204,800` bytes and all TypeScript, Vitest, and Vite production build checks pass. | ✗ FAILED (unverified for Phase 11) | Baseline pre-Phase-11 checks pass (`tsc --noEmit` exit 0, 18 files / 82 tests passed, Vite build 98,078 B main-shell gzipped), but Phase 11 code is not present in the build. |

**Score:** 0/4 truths verified

### Required Artifacts

| Artifact | Expected | Status | Details |
| -------- | -------- | ------ | ------- |
| `.planning/phases/11-voice-assisted-coaching-cues-tts/11-01-SUMMARY.md` | Execution summary for Plan 11-01 | ✗ MISSING | File does not exist |
| `frontend/src/audio/voiceCoach.ts` | Multilingual 10x3 callout dictionary, Web Speech API wrapper, iOS unlock, 1.8s cooldown | ✗ MISSING | `frontend/src/audio/` directory does not exist |
| `frontend/src/audio/voiceCoach.test.ts` | Unit tests for `voiceCoach.ts` | ✗ MISSING | File does not exist |
| `frontend/src/components/AudioCueBanner.tsx` | Non-blocking visual flash banner for offline fallback | ✗ MISSING | File does not exist |
| `frontend/src/components/AudioCueBanner.test.tsx` | Component tests for `AudioCueBanner.tsx` | ✗ MISSING | File does not exist |

### Key Link Verification

| From | To | Via | Status | Details |
| ---- | -- | --- | ------ | ------- |
| `frontend/src/hooks/useTacticalBoard.ts` | `frontend/src/audio/voiceCoach.ts` | `voiceCoach.(speak\|unlock\|testVoice\|subscribeStatus)` | ✗ NOT_WIRED | `voiceCoach` not referenced anywhere in `frontend/src` |
| `frontend/src/App.tsx` | `frontend/src/components/AudioCueBanner.tsx` | `<AudioCueBanner` | ✗ NOT_WIRED | `AudioCueBanner` not referenced anywhere in `frontend/src` |
| `frontend/src/components/SettingsDrawer.tsx` | `frontend/src/hooks/useTacticalBoard.ts` | `Voice Unavailable` fallback UI & voice toggle | ✗ NOT_WIRED | `Voice Unavailable` not referenced anywhere in `frontend/src` |

### Behavioral Spot-Checks (Baseline Codebase)

| Behavior | Command | Result | Status |
| -------- | ------- | ------ | ------ |
| TypeScript typecheck | `cd frontend && npx tsc --noEmit` | Exit 0 | ✓ PASS (baseline only) |
| Vitest unit/component suite | `cd frontend && npx vitest run` | 18 test files, 82 tests passed | ✓ PASS (baseline only; 0 Phase 11 tests) |
| Vite production build | `cd frontend && npm run build` | Built in 4.97s; PWA precache 27 entries | ✓ PASS (baseline only) |
| Main-shell gzipped size gate (`<= 204,800` B) | Python `gzip.compress(..., 9)` on `dist/index.html`, `index-*.js`, `index-*.css`, `workbox-window*.js` | `433 + 90257 + 5029 + 2359 = 98,078 B` | ✓ PASS (baseline only) |

### Requirements Coverage

| Requirement | Source Plan | Description | Status | Evidence |
| ----------- | ----------- | ----------- | ------ | -------- |
| AUDIO-01 | 11-01-PLAN.md | Ultra-short multilingual TTS coaching cues (`EN`, `ID`, `MS`, `TH`) via Web Speech API with explicit iOS user-gesture unlock and queue-flushing (`cancel()`). | ✗ BLOCKED | `voiceCoach.ts` and UI unlock triggers do not exist |
| AUDIO-02 | 11-01-PLAN.md | Rate-limited 1.5s–2.0s cue cooldown and concise 2–4 word callouts suitable for single-earbud live drill feedback. | ✗ BLOCKED | `voiceCoach.ts` does not exist |
| AUDIO-03 | 11-01-PLAN.md | Automatic visual/haptic fallback when a device lacks offline `localService` TTS voices. | ✗ BLOCKED | `AudioCueBanner.tsx` and `SettingsDrawer.tsx` fallback status do not exist |

### Gaps Summary

Phase 11 (`11-01-PLAN.md`) has not been executed yet. All Phase 11 implementation files (`voiceCoach.ts`, `voiceCoach.test.ts`, `AudioCueBanner.tsx`, `AudioCueBanner.test.tsx`), UI/hook integrations (`useTacticalBoard.ts`, `SettingsDrawer.tsx`, `LiveCameraModal.tsx`, `App.tsx`), and `11-01-SUMMARY.md` are missing. Baseline frontend checks (`tsc --noEmit`, 18 Vitest files / 82 tests, `npm run build`, 98,078 B main-shell gzipped) pass on the Phase 10 codebase.

---

_Verified: 2026-11-17T06:12:00Z_
_Verifier: the agent (gsd-verifier)_
