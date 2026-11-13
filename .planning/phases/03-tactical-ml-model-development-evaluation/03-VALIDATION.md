---
phase: 3
slug: tactical-ml-model-development-evaluation
status: draft
nyquist_compliant: true
wave_0_complete: false
created: 2026-11-12
---

# Phase 3 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | pytest 8.x (managed via uv) |
| **Config file** | `pyproject.toml` |
| **Quick run command** | `uv run pytest tests/test_models.py -q` |
| **Full suite command** | `uv run pytest tests/test_models.py tests/test_data_pipeline.py -v` |
| **Estimated runtime** | ~5 seconds |

---

## Sampling Rate

- **After every task commit:** Run `uv run pytest tests/test_models.py -q`
- **After every plan wave:** Run `uv run pytest tests/test_models.py tests/test_data_pipeline.py -v`
- **Before `/gsd-verify-work`:** Full suite must be green + `models/eval_report.json` must be generated
- **Max feedback latency:** 10 seconds

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Threat Ref | Secure Behavior | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|------------|-----------------|-----------|-------------------|-------------|--------|
| 03-01-01 | 01 | 1 | MODEL-01 | T-03-01 | Test infrastructure and stubs setup with zero environment collision | unit / w0 | `uv run pytest tests/test_models.py --collect-only` | ❌ W0 | ⬜ pending |
| 03-01-02 | 01 | 1 | MODEL-01 | T-03-01 | Input coordinate sanitization & clamping to 1.0m homography envelope | unit | `uv run pytest tests/test_models.py -k test_pydantic_contracts_validation` | ❌ W0 | ⬜ pending |
| 03-01-03 | 01 | 1 | MODEL-01 | T-03-02 | Probability simplex normalization (sums to 1.0) and Top-3 integer bounds | train / unit | `uv run pytest tests/test_models.py -k test_stroke_classifier` | ❌ W0 | ⬜ pending |
| 03-02-01 | 02 | 2 | MODEL-02 | T-03-03 | MPS device fallback to CPU on unaccelerated ops with zero crash | integration | `uv run pytest tests/test_models.py -k test_landing_mlp` | ❌ W0 | ⬜ pending |
| 03-02-02 | 02 | 2 | MODEL-03 | T-03-04 | Strict bounding of win probabilities to [0.0, 1.0] interval | reg / unit | `uv run pytest tests/test_models.py -k test_win_prob` | ❌ W0 | ⬜ pending |
| 03-02-03 | 02 | 2 | MODEL-02, MODEL-03 | T-03-03, T-03-04 | Finite outputs assertion and checkpoint serialization integrity | integration | `uv run pytest tests/test_models.py -k "landing or win_prob"` | ❌ W0 | ⬜ pending |
| 03-03-01 | 03 | 3 | MODEL-04 | T-03-05 | In-court legal target snapping prevents recommending out-of-bounds shots | integration | `uv run pytest tests/test_models.py -k test_policy_engine` | ❌ W0 | ⬜ pending |
| 03-03-02 | 03 | 3 | MODEL-04 | T-03-02 | Clean public module exports without circular dependencies or missing keys | smoke | `uv run python -c "from src.models import TacticalPolicyEngine, TacticalQuery, TacticalRecommendation"` | ❌ W0 | ⬜ pending |
| 03-03-03 | 03 | 3 | MODEL-05 | T-03-06 | Deterministic benchmark gates and log-loss validation on test split | eval | `uv run python -m src.models.evaluate && uv run pytest tests/test_models.py -k test_model_evaluation` | ❌ W0 | ⬜ pending |
| 03-03-04 | 03 | 3 | MODEL-01 to MODEL-05 | T-03-01 to T-03-06 | Full regression test suite passing with zero failures across data and models | regression | `uv run pytest tests/test_models.py tests/test_data_pipeline.py -v` | ❌ W0 | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [ ] `tests/test_models.py` — Stubs and test cases for Pydantic contracts, model forward passes, device fallback, and policy engine
- [ ] `models/` directory creation — Directory for serialized models (`stroke_classifier.txt`, `landing_mlp.pt`, `win_predictor.txt`)

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Regional Coaching Tactical Feel | MODEL-04 | Subjective assessment of coaching advice clarity and distinct national flavor | Run interactive query on sample court states with INA vs MAS vs THA profile toggled and inspect differential badge |

---

## Validation Sign-Off

- [x] All tasks have `<automated>` verify or Wave 0 dependencies
- [x] Sampling continuity: no 3 consecutive tasks without automated verify
