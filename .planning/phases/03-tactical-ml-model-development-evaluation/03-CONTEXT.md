# Phase 3: Tactical ML Model Development & Evaluation - Context

**Gathered:** 2026-11-12  
**Status:** Ready for planning  

<domain>
## Phase Boundary

Train lightweight, client-side tactical machine learning models on Apple Silicon M1 (LightGBM/PyTorch MPS) conditioned on Southeast Asian playing styles (INA, MAS, THA) using the preprocessed corpus from Phase 2. The phase delivers:
1. Tactical Stroke Classification model predicting probability distributions across 10 core BWF stroke classes with class-weighted loss.
2. Dual-Target Landing Location model predicting continuous $(x, y)$ court landing coordinates and discrete 9-zone court sector.
3. Rally Win-Probability model evaluating candidate shot point conversion based on temporal discounted rewards ($\gamma = 0.90$).
4. Regional Playstyle Conditioning mechanism tailoring tactical recommendations to Indonesian, Malaysian, and Thai tactical archetypes with statistical differential feedback.
5. Tactical Recommendation Policy Engine filtering plausible elite strokes, ranking by expected conversion, and synthesizing plain-language youth coaching cues.
6. Comprehensive Model Evaluation Suite and automated test suite verifying Top-3 accuracy ($\ge 65\%$), spatial error ($\le 1.25\text{m}$), and terminal ROC-AUC ($\ge 0.75$) on held-out test matches.

</domain>

<decisions>
## Implementation Decisions

### Model Architecture Strategy
- **D-01 (Modular Tri-Model Pipeline):** Build three specialized, decoupled models rather than a single monolith: (1) LightGBM for tactical stroke classification, (2) compact PyTorch MLP for continuous landing coordinates and 9-grid logits, and (3) LightGBM for rally win-probability regression. Enables isolated hyperparameter tuning, fast training convergence, and modular ONNX export.
- **D-02 (Dual-Target Landing Head):** The PyTorch Landing MLP jointly outputs continuous $(x, y)$ coordinates trained via Smooth L1 (Huber) loss AND discrete 9-zone grid logits trained via Cross-Entropy. Ensures exact coordinate placement for visual canvas trajectory arrows while producing robust discrete zone labels for youth coaching cards.
- **D-03 (Discounted Temporal Value Regression):** Train the Win Probability LightGBM model as a regressor directly on precomputed discounted rewards (`target_win_prob` $\in [0, 1]$, $\gamma = 0.90$). Decisive rally-ending finishing shots carry high conviction while neutral early-rally setup exchanges remain balanced near 50%.
- **D-04 (Smoothed Inverse Frequency Weighting):** Apply class weights inversely proportional to the square root of class counts ($w_c \propto 1 / \sqrt{N_c}$) during stroke classifier training. Prevents high-frequency net shots (30%) and lobs (23%) from dominating predictions while actively boosting tactical variety (drives, drops, flick services) without overfitting rare noise.
- **D-05 (PyTorch Landing MLP Topology & Regularization):** Benchmark between a 3-Layer MLP ([Input dim $\to$ 128 $\to$ 64 $\to$ 32 $\to$ Heads] with LayerNorm and GELU) and a Residual MLP Block (2 skip-connection blocks of 128 units with SiLU), selecting whichever achieves lower validation spatial coordinate error (marginal parameter difference $\sim 25\text{k}$ params, $<200\text{KB}$).
- **D-06 (Feature Encoding Strategy):** Use LightGBM's native integer categorical splitting for tree models, while using compact learnable embedding layers ($\text{dim}=8$) for categorical inputs (`incoming_core_type_code`, `incoming_landing_zone`, `player_iso`) in the PyTorch MLP.
- **D-07 (Coordinate & Score Scaling):** Zero-center court coordinates to $[-1, 1]$ (court net / center line at $0.0$) for stable PyTorch gradient flow; divide match scores by 30 and rally round by 20.
- **D-08 (Structured Hyperparameter Grid Search):** Execute a deterministic structured grid search across 12-16 depth and learning rate combinations evaluated on the held-out validation set for reproducible model tuning on Apple Silicon M1.

