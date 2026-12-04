---
phase: 15
slug: authentic-bwf-tournament-court-visual-redesign
status: draft
nyquist_compliant: false
wave_0_complete: false
created: 2026-12-04
---

# Phase 15 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | Vitest `3.2.7` + `@testing-library/react` `16.3.0` + `jsdom` `25.0.1` |
| **Config file** | `frontend/vite.config.ts` (`test.environment = 'jsdom'`, `setupFiles = './src/test/setup.ts'`) |
| **Quick run command** | `cd frontend && npx vitest run src/utils/zoneLabels.test.ts src/components/CourtCanvas.test.tsx src/components/CoachingPeekBar.test.tsx src/components/TopCornerControls.test.tsx src/components/RadialStrokeWheel.test.tsx src/components/SettingsDrawer.test.tsx src/components/AudioCueBanner.test.tsx src/App.test.tsx` |
| **Full suite command** | `cd frontend && npm run typecheck && npm test && npm run build` |
| **Estimated runtime** | ~10 seconds |

---

## Sampling Rate

- **After every task commit:** Run targeted `npx vitest run <modified-test-files>` (< 10s)
- **After every plan wave:** Run `cd frontend && npm run typecheck && npm test`
- **Before `/gsd-verify-work`:** Full suite must be green (`27+` test files, `120+` tests) + `npm run build` gzipped bundle check (`<= 200 KB`)
- **Max feedback latency:** 15 seconds

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Threat Ref | Secure Behavior | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|------------|-----------------|-----------|-------------------|-------------|--------|
| 15-01-01 | 01 | 1 | `COURT-02` | T-15-01 | Safe finite integer zone fallback (`1..9` else `Out of Bounds`) with zero HTML injection | unit | `cd frontend && npx vitest run src/utils/zoneLabels.test.ts` | ❌ W0 | ⬜ pending |
| 15-01-02 | 01 | 1 | `COURT-01` | T-15-02 | Defensive `theme` lookup (`?? 'green'`) prevents render crash on invalid `localStorage` values | unit | `cd frontend && npx vitest run src/utils/zoneLabels.test.ts src/components/CourtCanvas.test.tsx` | ✅ | ⬜ pending |
| 15-02-01 | 02 | 2 | `COURT-01`, `COURT-02` | T-15-01 | Static JSX `<tspan>` zone labels, BWF mat/alleys/net/pucks/shuttlecock inside `VIEWBOX` | unit | `cd frontend && npx vitest run src/components/CourtCanvas.test.tsx src/components/CourtOverlay.test.tsx` | ✅ | ⬜ pending |
| 15-03-01 | 03 | 2 | `COURT-01`, `COURT-02` | T-15-02 | Theme-aware Warm-Neutral Light & Matte Slate chrome across Header, Action Strip, `CoachingPeekBar`, `RadialStrokeWheel`, `SettingsDrawer`, `AudioCueBanner` | unit | `cd frontend && npx vitest run src/App.test.tsx src/components/TopCornerControls.test.tsx src/components/CoachingPeekBar.test.tsx src/components/RadialStrokeWheel.test.tsx src/components/SettingsDrawer.test.tsx src/components/AudioCueBanner.test.tsx` | ✅ | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [ ] `frontend/src/utils/zoneLabels.test.ts` — unit tests for `getZoneLabel()` and `getZoneLabelParts()` covering Zones `1–9` and out-of-bounds/NaN fallbacks (`COURT-02`).

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Visual outdoor legibility & broadcast aesthetic polish across Green and Dark themes on mobile portrait (`360×640`, `390×844`) | `COURT-01`, `COURT-02` | Automated jsdom tests verify SVG structure, tokens, and contrast hexes but cannot evaluate human visual balance or glare readability | Run `cd frontend && npm run dev`, open in mobile device emulation (`360×640` and `390×844`), toggle Green/Dark themes in Settings, drag `Me`/`Opp`/`Shuttle`, and verify crisp BWF lines, dimmed alleys, Broadcast Net Band, unobstructed 9-zone labels, and cohesive chrome alignment. |

---

## Validation Sign-Off

- [ ] All tasks have `<automated>` verify or Wave 0 dependencies
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency < 15s
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
