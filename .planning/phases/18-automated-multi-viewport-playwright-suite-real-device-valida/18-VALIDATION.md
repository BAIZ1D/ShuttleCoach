---
phase: 18
slug: automated-multi-viewport-playwright-suite-real-device-valida
status: draft
nyquist_compliant: false
wave_0_complete: false
created: 2026-12-08
---

# Phase 18 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | Vitest `3.2.7` (unit: 33 files, 197 tests) + Playwright `@playwright/test` `1.65.2` (E2E Chromium) |
| **Config file** | `frontend/vite.config.ts` (update `test.exclude`) + `frontend/playwright.config.ts` (Wave 1) |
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
| 18-01-01 | 01 | 1 | QA-01, QA-02 | T-18-01 | Verified official `@playwright/test` with zero postinstall | config + unit | `cd frontend && npm test && npm run typecheck` | ✅ | ⬜ pending |
| 18-01-02 | 01 | 1 | QA-03 | T-18-02 | Reads only local `frontend/dist/` paths | build script | `cd frontend && npm run build && npm run check:budget -- --strict` | ❌ W1 | ⬜ pending |
| 18-02-01 | 02 | 2 | QA-01 | — | N/A | E2E (Playwright) | `cd frontend && npx playwright test e2e/layout-matrix.spec.ts` | ❌ W2 | ⬜ pending |
| 18-02-02 | 02 | 2 | QA-02 | — | N/A | E2E (Playwright) | `cd frontend && npx playwright test e2e/dock-persistence.spec.ts e2e/jargon-guardrail.spec.ts` | ❌ W2 | ⬜ pending |
| 18-03-01 | 03 | 2 | QA-03 | T-18-03 | Protocol warns to run LAN preview only on private Wi-Fi and stop immediately after QA | doc + script | `test -f ".planning/phases/18-automated-multi-viewport-playwright-suite-real-device-valida/REAL-DEVICE-QA-PROTOCOL.md"` | ❌ W2 | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 / Wave 1 Requirements

- [ ] Install `@playwright/test` (`devDependency`) + Chromium binary (`npx playwright install chromium`)
- [ ] Exclude `e2e/**` in `frontend/vite.config.ts` (`test.exclude`)
- [ ] Create `frontend/playwright.config.ts` (Chromium-only, fake media stream flags, `vite preview` `webServer`, failure-only artifacts)
- [ ] Create `frontend/scripts/check-bundle-budget.mjs` + wire `check:budget`, `postbuild`, `preview:lan`, `test:e2e`, `test:e2e:full` in `frontend/package.json`

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Physical iOS Safari & Android Chrome testing (Dynamic Island, 16px no-zoom, Home Screen install, airplane-mode offline ONNX inference, outdoor glare readability) | QA-03 | Requires physical mobile hardware, real camera sensor, real cellular/Wi-Fi toggle, and outdoor sunlight | Follow `.planning/phases/18-automated-multi-viewport-playwright-suite-real-device-valida/REAL-DEVICE-QA-PROTOCOL.md` and fill out the Device Sign-Off Log table |

---

## Validation Sign-Off

- [ ] All tasks have `<automated>` verify or Wave 1 dependencies
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 1 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency < 90s
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
