---
phase: 18
slug: automated-multi-viewport-playwright-suite-real-device-valida
status: ready
nyquist_compliant: true
wave_0_complete: false
created: 2026-12-08
updated: 2026-12-08
---

# Phase 18 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | Vitest `3.2.7` (unit: 33 files, 197 tests) + Playwright `@playwright/test` `1.65.2` (E2E Chromium) |
| **Config file** | `frontend/vite.config.ts` (update `test.exclude`) + `frontend/playwright.config.ts` (Plan 18-01) |
| **Quick run command** | `cd frontend && npm test && npm run typecheck && npm run check:budget` |
| **Full suite command** | `cd frontend && npm run test:e2e:full && npm test` |
| **Estimated runtime** | ~90 seconds |

---

## Sampling Rate

- **After every task commit:** Run `cd frontend && npm test && npm run typecheck`
- **After every plan wave:** Run `cd frontend && npm run test:e2e:full && npm test`
- **Before `/gsd-verify-work`:** Full suite must be green
- **Max feedback latency:** 90 seconds

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Threat Ref | Secure Behavior | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|------------|-----------------|-----------|-------------------|-------------|--------|
| 18-01-01 | 01 | 1 | QA-01, QA-02 | T-18-SC, T-18-01 | Official `@playwright/test` registry-verified (`scripts: {}`); `webServer` loopback `127.0.0.1:4173` only | config + unit | `cd frontend && npm test && npm run typecheck && npx playwright --version` | ✅ | ⬜ pending |
| 18-01-02 | 01 | 1 | QA-01, QA-02 | — | Safe-area & 44px touch-target fixes preserve existing component contracts | unit + typecheck | `cd frontend && npm test && npm run typecheck` | ✅ | ⬜ pending |
| 18-01-03 | 01 | 1 | QA-03 | T-18-02 | Validates all resolved asset paths stay inside `frontend/dist/` | build script | `cd frontend && npm run build && npm run check:budget -- --strict` | ❌ W1 | ⬜ pending |
| 18-02-01 | 02 | 2 | QA-01, QA-02 | — | Typed Playwright helpers for CDP safe-area, geometry math, and 8-surface navigation | typecheck | `cd frontend && npm run typecheck` | ❌ W2 | ⬜ pending |
| 18-02-02 | 02 | 2 | QA-01 | T-18-05 | Reuses 1 page per `(viewport, theme)` + `workers: 2` to prevent M1 8GB RAM OOM | E2E (Playwright) | `cd frontend && npx playwright test e2e/layout-matrix.spec.ts` | ❌ W2 | ⬜ pending |
| 18-02-03 | 02 | 2 | QA-02 | T-18-04 | Uses Chromium fake camera stream; never touches real host hardware | E2E (Playwright) + unit | `cd frontend && npx playwright test e2e/dock-persistence.spec.ts e2e/jargon-guardrail.spec.ts && npm test` | ❌ W2 | ⬜ pending |
| 18-03-01 | 03 | 2 | QA-03 | T-18-03 | Protocol warns to run LAN preview / HTTPS tunnels only on private Wi-Fi and stop immediately after QA | doc check | `test -f ".planning/phases/18-automated-multi-viewport-playwright-suite-real-device-valida/REAL-DEVICE-QA-PROTOCOL.md" && grep -q "preview:lan" ".planning/phases/18-automated-multi-viewport-playwright-suite-real-device-valida/REAL-DEVICE-QA-PROTOCOL.md"` | ❌ W2 | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 1 Foundation Requirements

- [ ] Install `@playwright/test` (`devDependency`) + Chromium binary (`npx playwright install chromium`)
- [ ] Exclude `e2e/**` in `frontend/vite.config.ts` (`test.exclude`)
- [ ] Create `frontend/playwright.config.ts` (Chromium-only, fake media stream flags, `vite preview` `webServer`, failure-only artifacts)
- [ ] Fix safe-area padding in `SettingsDrawer.tsx`, `CourtCalibrationModal.tsx`, `DrillPlanModal.tsx` and 44px dock buttons in `LiveCameraDock.tsx`
- [ ] Create `frontend/scripts/check-bundle-budget.mjs` + wire `check:budget`, `postbuild`, `preview:lan`, `test:e2e`, `test:e2e:full` in `frontend/package.json`

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Physical iOS Safari & Android Chrome testing (Dynamic Island, 16px no-zoom, Home Screen install, airplane-mode offline ONNX inference, outdoor glare readability) | QA-03 | Requires physical mobile hardware, real camera sensor, real cellular/Wi-Fi toggle, and outdoor sunlight | Follow `.planning/phases/18-automated-multi-viewport-playwright-suite-real-device-valida/REAL-DEVICE-QA-PROTOCOL.md` and fill out the Device Sign-Off Log table |

---

## Validation Sign-Off

- [x] All tasks have `<automated>` verify or Wave 1 dependencies
- [x] Sampling continuity: no 3 consecutive tasks without automated verify
- [x] Wave 1 covers all foundation dependencies
- [x] No watch-mode flags
- [x] Feedback latency < 90s
- [x] `nyquist_compliant: true` set in frontmatter

**Approval:** ready
