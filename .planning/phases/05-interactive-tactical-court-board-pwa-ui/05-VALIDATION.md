---
phase: 05
slug: interactive-tactical-court-board-pwa-ui
status: draft
nyquist_compliant: true
wave_0_complete: false
created: 2026-11-17
---

# Phase 05 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | Vitest `^3.2.4` + React Testing Library `16.3.3` + `jsdom` |
| **Config file** | `frontend/vite.config.ts` (`test` block) — **Wave 0** |
| **Quick run command** | `cd frontend && npx vitest run` |
| **Full suite command** | `cd frontend && npx tsc --noEmit && npx vitest run && npm run build` |
| **Estimated runtime** | ~10 seconds |

---

## Sampling Rate

- **After every task commit:** Run `cd frontend && npx tsc --noEmit && npx vitest run`
- **After every plan wave:** Run `cd frontend && npx tsc --noEmit && npx vitest run && npm run build` + `<= 200KB` gzipped shell budget check
- **Before `/gsd-verify-work`:** Full suite must be green + `<= 200KB` budget verified
- **Max feedback latency:** 15 seconds

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Threat Ref | Secure Behavior | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|------------|-----------------|-----------|-------------------|-------------|--------|
| 05-01-01 | 01 | 1 | BOARD-01 | T-05-01 | Clamped coordinate bounds (`[-1.0, 6.18] × [-1.0, 14.4]`) | unit | `cd frontend && npx vitest run src/utils/courtGeometry.test.ts` | ❌ W0 | ⬜ pending |
| 05-01-02 | 01 | 1 | BOARD-01, NFR-05 | — | `<= 200KB` gzipped shell budget | unit + build | `cd frontend && npx vitest run src/components/CourtCanvas.test.tsx && npm run build` | ❌ W0 | ⬜ pending |
| 05-02-01 | 02 | 2 | BOARD-02 | T-05-01 | `Number.isFinite` + half-court `y` clamping on pointer input | unit | `cd frontend && npx vitest run src/hooks/useCourtPointers.test.ts` | ❌ W0 | ⬜ pending |
| 05-02-02 | 02 | 2 | BOARD-03 | — | 10 core strokes + `Serve Start` (`ball_round === 1` sentinel) | component | `cd frontend && npx vitest run src/components/RadialStrokeWheel.test.tsx` | ❌ W0 | ⬜ pending |
| 05-03-01 | 03 | 3 | BOARD-04 | T-05-02 | React JSX rendering (no `dangerouslySetInnerHTML`) | unit + component | `cd frontend && npx vitest run src/engine/mockPredictor.test.ts src/components/CourtOverlay.test.tsx` | ❌ W0 | ⬜ pending |
| 05-03-02 | 03 | 3 | BOARD-05 | T-05-02 | Static `policy_config.json` cues (`en`/`id`/`ms`/`th`) | component | `cd frontend && npx vitest run src/components/CoachingPeekBar.test.tsx src/components/SettingsDrawer.test.tsx` | ❌ W0 | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [ ] `frontend/package.json` & `frontend/tsconfig.json` & `frontend/vite.config.ts` — project scaffold + Vitest `jsdom` setup
- [ ] `frontend/src/test/setup.ts` — `@testing-library/jest-dom` matchers
- [ ] Test files listed in Per-Task Verification Map above

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Multi-touch simultaneous 2-finger drag on physical mobile touchscreen | BOARD-02 | `jsdom` does not simulate physical hardware multi-touch gestures | Open PWA on mobile device or Chrome DevTools touch emulator, drag My Position and Opponent Position simultaneously. |
| Mobile viewport zero-overflow at `360px–428px` | BOARD-01 | Visual layout inspection on real viewport | Inspect at `360×640` and `428×926` in browser responsive mode; confirm zero horizontal/vertical overflow. |

---

## Validation Sign-Off

- [x] All tasks have `<automated>` verify or Wave 0 dependencies
- [x] Sampling continuity: no 3 consecutive tasks without automated verify
- [x] Wave 0 covers all MISSING references
- [x] No watch-mode flags
- [x] Feedback latency < 15s
- [x] `nyquist_compliant: true` set in frontmatter

**Approval:** approved 2026-11-17
