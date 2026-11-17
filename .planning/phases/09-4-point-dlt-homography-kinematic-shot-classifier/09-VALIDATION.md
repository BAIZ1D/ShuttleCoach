---
phase: 09
slug: 4-point-dlt-homography-kinematic-shot-classifier
status: draft
nyquist_compliant: true
wave_0_complete: true
created: 2026-11-17
---

# Phase 09 — Validation Strategy

| Property | Value |
|----------|-------|
| **Python Suite** | `.venv/bin/pytest tests/test_kinematic_classifier.py -q` |
| **Frontend Suite** | `cd frontend && npx tsc --noEmit && npx vitest run && npm run build` |

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Test Type | Automated Command | Status |
|---------|------|------|-------------|-----------|-------------------|--------|
| 09-01-01 | 01 | 1 | CAM-04 | unit + parity | `.venv/bin/pytest tests/test_kinematic_classifier.py -q` | ⬜ pending |
| 09-02-01 | 02 | 2 | CAM-01 | unit + component | `cd frontend && npx vitest run src/perception/homography.test.ts src/components/CourtCalibrationModal.test.tsx` | ⬜ pending |
| 09-02-02 | 02 | 2 | CAM-04 | unit + build | `cd frontend && npx tsc --noEmit && npx vitest run && npm run build` | ⬜ pending |

**Approval:** approved 2026-11-17
