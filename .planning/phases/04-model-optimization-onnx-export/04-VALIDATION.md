---
phase: 4
slug: model-optimization-onnx-export
status: draft
nyquist_compliant: true
wave_0_complete: false
created: 2026-11-13
---

# Phase 4 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | pytest 9.2.0 |
| **Config file** | `pyproject.toml` |
| **Quick run command** | `.venv/bin/pytest tests/test_onnx_export.py -v` |
| **Full suite command** | `.venv/bin/pytest -v` |
| **Estimated runtime** | ~8 seconds |

---

## Sampling Rate

- **After every task commit:** Run `.venv/bin/pytest tests/test_onnx_export.py -v`
- **After every plan wave:** Run `.venv/bin/pytest -v`
- **Before `/gsd-verify-work`:** Full suite must be green
- **Max feedback latency:** 15 seconds

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Threat Ref | Secure Behavior | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|------------|-----------------|-----------|-------------------|-------------|--------|
| 04-01-01 | 01 | 1 | EXPORT-01 | — | Install pinned ONNX toolchain (`onnx`, `onnxruntime`, `onnxmltools`, `skl2onnx`, `onnxscript`) in `pyproject.toml` | smoke | `.venv/bin/python -c "import onnx, onnxruntime, onnxmltools, skl2onnx"` | ✅ | ⬜ pending |
| 04-01-02 | 01 | 1 | EXPORT-01, EXPORT-02 | T-04-01 | Export valid single-file ONNX graphs (`zipmap=False`, `external_data=False`), `policy_config.json`, and SHA-256 `manifest.json` (`<= 10 MB`) | integration | `.venv/bin/python -m src.export.onnx_export --output-dir models/onnx` | ❌ W0 | ⬜ pending |
| 04-02-01 | 02 | 2 | EXPORT-03 | T-04-01 | Verify `onnx.checker`, `±1e-4` numerical parity across all 3,253 `test.parquet` rows, serve/boundary edge cases, Top-3 agreement, `<= 10 MB` size, and `< 50 ms` CPU latency | integration | `.venv/bin/pytest tests/test_onnx_export.py -v` | ❌ W0 | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [ ] `tests/test_onnx_export.py` — full parity, bundle size, manifest SHA-256, and latency test suite for `EXPORT-01`, `EXPORT-02`, `EXPORT-03`
- [ ] `src/export/` package (`onnx_export.py`, `parity.py`) — automated export and verification CLI

---

## Manual-Only Verifications

*All phase behaviors have automated verification.*

---

## Validation Sign-Off

- [x] All tasks have `<automated>` verify or Wave 0 dependencies
- [x] Sampling continuity: no 3 consecutive tasks without automated verify
- [x] Wave 0 covers all MISSING references
- [x] No watch-mode flags
- [x] Feedback latency < 15s
- [x] `nyquist_compliant: true` set in frontmatter

**Approval:** approved 2026-11-13
