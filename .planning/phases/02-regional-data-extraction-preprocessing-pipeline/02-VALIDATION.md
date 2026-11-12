---
phase: 02
slug: regional-data-extraction-preprocessing-pipeline
status: draft
nyquist_compliant: true
wave_0_complete: false
created: 2026-11-12
---

# Phase 02 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | pytest 8.2+ (Python 3.12, Apple Silicon M1) |
| **Config file** | `pyproject.toml` (Wave 0 configures pytest rootdir and pythonpath) |
| **Quick run command** | `/opt/homebrew/bin/uv run pytest tests/test_data_pipeline.py -m "not slow" -q` |
| **Full suite command** | `/opt/homebrew/bin/uv run pytest tests/test_data_pipeline.py -v` |
| **Estimated runtime** | ~5 seconds |

---

## Sampling Rate

- **After every task commit:** Run `/opt/homebrew/bin/uv run pytest tests/test_data_pipeline.py -m "not slow" -q`
- **After every plan wave:** Run `/opt/homebrew/bin/uv run pytest tests/test_data_pipeline.py -v`
- **Before `/gsd-verify-work`:** Full suite must be green
- **Max feedback latency:** 5 seconds

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Threat Ref | Secure Behavior | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|------------|-----------------|-----------|-------------------|-------------|--------|
| 02-01-01 | 01 | 0 | DATA-01 | — | N/A | setup | `/opt/homebrew/bin/uv run python -c "import pytest, pandas, pyarrow, numpy, sklearn"` | ❌ W0 | ⬜ pending |
| 02-01-02 | 01 | 1 | DATA-01 | — | N/A | unit | `/opt/homebrew/bin/uv run pytest tests/test_data_pipeline.py -k test_roster` | ❌ W0 | ⬜ pending |
| 02-01-03 | 01 | 1 | DATA-01 | — | N/A | unit | `/opt/homebrew/bin/uv run pytest tests/test_data_pipeline.py -k test_extraction_filter` | ❌ W0 | ⬜ pending |
| 02-02-01 | 02 | 2 | DATA-02 | — | N/A | unit | `/opt/homebrew/bin/uv run pytest tests/test_data_pipeline.py -k test_homography` | ❌ W0 | ⬜ pending |
| 02-02-02 | 02 | 2 | DATA-03 | — | N/A | unit | `/opt/homebrew/bin/uv run pytest tests/test_data_pipeline.py -k test_cleaner` | ❌ W0 | ⬜ pending |
| 02-03-01 | 03 | 3 | DATA-04 | — | N/A | unit | `/opt/homebrew/bin/uv run pytest tests/test_data_pipeline.py -k test_features` | ❌ W0 | ⬜ pending |
| 02-03-02 | 03 | 3 | DATA-05 | — | N/A | unit | `/opt/homebrew/bin/uv run pytest tests/test_data_pipeline.py -k test_splitter` | ❌ W0 | ⬜ pending |
| 02-03-03 | 03 | 3 | DATA-05 | — | N/A | integration | `/opt/homebrew/bin/uv run pytest tests/test_data_pipeline.py -k test_e2e_pipeline` | ❌ W0 | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [ ] `.venv` virtual environment initialized via `/opt/homebrew/bin/uv venv -p /opt/homebrew/bin/python3.12 .venv`
- [ ] Dependencies installed: `pyarrow`, `pandas`, `numpy`, `scikit-learn`, `pytest`
- [ ] `pyproject.toml` with pytest configuration (`pythonpath = ["."]`)
- [ ] `tests/fixtures/mock_match/` synthetic match fixture directory
- [ ] `tests/test_data_pipeline.py` test harness stubs covering roster, homography, cleaner, features, splitter, and e2e pipeline
- [ ] `data/processed/.gitkeep` directory initialized

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Visual inspection of sample transformed rally coordinates on court diagram | DATA-02, DATA-04 | Qualitative spatial sanity verification | Plot 1 sample rally's trajectory points onto court boundary SVG/PNG to confirm active player attacks upward and left-handed player attacks are properly mirrored |

---

## Validation Sign-Off

- [x] All tasks have `<automated>` verify or Wave 0 dependencies
- [x] Sampling continuity: no 3 consecutive tasks without automated verify
- [x] Wave 0 covers all MISSING references
- [x] No watch-mode flags
- [x] Feedback latency < 5s
- [x] `nyquist_compliant: true` set in frontmatter

**Approval:** pending YYYY-MM-DD
