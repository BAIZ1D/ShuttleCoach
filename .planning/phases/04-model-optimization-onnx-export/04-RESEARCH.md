# Phase 4: Model Optimization & ONNX Export - Research

**Researched:** 2026-11-13
**Phase:** `04-model-optimization-onnx-export`
**Requirements:** `EXPORT-01`, `EXPORT-02`, `EXPORT-03`
**Status:** Ready for planning

## 1. Environment & ONNX Toolchain Inventory

### Current `.venv` State
- **Python:** `3.12.4` (Apple Silicon M1 `arm64`, macOS)
- **Installed Core ML Stack:** `torch==2.15.0`, `lightgbm==4.7.0`, `scikit-learn==1.9.1`, `numpy==2.5.4`, `pandas==3.1.1`, `pydantic==2.14.3`, `pytest==9.2.0`
- **ONNX Packages Installed:** **None** currently installed in `.venv`.

### Available Package Versions via `uv`
Dry-run resolution (`uv pip install --dry-run onnx onnxruntime onnxmltools skl2onnx onnxscript`) resolves cleanly with no conflicts:

| Package | Resolved Version | Purpose |
|---|---|---|
| `onnx` | `1.23.2` | ONNX protobuf schema, `onnx.checker.check_model`, graph inspection |
| `onnxruntime` | `1.31.1` | CPU ONNX inference parity verification & `quantize_dynamic` |
| `onnxmltools` | `1.16.0` | LightGBM `Booster` / `LGBMClassifier` / `LGBMRegressor` $\to$ ONNX conversion |
| `skl2onnx` | `1.20.0` | `FloatTensorType` definitions & LightGBM/sklearn converter backend |
| `onnxscript` | `0.7.2` | Required by PyTorch 2.15+ `torch.onnx.export(..., dynamo=True)` |
| `onnx-ir` | `1.1.0` | Transitive dependency of `onnxscript` |
| `protobuf` | `7.36.2` | Transitive dependency of `onnx` |
| `flatbuffers` | `25.12.19` | Transitive dependency of `onnxruntime` |
| `ml-dtypes` | `0.6.0` | Transitive dependency of `onnx` / `onnxscript` |

**Action for Plan 04-01:** Add `onnx`, `onnxruntime`, `onnxmltools`, `skl2onnx`, and `onnxscript` to `pyproject.toml` and install them into `.venv` via `uv pip install`.

---

## 2. Source Models & Exact Tensor Contracts

### 2.1 `TacticalStrokeClassifier` (`models/stroke_classifier.txt`)
- **Artifact:** `models/stroke_classifier.txt` (**3.9 MB**), SHA-256 `d59ddcf3b388226b2a648a61baa91960d795f3f4a1242d10509ba71ecff64369`
- **Type:** `lightgbm.Booster` (`objective="multiclass"`, `num_class=10`, `num_trees=1200`, `num_model_per_iteration=10`, `num_feature=17`)
- **Input Tensor:**
  - Name: `features` (or `float_input`), shape `[None, 17]`, dtype `float32` (`FloatTensorType([None, 17])`)
  - Exact 17 columns (`TacticalStrokeClassifier.FEATURE_COLS`):
    `player_x_m`, `player_y_m`, `opponent_x_m`, `opponent_y_m`, `incoming_core_type_code`, `incoming_landing_x_m`, `incoming_landing_y_m`, `incoming_landing_zone`, `is_serve`, `acting_score`, `opponent_score`, `score_differential`, `is_game_point`, `clutch_score`, `ball_round`, `player_iso_code`, `opponent_iso_code`
- **Output Tensors (with `zipmap=False`, per D-03):**
  - `label`: shape `[None]`, dtype `int64` (argmax class `0..9`)
  - `probabilities`: shape `[None, 10]`, dtype `float32` (flat probability simplex across `CORE_CLASSES` `0..9`, no `Sequence<Map>`)

### 2.2 `LandingMLP` (`models/landing_mlp.pt`)
- **Artifact:** `models/landing_mlp.pt` (**301 KB**), SHA-256 `7664fc8aa17f8bf83ceecfc80d8633efe69dc418401994dcdcd4d10352ebb8db`
- **Type:** PyTorch `LandingMLP(emb_dim=8, hidden_dim=128)` — **74,668 parameters** (`298,672` bytes in FP32)
- **Architecture:**
  - 4 embeddings (`dim=8`): `emb_inc_type(11, 8)`, `emb_inc_zone(11, 8)`, `emb_player_iso(4, 8)`, `emb_cand_stroke(10, 8)`
  - `backbone`: `Linear(42, 128) -> LayerNorm(128) -> SiLU -> ResidualBlock(128, dropout=0.10) -> ResidualBlock(128, dropout=0.10)`
  - Dual heads: `head_coords: Linear(128, 2)` and `head_zone: Linear(128, 10)`