### Tactical Recommendation & Policy Engine
- **D-09 (Elite Plausibility Filter + Win Expectation Ranking):** Filter top-3 candidate strokes from the stroke classifier (guaranteeing tactically sound, elite-standard options), pass each candidate into the stroke-conditioned landing MLP and win probability estimator, then rank and present the primary recommendation alongside 2 viable tactical alternatives.
- **D-10 (Stroke-Conditioned Landing Trajectories):** Pass the candidate stroke type as an input feature into the PyTorch Landing MLP. Generates distinct, biomechanically authentic trajectory arrows for each candidate shot (e.g. steep mid-court for smash vs tight front-court for drop).
- **D-11 (Deterministic Tactical Matrix with Geometric Context):** Map the predicted (Stroke, Landing Zone, Opponent Displacement Vector) tuple to curated, high-impact youth coaching cues. Delivers instantaneous ($<1\text{ms}$), zero-memory advice fully localizable into ID, MS, TH, and EN.
- **D-12 (Data-Driven Pressure Handling + Recovery Badging):** Let the model naturally predict defensive clears/lobs under pressure (reflecting elite recovery data); the policy engine detects high displacement or incoming attacks and tags recommendations with a 'Defensive Recovery' badge and $T$-point recovery footwork cues.

### Regional Playstyle Conditioning Mechanism
- **D-13 (Active Player Tactical Profile Selector):** Expose selectable coaching personas in the UI (`INA`, `MAS`, `THA`, `Neutral`), passing `player_iso` as an explicit categorical input to the models.
- **D-14 (Feature Conditioning + Calibrated Tactical Prior Shift):** Train models with `player_iso` as a primary feature, and allow a subtle calibrated tactical prior adjustment in the policy layer (favoring net/deception for INA, smash/attack for MAS, and placement for THA in close tactical decisions) so coaches observe distinct national tactical DNA.
- **D-15 (Statistical Differential Badge):** Branded coaching card displays a concise quantitative delta badge (e.g., `+14% Net Attack Probability under INA Profile`) compared to the baseline.
- **D-16 (Southeast Asian Composite Baseline):** Default to a balanced composite profile reflecting world-class Southeast Asian badminton without country-specific bias, serving as the benchmark reference for statistical differential badges.

### Evaluation Benchmarks & Spatial Error Thresholds
- **D-17 (Stroke Classifier Acceptance Gate):** Top-3 Accuracy $\ge 65\%$, Top-1 Accuracy $\ge 40\%$, Macro F1 $\ge 0.35$, and MRR $\ge 0.60$ on held-out test matches.
- **D-18 (Landing Spatial Error Gate):** Mean Euclidean Distance Error $\le 1.25\text{m}$ across test samples and 9-Grid Top-2 Accuracy $\ge 60\%$.
- **D-19 (Win Probability Validation Gate):** Pearson correlation $r \ge 0.40$, MSE $\le 0.08$ across all rally strokes, and ROC-AUC $\ge 0.75$ on terminal closing strokes (last 3 shots).
- **D-20 (Modular Package & Test Organization):** Training and inference code under `src/models/` (`stroke.py`, `landing.py`, `win_prob.py`, `policy.py`, `evaluate.py`); model weights in `models/`; evaluation metrics in `models/eval_report.json`; and automated pytest test suite in `tests/test_models.py`.

### Policy Engine API Contract & Recommendation Data Schema
- **D-21 (Pydantic v2 Contract with TypeScript Export):** Define `TacticalQuery` and `TacticalRecommendation` as Pydantic v2 models in `src/models/schema.py` with strict validation, JSON serialization, and automatic TypeScript interface export for the PWA frontend.
- **D-22 (Comprehensive Candidate Hydration):** All Top-3 candidates (Rank 1 primary + Ranks 2 & 3 alternatives) are fully hydrated with stroke name, classifier probability, predicted win probability, landing coordinates in both meters and $[0, 1]$ normalized space, 9-zone grid, and tactical cue.

### PyTorch Dataset Pipeline & Apple Silicon Execution
- **D-23 (Auto-Device Selector with MPS/CPU Fallback):** Use `torch.device("mps" if torch.backends.mps.is_available() else "cpu")` with batch size 256 and `pin_memory=False` for optimal unified memory execution on Apple Silicon M1 (training duration $\sim 15\text{s}$).
- **D-24 (Dedicated Sentinel Code for Initial Serves):** In `ball_round = 1`, assign `incoming_core_type_code = 10` ('None / Serve Start'), set incoming landing coordinates to the server's hand position, and assert `is_serve = 1.0` to eliminate NaNs.

### Out-of-Distribution Coordinates & Defensive Boundary Clamping
- **D-25 (Physical 1.0m Run-off Clamping & Net Enforcement):** Clamp interactive court inputs to the training homography envelope ($[-1.0\text{m}, 6.18\text{m}] \times [-1.0\text{m}, 14.4\text{m}]$). If active player is placed across the net ($y \ge 6.7\text{m}$), enforce near-court invariance by clamping active player $y \le 6.6\text{m}$ and opponent $y \ge 6.8\text{m}$.
- **D-26 (In-Court Safe Target Snapping & Margin Warning):** Ensure recommended landing targets snap inside legal court lines ($[0.1\text{m}, 5.08\text{m}] \times [6.8\text{m}, 13.3\text{m}]$) so recommendations never advise hitting out, while annotating an 'Aggressive Margin Warning' if raw model coordinates were close to the lines.

