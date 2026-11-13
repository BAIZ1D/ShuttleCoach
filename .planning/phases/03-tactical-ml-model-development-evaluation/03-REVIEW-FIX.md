---
phase: 03-tactical-ml-model-development-evaluation
review_path: .planning/phases/03-tactical-ml-model-development-evaluation/03-REVIEW.md
fix_scope: critical_warning
status: fixed
iteration: 1
fixes_applied: 2
findings_fixed:
  - WR-01
  - WR-02
commits:
  - d81d164
  - c0d1f63
---

# Phase 03 Code Review Fixes

Applied all `critical` and `warning` fixes from `03-REVIEW.md` (`WR-01` and `WR-02`).

## Fixes Applied

### WR-01: Reject `NaN` / `Inf` coordinates at the `TacticalQuery` schema boundary
- **File:** `src/models/schema.py`
- **Change:** Added `model_config = ConfigDict(allow_inf_nan=False)` to `TacticalQuery` so Pydantic v2 rejects non-finite float values (`NaN`, `Inf`, `-Inf`) with `ValidationError` before `clamp_and_enforce_near_court_invariance` runs.
- **Commit:** `d81d164`

### WR-02: Normalize `incoming_core_type_code < 0` to sentinel `10` consistently
- **Files:** `src/models/schema.py`, `src/models/landing.py`, `src/models/policy.py`
- **Change:**
  - `TacticalQuery.clamp_and_enforce_near_court_invariance`: normalized `incoming_core_type_code < 0` to `10` when `ball_round > 1` (previously only `ball_round == 1` set `10`).
  - `LandingDataset.__init__`: mapped values `< 0` to `10` via `.where(inc_type_series >= 0, 10)` before `.clip(0, 10)` so `-1` is not silently clipped to `0` (`"smash"`).
  - `TacticalPolicyEngine._build_state_dict` and `TacticalPolicyEngine.recommend`: mapped `incoming_core_type_code < 0` to `10` before `.clip(0, 10)` so all three models (`TacticalStrokeClassifier`, `LandingMLP`, `RallyWinProbabilityEstimator`) receive `10` consistently even if `model_construct` is used.
- **Commit:** `d81d164`

## Regression Tests & Verification

- **Added tests in `tests/test_models.py`** (commit `c0d1f63`):
  - `test_tactical_query_rejects_non_finite_coordinates`: parametrized check verifying `NaN`, `Inf`, and `-Inf` raise `ValidationError` on all coordinate fields.
  - `test_incoming_core_type_sentinel_consistency`: verifies `incoming_core_type_code = -1` normalizes to `10` in `TacticalQuery`, maps to `10` in `LandingDataset`, and produces identical `TacticalPolicyEngine.recommend` output to `incoming_core_type_code = 10` (including via `model_construct`).
- **Verification command:** `/opt/homebrew/bin/uv run pytest tests/ -v`
- **Result:** **49 passed in 10.60s** (0 failures, 0 skipped).