- **Input Tensors (5 inputs, batch `N`):**
  1. `continuous`: shape `[None, 10]`, dtype `float32` (`player_x_norm`, `player_y_norm`, `opponent_x_norm`, `opponent_y_norm`, `incoming_landing_x_norm`, `incoming_landing_y_norm`, `acting_score/30`, `opponent_score/30`, `score_differential/30`, `min(ball_round, 20)/20`)
  2. `inc_type`: shape `[None]`, dtype `int64` (`0..10`, `10` = serve/unknown sentinel)
  3. `inc_zone`: shape `[None]`, dtype `int64` (`0..10`, `0` = serve sentinel)
  4. `player_iso`: shape `[None]`, dtype `int64` (`0..3`: `INA=0, MAS=1, THA=2, OTHER=3`)
  5. `cand_stroke`: shape `[None]`, dtype `int64` (`0..9`)
- **Output Tensors (2 outputs):**
  1. `coords`: shape `[None, 2]`, dtype `float32` (zero-centered `[-1, 1]`; denormalize via `((coord + 1) / 2) * [5.18, 13.40]`, then `snap_to_legal_court`)
  2. `zone_logits`: shape `[None, 10]`, dtype `float32`

### 2.3 `RallyWinProbabilityEstimator` (`models/win_predictor.txt`)
- **Artifact:** `models/win_predictor.txt` (**1.1 MB**), SHA-256 `6f0505889bd3abfe2db820a669005a4daa8897100b1a1cff568f7428498bc4c9`
- **Type:** `lightgbm.Booster` (`objective="regression"`, `num_trees=200`, `num_model_per_iteration=1`, `num_feature=25`)
- **Input Tensor:**
  - Name: `features`, shape `[None, 25]`, dtype `float32` (`FloatTensorType([None, 25])`)
  - Exact 25 columns (`RallyWinProbabilityEstimator.FEATURE_COLS`): 15 base/pressure features + 5 geometric displacement features (`dx_opp`, `dy_opp`, `dist_opp`, `dist_t_player`, `dist_t_opponent`) + 5 candidate shot features (`candidate_stroke`, `candidate_landing_x_m`, `candidate_landing_y_m`, `candidate_landing_zone`, `opp_disp_to_landing`)
- **Output Tensor:**
  - `win_prob`: shape `[None, 1]`, dtype `float32` (raw LightGBM regression score; downstream policy clips to `[0.0, 1.0]`)

---

## 3. Converter Technical Findings & Pitfalls

### 3.1 LightGBM `Booster` + `onnxmltools.convert_lightgbm` + `zipmap=False`
1. **Booster vs Sklearn Wrapper:** `src/models/stroke.py` and `src/models/win_prob.py` save and load raw `lgb.Booster` instances (`.txt` files). `onnxmltools.convert_lightgbm` supports `lgb.Booster` directly, **but** `zipmap=False` handling must be verified at export time:
   - Pass `target_opset={"": 17, "ai.onnx.ml": 3}` and `zipmap=False` (or `options={"zipmap": False}` if `onnxmltools` expects options dict for `Booster`).
   - Verify the exported `stroke_classifier.onnx` output schema programmatically (`sess.get_outputs()`): output `1` (`probabilities`) MUST be `tensor(float)` of shape `[None, 10]` — never `seq(map(int64, float))`.
   - If `onnxmltools` treats a raw `lgb.Booster` multiclass model differently from `LGBMClassifier`, wrapping or setting `zipmap=False` explicitly (or reconstructing `LGBMClassifier` metadata if needed) guarantees `TreeEnsembleClassifier` with flat `(N, 10)` `float32` output.
2. **Opset Compatibility (`onnxruntime-web`):**
   - `ai.onnx.ml` opset `3` (`TreeEnsembleClassifier`, `TreeEnsembleRegressor`) combined with default ONNX opset `17` is universally supported by `onnxruntime==1.31.1` and `onnxruntime-web` Wasm SIMD builds. Avoid `ai.onnx.ml` opset `5` (`TreeEnsemble`) which is newer and has partial browser Wasm coverage.
