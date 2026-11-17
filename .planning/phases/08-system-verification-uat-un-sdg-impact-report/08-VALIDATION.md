---
phase: 08
slug: system-verification-uat-un-sdg-impact-report
status: draft
nyquist_compliant: true
wave_0_complete: true
created: 2026-11-17
---

# Phase 08 — Validation Strategy

| Property | Value |
|----------|-------|
| **Python Suite** | `.venv/bin/pytest -q` |
| **Frontend Suite** | `cd frontend && npx tsc --noEmit && npx vitest run && npm run build` |
| **Viewport Audit** | `360×640`, `390×844`, `428×926` overflow & `>= 48px` touch-target check |

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Test Type | Automated Command | Status |
|---------|------|------|-------------|-----------|-------------------|--------|
| 08-01-01 | 01 | 1 | EVAL-01 | integration | `.venv/bin/pytest -q && cd frontend && npx tsc --noEmit && npx vitest run && npm run build` | ⬜ pending |
| 08-01-02 | 01 | 1 | EVAL-02 | audit | Viewport `360–428px` overflow & `>= 48px` touch-target check + `08-UAT.md` | ⬜ pending |
| 08-02-01 | 02 | 2 | EVAL-03 | doc-verify | Verify `.planning/reports/UN_SDG_IMPACT_REPORT.md` & `README.md` metrics against manifests | ⬜ pending |

**Approval:** approved 2026-11-17
