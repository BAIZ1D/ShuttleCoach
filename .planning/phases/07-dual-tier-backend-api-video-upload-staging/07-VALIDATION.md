---
phase: 07
slug: dual-tier-backend-api-video-upload-staging
status: draft
nyquist_compliant: true
wave_0_complete: false
created: 2026-11-17
---

# Phase 07 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Backend Framework** | pytest `>= 8.2.0` + FastAPI `TestClient` (`httpx`) |
| **Frontend Framework** | Vitest `^3.2.4` + React Testing Library `16.3.3` + `jsdom` |
| **Quick run command** | `.venv/bin/pytest tests/test_api.py -q` |
| **Full suite command** | `.venv/bin/pytest tests/test_api.py -q && cd frontend && npx tsc --noEmit && npx vitest run && npm run build` |
| **Estimated runtime** | ~12 seconds |

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Threat Ref | Secure Behavior | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|------------|-----------------|-----------|-------------------|-------------|--------|
| 07-01-01 | 01 | 1 | TIER2-01, TIER2-02 | T-07-01, T-07-02 | Explicit CORS allowlist; `extra="forbid"` zero-PII telemetry rejection (`<= 50` events) | unit + integration | `.venv/bin/pytest tests/test_api.py -k "health or model or telemetry" -q` | ❌ W1 | ⬜ pending |
| 07-02-01 | 02 | 2 | TIER2-03 | T-07-03 | Strict `<= 50MB` MP4/MOV validation + OpenAPI 3.1 contract | unit + integration | `.venv/bin/pytest tests/test_api.py -q` | ❌ W1 | ⬜ pending |
| 07-02-02 | 02 | 2 | TIER2-01..03 | T-07-04 | Non-blocking `tier2Client.ts` (`sendBeacon` + `AbortSignal.timeout`), `<= 200KB` shell | unit + component + build | `cd frontend && npx tsc --noEmit && npx vitest run && npm run build` | ✅ partial | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Validation Sign-Off

- [x] All tasks have `<automated>` verify
- [x] Sampling continuity: every task has automated verify
- [x] No watch-mode flags
- [x] Feedback latency < 15s
- [x] `nyquist_compliant: true` set in frontmatter

**Approval:** approved 2026-11-17