3. **Float64 vs Float32 Tree Split Thresholds:**
   - Python `lgb.Booster.predict(X)` evaluates splits in `float64`, whereas ONNX `TreeEnsemble*` evaluates splits in `float32`.
   - On `test.parquet` (3,253 rows), if any sample feature lands within `~1e-7` of a tree split threshold, a single tree branch could flip. Check `max(abs(py - ort))` across all 3,253 rows; if a rare `float32` threshold tie-break occurs, inspect whether casting `X` to `np.float32` before `Booster.predict` aligns it or if `±1e-4` already holds natively.

### 3.2 PyTorch 2.15.0 `torch.onnx.export` for `LandingMLP`
- **Default Exporter Changed in PyTorch 2.15:** `torch.onnx.export` defaults to `dynamo=True` and `external_data=True`.
- **Critical Flags:**
  1. Call `model.eval()` and move model + dummy inputs to `torch.device("cpu")` before exporting so `nn.Dropout(0.10)` in `ResidualBlock` is disabled and MPS tensors are avoided.
  2. **MUST pass `external_data=False`** when using `dynamo=True` so weights are embedded inside `models/onnx/landing_mlp.onnx` instead of a sidecar `.onnx.data` file (required for single-file `onnxruntime-web` Wasm loading & Workbox caching).
  3. With `dynamo=True`, specify dynamic batch dimension via `dynamic_shapes` (`torch.export.Dim("batch")`) for all 5 inputs (`continuous`, `inc_type`, `inc_zone`, `player_iso`, `cand_stroke`), or use `dynamo=False` with `dynamic_axes` if `torch.export` encounters any constraint issue. Both produce clean `opset_version=17` graphs for `Linear` + `LayerNorm` + `SiLU` + `Embedding`.
  4. Pass explicit `input_names=["continuous", "inc_type", "inc_zone", "player_iso", "cand_stroke"]` and `output_names=["coords", "zone_logits"]` so Phase 6 TypeScript bindings have stable tensor names.

---

## 4. Bundle Size Budget ($\le 10$ MB) & Quantization Strategy (D-01 / EXPORT-02)

| Artifact | Native Size | Expected FP32 ONNX Size | Notes |
|---|---|---|---|
| `stroke_classifier` | 3.9 MB (`.txt`) | ~2.5 – 4.2 MB | `TreeEnsembleClassifier` protobuf |
| `win_predictor` | 1.1 MB (`.txt`) | ~0.8 – 1.2 MB | `TreeEnsembleRegressor` protobuf |
| `landing_mlp` | 301 KB (`.pt`) | ~0.30 MB | 74,668 FP32 params |
| **Total Bundle** | **5.3 MB** | **~3.6 – 5.7 MB** | **Well below 10.0 MB budget** |

- **Decision D-01 Alignment:** Because the total FP32 ONNX bundle is expected to be **~4–6 MB** ($\le 10$ MB), keep all three models in **FP32 ONNX** to preserve exact `±1e-4` numerical parity.
- **Conditional Quantization:** Only invoke `onnxruntime.quantization.quantize_dynamic(model_input, model_output, weight_type=QuantType.QUInt8)` on `landing_mlp.onnx` if the total bundle exceeds 10 MB (and record `"quantized": false/true` in `models/onnx/manifest.json`). Note that `quantize_dynamic` only quantizes `MatMul`/`Gemm` weights in `LandingMLP` and does not apply to LightGBM `TreeEnsemble*` operators.

---

## 5. Policy Config & Manifest Artifacts (D-04, D-05)

### `models/onnx/policy_config.json`
Exported automatically from `src/models/policy.py`, `src/models/stroke.py`, `src/models/win_prob.py`, `src/models/schema.py`, and `src/data/homography.py`:
- `core_classes`: `TacticalStrokeClassifier.CORE_CLASSES` (`0..9`)
- `iso_map`: `TacticalStrokeClassifier.ISO_MAP` (`INA`, `MAS`, `THA`, `OTHER`)
- `regional_boosts`: `_REGIONAL_BOOSTS` (`INA`, `MAS`, `THA` multipliers)
- `tactical_coaching_matrix`: `TACTICAL_COACHING_MATRIX` (`en`, `id`, `ms`, `th` for all 10 strokes)
- `court`: `{"width_m": 5.18, "length_m": 13.40, "net_y_m": 6.70}`
- `bounds`: `MIN_ENVELOPE_X=-1.0`, `MAX_ENVELOPE_X=6.18`, `MIN_ENVELOPE_Y=-1.0`, `MAX_ENVELOPE_Y=14.4`, `MIN_LEGAL_X=0.10`, `MAX_LEGAL_X=5.08`, `MIN_LEGAL_Y=6.80`, `MAX_LEGAL_Y=13.30`, `MARGIN_THRESHOLD=0.20`
- `t_points`: `PLAYER_T_X_M=2.59`, `PLAYER_T_Y_M=3.35`, `OPPONENT_T_X_M=2.59`, `OPPONENT_T_Y_M=10.05`

