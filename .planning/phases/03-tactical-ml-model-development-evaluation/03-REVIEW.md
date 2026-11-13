---
phase: 03-tactical-ml-model-development-evaluation
depth: standard
status: issues_found
files_reviewed: 9
findings:
  critical: 0
  warning: 2
  info: 4
  total: 6
---

# Phase 03 Code Review: Tactical ML Model Development & Evaluation

**Scope:** Standard-depth review of `src/models/` (`__init__.py`, `schema.py`, `stroke.py`, `landing.py`, `win_prob.py`, `policy.py`, `evaluate.py`), `tests/test_models.py`, and `models/eval_report.json`, plus verification of trained model artifacts (`models/stroke_classifier.txt`, `models/landing_mlp.pt`, `models/win_predictor.txt`).

**Verification Summary:**
- `uv run pytest tests/test_models.py -v`: **15 passed in 9.86s**.
- Model artifacts verified on disk and SHA-256 checksums confirmed identical to `models/eval_report.json`:
  - `models/stroke_classifier.txt` (3.9M, sha256 `d59ddcf3b388226b2a648a61baa91960d795f3f4a1242d10509ba71ecff64369`)
  - `models/landing_mlp.pt` (73K, sha256 `ee672d6d2588ee228c52340c40510834c1f26dfb8a4103fc4cb2e86a2678aa49`)
  - `models/win_predictor.txt` (1.1M, sha256 `6f0505889bd3abfe2db820a669005a4daa8897100b1a1cff568f7428498bc4c9`)
- Security & M1 constraints: `torch.load` safely uses `weights_only=True` (`src/models/landing.py:199`); macOS arm64 `libomp` guard and `pin_memory=False` unified memory settings are properly configured; `LandingMLP` (73K) uses ONNX-compatible layers (`Embedding`, `Linear`, `LayerNorm`, `GELU`, `Dropout`).

---

## Warnings

### WR-01: `NaN` coordinates bypass `np.clip` in `TacticalQuery`
- **File:** `src/models/schema.py:42-77`
- **Impact:** Pydantic v2 allows `NaN` and `Inf` on `float` fields by default (`allow_inf_nan=True`). While `Inf` values are clamped by `np.clip`, `np.clip(float("nan"), min_val, max_val)` returns `nan`. Consequently, a `NaN` coordinate in `TacticalQuery` passes validation without raising `ValidationError`, propagates into `LandingMLP` (producing `NaN` predictions that trigger the `(2.59, 10.05)` fallback in `snap_to_legal_court`), and silently degrades `RallyWinProbabilityEstimator` geometric distance features (`dist_opp`, `dist_t_player`, `dist_t_opponent`, `opp_disp_to_landing`).
- **Remediation:** Reject non-finite inputs at the schema boundary by setting `model_config = ConfigDict(allow_inf_nan=False)` on `TacticalQuery` (or explicitly checking `math.isnan` / `math.isfinite` in `clamp_and_enforce_near_court_invariance` before `np.clip` if clamping `Inf` is still desired).

### WR-02: `incoming_core_type_code = -1` silently maps to `0` ("smash") in `LandingMLP` and `TacticalPolicyEngine`
- **File:** `src/models/schema.py:32`, `src/models/landing.py:79`, `src/models/policy.py:217`
- **Impact:** `TacticalQuery.incoming_core_type_code` permits `ge=-1, le=10`. When `ball_round > 1` and `incoming_core_type_code == -1`, `LandingDataset.__init__` (`landing.py:79`) and `TacticalPolicyEngine.recommend` (`policy.py:217`) apply `.clip(0, 10)` / `np.clip(..., 0, 10)`, which silently turns `-1` into `0` (`"smash"`). Meanwhile, `TacticalStrokeClassifier` and `RallyWinProbabilityEstimator` receive `-1`. This creates a silent semantic distortion (treating an unknown stroke as a smash) and a feature inconsistency across models.
- **Remediation:** Either tighten `TacticalQuery.incoming_core_type_code` to `ge=0, le=10` (using `10` as the sole sentinel/unknown code), or map `< 0` to `10` consistently before passing to any model.

---

## Info

### IN-01: `TacticalStrokeClassifier.load` lacks feature/class schema validation
- **File:** `src/models/stroke.py:220-223`
- **Impact:** Unlike `RallyWinProbabilityEstimator.load` (`src/models/win_prob.py:160-165`), which validates `booster.num_feature() == len(self.FEATURE_COLS)`, `TacticalStrokeClassifier.load` loads `lgb.Booster` without checking `booster.num_feature() == len(self.FEATURE_COLS)` or `booster.num_model_per_iteration() == 10`. A mismatched or wrong `.txt` model file would fail later during `predict_proba` instead of failing fast on load.
- **Remediation:** Add `num_feature()` and `num_model_per_iteration()` checks in `TacticalStrokeClassifier.load` raising `ValueError` on mismatch.

### IN-02: Duplicated serve-sentinel and match-pressure feature engineering across three modules
- **File:** `src/models/stroke.py:89-103`, `src/models/landing.py:41-71`, `src/models/win_prob.py:72-104`
- **Impact:** The `ball_round == 1` serve sentinel override and `score_differential` / `is_game_point` / `clutch_score` logic are implemented independently in three places, with slight divergence (`stroke.py` omits `.fillna(...)` on `incoming_landing_*` whereas `landing.py` and `win_prob.py` include it). Future edits (e.g., Phase 4 ONNX/API parity) risk drift between models.
- **Remediation:** Extract a shared feature-sanitization helper when preparing Phase 4 inference/export pipelines.

### IN-03: `TacticalPolicyEngine.recommend` runs three sequential single-item forward passes
- **File:** `src/models/policy.py:234-253`
- **Impact:** `self.landing_model(...)` and `self.win_estimator.predict(df_cand)` are called three times inside the Top-3 candidate loop with batch size 1. While fast enough in Python, batching all 3 candidates into a single `(3, ...)` tensor forward pass and a single 3-row DataFrame would reduce per-call overhead—especially helpful as a pattern for Phase 4 ONNX Runtime Web inference.
- **Remediation:** Stack the 3 candidate stroke codes into a batch of size 3 for a single `landing_model` call and a single `win_estimator.predict` call.

### IN-04: Unbatched full-dataset tensor forward pass in `evaluate_test_split`
- **File:** `src/models/evaluate.py:88-90`
- **Impact:** `evaluate_test_split` passes the entire `ds.continuous` tensor to `landing_model` in one call rather than iterating with a `DataLoader` (as `evaluate_landing_model` does in `src/models/landing.py:223`). Safe for the current 3,253-row test split, but could cause memory spikes on 8GB M1 if run on a much larger dataset.
- **Remediation:** Reuse `evaluate_landing_model` or batch with `DataLoader(ds, batch_size=512, shuffle=False)`.