### The Agent's Discretion
- Benchmark selection between 3-layer MLP and Residual MLP Block based on empirical validation coordinate loss.
- Specific early stopping patience (e.g. 10 epochs for PyTorch, 50 rounds for LightGBM).
- Internal PyArrow reading options and PyTorch random seeds for reproducible data loading.

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Project Specifications & Requirements
- `.planning/PROJECT.md` — Project scope, Apple Silicon M1 hardware constraints, and UN SDG 4/10 alignment.
- `.planning/REQUIREMENTS.md` — MODEL-01 to MODEL-05 requirement definitions and acceptance criteria.
- `.planning/ROADMAP.md` — Phase 3 success criteria, plan structure, and dependency ordering.
- `.planning/STATE.md` — Current execution state, completed phase history, and project velocity.
- `.planning/specs/SRS.md` — Section 3.2.2 Tactical Recommendation Engine (inference interfaces, latency constraints, and mathematical formulations).
- `.planning/specs/DIAGRAMS.md` — Section 2 System Architecture & Component Interfaces (`ITacticalPredictor`), Section 3.1 On-Court Tactile Query Sequence Diagram.

### Preprocessed Data Assets & Schema
- `data/processed/metadata.json` — Court geometry dimensions, class mappings (10 core classes, 18 detailed classes), and player roster profiles.
- `data/processed/manifest.json` — Split row counts (19,295 train / 4,642 val / 3,253 test), class distributions, and SHA-256 checksums.
- `data/processed/train.parquet` — Training dataset feature tensors (85 columns, including spatial coordinates, match pressure, and temporal rewards).
- `data/processed/val.parquet` — Validation split for model checkpointing and hyperparameter grid search.
- `data/processed/test.parquet` — Held-out match split for final benchmark verification.

### Phase 2 Implementation Context
- `.planning/phases/02-regional-data-extraction-preprocessing-pipeline/02-CONTEXT.md` — Coordinate frame normalization, handedness mirroring, and temporal reward equations.
- `src/data/roster.py` — Curated master player roster dictionary with ISO codes and dominant hand.
- `src/data/features.py` — Feature engineering routines and coordinate normalization logic.

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- `data/processed/*.parquet`: Complete, cleaned, and normalized feature datasets ready for direct consumption.
- `src/data/roster.py`: Complete mapping of player names to ISO codes (`INA`, `MAS`, `THA`, `OTHER`) and dominant hand.
- `src/data/features.py`: Normalization formulas ($x/5.18, y/13.4$) and discrete 9-zone court mapping logic.

### Established Patterns
- Rotational invariance: Near-court active player ($y \in [0, 6.7\text{m}]$), far-court opponent ($y \in [6.7\text{m}, 13.4\text{m}]$).
- Dual spatial representation: Real physical metric meters alongside normalized unit floats $[0, 1]$.
- Strict match-level grouping: Train/val/test splits grouped by tournament match (`match_id`) with zero data leakage.

### Integration Points
- `src/models/`: Target package directory for model implementations (`stroke.py`, `landing.py`, `win_prob.py`, `policy.py`, `evaluate.py`, `schema.py`).
- `models/`: Target serialization directory for model weights (`stroke_classifier.txt`, `landing_mlp.pt`, `win_predictor.txt`, `eval_report.json`).
- `tests/test_models.py`: Automated pytest test suite verifying model loadability, tensor shapes, and performance benchmarks.

</code_context>

<specifics>
## Specific Ideas

- Tactical Profile Differentiation: Coaches will see tangible differences across styles — Indonesian profile favors tight net play and deception, Malaysian profile prioritizes aggressive smashes and steep angles, and Thai profile emphasizes disciplined deep-court placement.
- Statistical Differential: UI badges show clear analytical deltas (e.g., `+14% Net Attack Probability under INA Profile`) compared to the neutral SEA composite baseline.
- Youth Coaching Cues: Plain-language, actionable coaching guidance (e.g. "Opponent stranded in rear court — execute tight drop to exploit front space") designed specifically for grassroots student-athletes and school coaches.

</specifics>

<deferred>
## Deferred Ideas

- Multi-step sequence recurrent architectures (RNN / Transformer): Deferred to future research phases; single-exchange Markovian $K=1$ lag selected to guarantee sub-50ms client Wasm execution.
- Real-time smartphone video computer vision (TrackNet + YOLOv8): Staged for v2 cloud backend; interactive 2D board prioritized for v1.
- Doubles match modeling: Excluded from v1 due to singles-only annotation in ShuttleSet.

</deferred>

---

*Phase: 3-Tactical ML Model Development & Evaluation*  
*Context gathered: 2026-11-12*