### `models/onnx/manifest.json`
Records:
- `model_version` (e.g. `"1.0.0"`), `created_at_utc`, `quantized` (`bool`), `opset_versions` (`{"onnx": 17, "ai.onnx.ml": 3}`)
- `total_onnx_bytes`, `total_onnx_mb`, `size_budget_mb: 10.0`
- `models`: per-model `filename`, `size_bytes`, `sha256`, `inputs` (`name`, `dtype`, `shape`), `outputs` (`name`, `dtype`, `shape`)
- `policy_config`: `filename`, `size_bytes`, `sha256`

---

## 6. Recommended Module Layout

- `src/export/__init__.py`
- `src/export/onnx_export.py` — CLI (`python -m src.export.onnx_export`) exporting all 3 ONNX graphs, `policy_config.json`, and `manifest.json` to `models/onnx/`, running `onnx.checker.check_model`, and enforcing the $\le 10$ MB size gate.
- `tests/test_onnx_export.py` — Automated parity, schema, policy agreement, size, and latency verification suite.

---

## Validation Architecture

### Automated Verification Commands
- **Primary Phase 4 Gate:**
  ```bash
  .venv/bin/pytest tests/test_onnx_export.py -v
  ```
- **Full Project Regression Gate:**
  ```bash
  .venv/bin/pytest -v
  ```
- **CLI Export Smoke Check:**
  ```bash
  .venv/bin/python -m src.export.onnx_export --output-dir models/onnx
  ```

### Nyquist Parity & Gate Assertions (`tests/test_onnx_export.py`)
1. **Graph Validity & Tensor Schema (`EXPORT-01`, `D-03`):**
   - `onnx.checker.check_model` passes for `stroke_classifier.onnx`, `landing_mlp.onnx`, and `win_predictor.onnx`.
   - `stroke_classifier.onnx` output `probabilities` has ONNX type `tensor(float)` and shape `[None, 10]` (confirming `zipmap=False`).
   - `manifest.json` and `policy_config.json` exist, match actual file SHA-256 digests and byte sizes, and include all 4 locales (`en`, `id`, `ms`, `th`) for all 10 strokes.
2. **Full Held-Out Test Parity (`EXPORT-03`, `D-02`, `D-06`):**
   - Run all **3,253 rows** of `data/processed/test.parquet` through both native Python models and `onnxruntime.InferenceSession(..., providers=["CPUExecutionProvider"])`:
     - `TacticalStrokeClassifier`: `np.max(np.abs(py_probs - ort_probs)) <= 1e-4`
     - `LandingMLP`: `np.max(np.abs(py_coords - ort_coords)) <= 1e-4` and `np.max(np.abs(py_logits - ort_logits)) <= 1e-4`
     - `RallyWinProbabilityEstimator`: `np.max(np.abs(py_win - ort_win)) <= 1e-4`
3. **Synthetic Edge Cases & End-to-End Policy Agreement (`D-06`):**
   - Verify parity and Top-3 stroke + snapped landing coordinate agreement across:
     - Serve sentinel (`ball_round == 1`)
     - Clamped out-of-bounds court coordinates
     - All 4 personas (`INA`, `MAS`, `THA`, `Neutral`)
4. **Bundle Size Gate (`EXPORT-02`, `D-01`):**
   - Total size of `models/onnx/*.onnx` (and total `models/onnx/` bundle) is strictly $\le 10 \times 1024 \times 1024$ bytes (`10.0 MB`).
5. **CPU Latency Benchmark:**
   - Single-query end-to-end ONNX inference (stroke + 3 landing candidates + 3 win-prob evaluations) median/p95 latency $< 50$ ms on CPU `InferenceSession`.

---
*Phase: 04-model-optimization-onnx-export*
*Research completed: 2026-11-13*
