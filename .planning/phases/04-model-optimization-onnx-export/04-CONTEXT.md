# Phase 4: Model Optimization & ONNX Export - Context

**Gathered:** 2026-11-13
**Status:** Ready for planning

<domain>
## Phase Boundary

Export the three trained Phase 3 models (`models/stroke_classifier.txt`, `models/landing_mlp.pt`, `models/win_predictor.txt`) into open ONNX computational graphs, ensure total exported model bundle size is $\le 10$ MB for mobile offline delivery, and verify numerical parity against native Python baselines ($\pm 1e-4$ tolerance) for downstream `onnxruntime-web` Wasm execution (Phase 6) and FastAPI model distribution (Phase 7).

</domain>

<decisions>
## Implementation Decisions

### Quantization & Parity Gate
- **D-01 (FP32 ONNX Priority When $\le 10$ MB):** Keep all three exported models in FP32 ONNX if the total ONNX bundle size is already $\le 10$ MB, preserving exact $\pm 1e-4$ numerical parity across all outputs. Only apply INT8 dynamic quantization (`onnxruntime.quantization.quantize_dynamic`) to `LandingMLP` if total bundle size exceeds 10 MB (or as an optional size-reduction pass if needed).
- **D-02 (Deterministic Parity Gate):** Verify Python vs ONNX Runtime numerical parity within $\pm 1e-4$ max absolute error on stroke probabilities, landing coordinates/zone logits, and win-probability scores.

### ONNX Web / Wasm Compatibility
- **D-03 (Flat Tensor Outputs for Browser Wasm):** Export LightGBM `TacticalStrokeClassifier` with `zipmap=False` so it outputs a flat `(N, 10)` `float32` probability tensor rather than a `Sequence<Map>` (required for `onnxruntime-web` Wasm compatibility).
- **D-04 (Policy Config Bundle Export):** Automatically serialize `CORE_CLASSES`, `ISO_MAP`, `_REGIONAL_BOOSTS`, `TACTICAL_COACHING_MATRIX` (`en`, `id`, `ms`, `th`), court dimensions (`5.18m x 13.4m`), and legal snapping bounds (`[0.10, 5.08] x [6.80, 13.30]`) from `src/models/policy.py` and `src/models/schema.py` into `models/onnx/policy_config.json` so Phase 6 TypeScript and Python share a single source of truth.

### Artifact Layout & Versioning
- **D-05 (Dedicated `models/onnx/` Bundle & Manifest):** Store `stroke_classifier.onnx`, `landing_mlp.onnx`, `win_predictor.onnx`, `policy_config.json`, and `manifest.json` inside `models/onnx/`. `manifest.json` records `model_version`, UTC timestamp, SHA-256 checksums, byte sizes, total bundle MB, ONNX opset versions, and input/output tensor names, dtypes, and shapes.

### Parity Test Harness Scope
- **D-06 (Full Held-Out Test & Edge-Case Verification):** Implement `tests/test_onnx_export.py` validating numerical parity across all 3,253 rows of `data/processed/test.parquet`, synthetic edge cases (serve `ball_round == 1` sentinel, clamped out-of-bounds court coordinates, and all 4 personas `INA`/`MAS`/`THA`/`Neutral`), end-to-end Top-3 policy agreement, $\le 10$ MB total bundle size gate, and single-query CPU latency benchmark.

### The Agent's Discretion
- **ONNX Opset Selection:** Choose the highest ONNX opset (e.g., opset 17 / `ai.onnx.ml` opset 3) verified to export and load cleanly in `onnxruntime` and `onnxruntime-web`.
- **Float64 vs Float32 Tree Boundary Handling:** Enforce the strictest deterministic tolerance (`±1e-4`) on `test.parquet`, handling any rare `float32` threshold tie-break cleanly if encountered.
- **Python Export Package Structure:** Organize export and parity verification code cleanly (e.g., `src/export/` or `src/models/export.py`) with CLI flags.

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Project Specifications & Requirements
- `.planning/PROJECT.md` — Project scope, Apple Silicon M1 hardware constraints, and <50ms offline client inference constraint.
- `.planning/REQUIREMENTS.md` — `EXPORT-01`, `EXPORT-02`, `EXPORT-03` requirement definitions and acceptance criteria.
- `.planning/ROADMAP.md` — Phase 4 success criteria, plan structure (`04-01`, `04-02`), and dependency on Phase 3 / downstream Phases 6 & 7.
- `.planning/STATE.md` — Current execution state and accumulated project decisions.
- `.planning/specs/SRS.md` — Model optimization, quantization, and client-side ONNX Runtime Web interface specifications.
- `.planning/specs/DIAGRAMS.md` — System Architecture & Component Interfaces (`ITacticalPredictor`, offline model asset loading).

### Phase 3 Trained Models & Contracts
- `.planning/phases/03-tactical-ml-model-development-evaluation/03-CONTEXT.md` — Tri-model architecture (D-01), feature scaling (D-07), and boundary clamping (D-25/D-26).
- `src/models/stroke.py` — `TacticalStrokeClassifier` (17 features, LightGBM multiclass, `CORE_CLASSES`, `ISO_MAP`).
- `src/models/landing.py` — Upgraded Residual `LandingMLP` (10 continuous + 4 `dim=8` categorical embeddings, dual heads `head_coords`, `head_zone`).
- `src/models/win_prob.py` — `RallyWinProbabilityEstimator` (25 features, LightGBM regressor).
- `src/models/policy.py` — `TacticalPolicyEngine`, `_REGIONAL_BOOSTS`, `TACTICAL_COACHING_MATRIX`, `snap_to_legal_court`.
- `src/models/schema.py` — `TacticalQuery`, `TacticalRecommendation`, and court/envelope constants.
- `models/eval_report.json` — Phase 3 benchmark report and SHA-256 digests of the source models.
- `data/processed/test.parquet` — Held-out test dataset (3,253 rows) used for full-dataset parity verification.

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- `models/stroke_classifier.txt` (4.1 MB), `models/landing_mlp.pt` (~290 KB Residual MLP), `models/win_predictor.txt` (1.2 MB): Source trained models ready for conversion.
- `src/models/stroke.py`, `src/models/landing.py`, `src/models/win_prob.py`: Contain exact `prepare_features()` and `LandingDataset` preprocessing logic to mirror in parity tests.
- `src/models/__init__.py`: Contains the macOS arm64 OpenMP (`libomp`) guard (`KMP_DUPLICATE_LIB_OK=TRUE`, `OMP_NUM_THREADS=1`, pre-importing `lightgbm` before `torch`).

### Established Patterns
- Modular Python packages under `src/` with CLI entrypoints (`python -m ...`).
- SHA-256 artifact manifests (`data/processed/manifest.json`, `models/eval_report.json`) for tamper-evident reproducibility.
- Automated `pytest` quality gates in `tests/`.

### Integration Points
- `models/onnx/`: Target directory for exported `.onnx` graphs, `policy_config.json`, and `manifest.json` (consumed by Phase 6 PWA and Phase 7 FastAPI).
- `tests/test_onnx_export.py`: Automated parity, bundle-size, and latency verification suite.

</code_context>

<specifics>
## Specific Ideas

- Keep `policy_config.json` in sync with `src/models/policy.py` so multilingual coaching cues (`en`, `id`, `ms`, `th`) and regional multipliers (`INA`, `MAS`, `THA`) are never duplicated by hand in Phase 6.

</specifics>

<deferred>
## Deferred Ideas

None — all discussion stayed within Phase 4 scope.

</deferred>

---

*Phase: 04-model-optimization-onnx-export*  
*Context gathered: 2026-11-13*
