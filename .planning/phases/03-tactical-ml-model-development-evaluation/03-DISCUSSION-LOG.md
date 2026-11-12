# Phase 3: Tactical ML Model Development & Evaluation - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md — this log preserves the alternatives considered.

**Date:** 2026-11-12  
**Phase:** 3-Tactical ML Model Development & Evaluation  
**Areas discussed:** Model Architecture Strategy, Tactical Recommendation & Policy Engine, Regional Playstyle Conditioning Mechanism, Evaluation Benchmarks & Spatial Error Thresholds, Policy Engine API Contract & Recommendation Data Schema, PyTorch Dataset Pipeline & Apple Silicon MPS Execution, Out-of-Distribution Coordinates & Defensive Boundary Clamping  

---

## Model Architecture Strategy

### Core Model Structure Across Three Targets
| Option | Description | Selected |
|--------|-------------|----------|
| Unified Multi-Task PyTorch Network | Shared tabular feature backbone with 3 specialized output heads. Single .onnx file (<5MB), minimal Wasm runtime overhead. | |
| Modular Tri-Model Pipeline | Separate specialized models (LightGBM for stroke classification, PyTorch MLP for continuous landing coordinates, LightGBM for win probability). More isolated hyperparameter tuning, distinct ONNX graphs. | ✓ |
| Two-Tier Hybrid | Unified PyTorch model for Tactical Action (Stroke + Landing), paired with independent calibrated LightGBM model for Win Probability. | |

**User's choice:** Modular Tri-Model Pipeline  
**Notes:** Decoupled modular pipeline allows each model family (gradient boosting trees for tabular stroke/win prob vs neural network for continuous spatial regression) to perform optimally with isolated hyperparameter tuning.

### Landing Location Model Representation
| Option | Description | Selected |
|--------|-------------|----------|
| Dual-Target Landing Head | PyTorch MLP jointly predicts continuous (x, y) coordinates (Smooth L1) AND discrete 9-zone grid logits (Cross-Entropy). | ✓ |
| Continuous-Only Regression | Model predicts continuous (x, y) coordinates directly; 9-grid zone is calculated algorithmically from court geometry boundaries. | |
| Discrete-Only Zone Classification | Model outputs probabilities over the 9 court zones; continuous landing point defaults to geometric centroid of winning zone. | |

**User's choice:** Dual-Target Landing Head  
**Notes:** Provides exact coordinate outputs for rendering trajectory arrows on the interactive SVG canvas while providing discrete zone classification for youth coaching callouts.

### Win Probability Model Training Formulation
| Option | Description | Selected |
|--------|-------------|----------|
| Discounted Temporal Value Regression | Train LightGBM regressor directly on precomputed discounted reward (target_win_prob in [0, 1], gamma=0.90). | ✓ |
| Binary Rally-Winner Classification with Sample Weights | Train LightGBM classifier on binary rally win/loss (is_rally_winner), weighting each row by gamma^(T-t). | |
| Direct Binary Classification (No Temporal Decay) | Standard binary logistic classification predicting final rally outcome without sample weighting. | |

**User's choice:** Discounted Temporal Value Regression  
**Notes:** Accurately reflects temporal distance to terminal rally errors; early-rally setup shots remain balanced near 50%, while decisive finishing shots carry high win expectation.

### Stroke Class Imbalance Handling
| Option | Description | Selected |
|--------|-------------|----------|
| Smoothed Inverse Frequency Weighting (sqrt-balanced) | Apply class weights inversely proportional to square root of class counts (w_c ~ 1 / sqrt(N_c)). Prevents net shot (30%) and lob (23%) domination while boosting tactical variety without overfitting noise. | ✓ |
| Strict Inverse Frequency (class_weight='balanced') | Standard Scikit-learn inverse weighting (w_c = N / (C * N_c)). Gives equal aggregate importance to all 10 stroke types. | |
| Natural Match Frequency (Uniform weights) | No class re-weighting. Optimizes pure top-1 overall accuracy, but risks rare tactical shots rarely surfacing. | |

**User's choice:** Smoothed Inverse Frequency Weighting (sqrt-balanced)  
**Notes:** Solves class imbalance without creating volatile gradients on low-frequency strokes like drives (4.9%) and long services (2.1%).

### PyTorch Landing MLP Topology & Activation Structure
| Option | Description | Selected |
|--------|-------------|----------|
| 3-Layer MLP with LayerNorm & GELU | [Input dim -> 128 -> 64 -> 32 -> Heads] with LayerNorm, GELU, and 0.1 Dropout (~25k params). | Evaluated |
| Residual MLP Block (ResNet-style) | 2 residual skip-connection blocks of 128 units with SiLU activations (~50k params). | Evaluated |
| Compact 2-Layer Perceptron | [Input dim -> 64 -> 32 -> Heads] with ReLU. | |

**User's choice:** Whichever is better between 1 and 2 as 25k more params is marginal.  
**Notes:** User provided free-text instruction: benchmark both options on validation coordinate loss; +25k params represents <200KB difference and is completely negligible for browser Wasm.

### Categorical Feature Encodings
| Option | Description | Selected |
|--------|-------------|----------|
| Uniform One-Hot Vector Matrix | Standardized dense float vector shared by both PyTorch and LightGBM. | |
| Native Encodings Split | Use LightGBM's native categorical integer splitting for trees, while using compact learnable embedding layers (dim=8) in PyTorch. | ✓ |
| You decide | Agent evaluates training accuracy vs JS preprocessing overhead. | |

**User's choice:** Native Encodings Split  
**Notes:** Leverages each model paradigm's optimal representation: integer binning in LightGBM and learned embedding manifolds in PyTorch.

### Continuous Feature Normalization
| Option | Description | Selected |
|--------|-------------|----------|
| Zero-Centered Coordinate Normalization ([-1, 1]) + Scaled Scores | Map court coordinates to [-1, 1] (court net / center line at 0.0) for zero-centered gradients; divide scores by 30 and ball round by 20. | ✓ |
| Direct Unit Range ([0, 1]) | Retain raw normalized [0, 1] coordinates from train.parquet; scale scores by 1/30. | |
| Full Z-Score Standardization | Normalize all continuous inputs using empirical means and standard deviations from metadata.json. | |

**User's choice:** Zero-Centered Coordinate Normalization ([-1, 1]) + Scaled Scores  
**Notes:** Provides intuitive zero-centered geometric coordinates where $(0, 0)$ is the court net center, ensuring optimal activation gradients.

### Hyperparameter Optimization Strategy
| Option | Description | Selected |
|--------|-------------|----------|
| Automated Optuna Tuning with Early Stopping | 30-trial Optuna study on validation loss. | |
| Structured Grid Search | Evaluate a fixed grid of 12-16 parameter combinations across depths and learning rates. | ✓ |
| Established Heuristic Defaults with Early Stopping | Train once using battle-tested tabular defaults with patience=10 early stopping. | |

**User's choice:** Structured Grid Search  
**Notes:** Guarantees deterministic, reproducible tuning across runs.

---

## Tactical Recommendation & Policy Engine

### Candidate Tactical Shot Selection & Scoring
| Option | Description | Selected |
|--------|-------------|----------|
| Elite Plausibility Filter + Win Expectation Ranking | Filter top-3 candidate strokes from stroke classifier, evaluate each candidate's landing point and expected win probability, presenting top shot + 2 viable alternatives. | ✓ |
| Pure Elite Imitation Policy | Directly recommend #1 most probable stroke from classifier, displaying win prob as informative badge. | |
| Unconstrained Expected Value Maximizer | Evaluate all 10 stroke types through win prob model and pick argmax win rate regardless of elite frequency. | |

**User's choice:** Elite Plausibility Filter + Win Expectation Ranking  
**Notes:** Balances tactical realism (what elite players would play) with point-winning optimization.

### Shot-Conditioned Landing Model
| Option | Description | Selected |
|--------|-------------|----------|
| Stroke-Conditioned Landing Model | Pass candidate stroke type as an input feature into PyTorch Landing MLP. Enables distinct trajectory arrows per shot. | ✓ |
| Unconditional Optimal Space Predictor | Landing model predicts single most vulnerable court coordinate based only on player positions. | |
| You decide | Agent verifies whether conditioned input improves spatial error. | |

**User's choice:** Stroke-Conditioned Landing Model  
**Notes:** Captures physical trajectory differences between strokes (smash landing deep vs drop landing short).

### Tactical Rationale & Youth Coaching Cues
| Option | Description | Selected |
|--------|-------------|----------|
| Deterministic Tactical Matrix with Geometric Context | Map (Stroke, Landing Zone, Opponent Displacement) tuple to curated high-impact youth coaching cues. | ✓ |
| Dynamic Statistical Breakdown | Display purely data-driven summaries. | |
| Simple Static Stroke Definition | Display standard pedagogical textbook advice for chosen stroke type. | |

**User's choice:** Deterministic Tactical Matrix with Geometric Context  
**Notes:** Sub-millisecond execution, zero runtime memory, easily localized into ID, MS, TH, and EN.

### Defensive Pressure & Recovery Situations
| Option | Description | Selected |
|--------|-------------|----------|
| Data-Driven Pressure Handling + Recovery Badging | Model naturally predicts defensive clears/lobs; policy engine detects high displacement/attack and tags with 'Defensive Recovery' badge and T-point recovery footwork cue. | ✓ |
| Hard Geometric Defensive Gate | Hardcode algorithmic constraint overriding candidates to defensive clears/lobs when player is >0.5m behind baseline. | |
| Unconstrained Uniform Handling | Treat all court states uniformly without distinction between offensive and defensive pressure. | |

**User's choice:** Data-Driven Pressure Handling + Recovery Badging  
**Notes:** Respects data-driven predictions while enhancing coaching pedagogy with recovery footwork instructions.

---

## Regional Playstyle Conditioning Mechanism

### Regional Playstyle Configuration
| Option | Description | Selected |
|--------|-------------|----------|
| Active Player Tactical Profile Selector (INA / MAS / THA / Neutral) | User selects desired regional persona; model receives player_iso as explicit categorical input. | ✓ |
| Dual-Persona Matchup Selector | User sets both active player and opponent style profiles. | |
| Continuous Tactical Trait Sliders | Map regional presets into continuous trait weights. | |

**User's choice:** Active Player Tactical Profile Selector (INA / MAS / THA / Neutral)  
**Notes:** Simple, effective mobile UI control mapping 1:1 with national coaching identities.

### Technical Conditioning Implementation
| Option | Description | Selected |
|--------|-------------|----------|
| Feature Conditioning + Calibrated Tactical Prior Shift | Feed player_iso as primary feature, apply calibrated prior boost in policy layer (net/deception for INA, smash/attack for MAS, placement for THA in close decisions). | ✓ |
| Strict Tree Feature Splits Only | Rely purely on tabular feature splits with zero policy shifts. | |
| Country-Specific Sub-Models | Train 3 separate models on INA, MAS, THA data subsets. | |

**User's choice:** Feature Conditioning + Calibrated Tactical Prior Shift  
**Notes:** Ensures coaches visibly experience each style's unique tactical DNA without sacrificing sample size or data-driven plausibility.

### Regional Advice Presentation
| Option | Description | Selected |
|--------|-------------|----------|
| Regional Pedagogical Badge & Philosophy Callout | Explicit tactical badge paired with customized coaching tip emphasizing national philosophy. | |
| Statistical Differential Badge | Concise quantitative indicator showing difference against baseline (e.g., '+14% Net Attack Probability under INA Profile'). | ✓ |
| Minimal ISO Badge | Display only a discreet country tag ('Profile: INA'). | |

**User's choice:** Statistical Differential Badge  
**Notes:** Data-centric, objective presentation that highlights tactical trade-offs.

### Default Tactical Profile & Benchmark Reference
| Option | Description | Selected |
|--------|-------------|----------|
| Southeast Asian Composite Baseline (Neutral) | Balanced composite profile reflecting world-class Southeast Asian badminton without country bias; serves as benchmark for statistical differential badge. | ✓ |
| Locale-Aware Auto-Default | Detect browser language to pick national profile automatically. | |
| Fixed Indonesia Default | Default to INA profile given historic depth in ShuttleSet corpus. | |

**User's choice:** Southeast Asian Composite Baseline (Neutral)  
**Notes:** Fair, neutral starting baseline for all users.

---

## Evaluation Benchmarks & Spatial Error Thresholds

### Stroke Classifier Acceptance Gate
| Option | Description | Selected |
|--------|-------------|----------|
| Standard Tactical Benchmarks | Top-3 Accuracy >= 65%, Top-1 Accuracy >= 40%, Macro F1 >= 0.35, and MRR >= 0.60 on held-out test matches. | ✓ |
| Strict Deterministic Benchmarks | Top-3 Accuracy >= 75%, Top-1 Accuracy >= 50%, Macro F1 >= 0.45. | |
| Top-3 Focused Gate | Enforce Top-3 Accuracy >= 65% as sole pass/fail gate. | |

**User's choice:** Standard Tactical Benchmarks  
**Notes:** Appropriately accommodates the multi-modal, non-deterministic nature of badminton rallies.

### Landing Location Spatial Error Thresholds
| Option | Description | Selected |
|--------|-------------|----------|
| Euclidean Distance Error <= 1.25m & 9-Grid Top-2 Accuracy >= 60% | Average spatial deviation under 1.25m ensures arrows hit targeted court quadrant, accommodating camera homography variance (~0.3-0.5m). | ✓ |
| Tight Precision Gate (<= 0.85m Error) | Require Euclidean distance error under 0.85m and Top-1 Grid Accuracy >= 50%. | |
| Normalized Coordinate Bounds (MAE <= 0.08) | Gate on normalized unit coordinates (|dx| <= 0.08, |dy| <= 0.08). | |

**User's choice:** Euclidean Distance Error <= 1.25m & 9-Grid Top-2 Accuracy >= 60%  
**Notes:** Robust and physically sound spatial acceptance criteria.

### Win Probability Validation Gate
| Option | Description | Selected |
|--------|-------------|----------|
| Multi-Faceted Calibration & Discrimination Gate | Pearson correlation r >= 0.40, MSE <= 0.08 across all rally strokes, and ROC-AUC >= 0.75 on terminal closing strokes (last 3 shots). | ✓ |
| Pure Regression Metric (MSE <= 0.06) | Track solely Mean Squared Error and R-squared on discounted target values. | |
| Binarized Win/Loss Accuracy (>= 65%) | Binarize win probability at threshold 0.5. | |

**User's choice:** Multi-Faceted Calibration & Discrimination Gate  
**Notes:** Evaluates both continuous trajectory calibration and terminal endgame discrimination.

### Repository Organization & Packaging
| Option | Description | Selected |
|--------|-------------|----------|
| Standard Modular Package Architecture | Python code in src/models/, artifacts in models/, eval_report.json, and pytest suite in tests/test_models.py. | ✓ |
| Single Script Pipeline | Consolidate training and evaluation into a single script src/train.py. | |
| You decide | Agent organizes modular layout adhering to project conventions. | |

**User's choice:** Standard Modular Package Architecture  
**Notes:** Consistent with Phase 2 data package architecture.

---

## Policy Engine API Contract & Recommendation Data Schema

### Schema Framework
| Option | Description | Selected |
|--------|-------------|----------|
| Pydantic v2 Models with TypeScript Schema Export | Define TacticalQuery and TacticalRecommendation as Pydantic v2 models in src/models/schema.py with strict validation and TypeScript export. | ✓ |
| Python Dataclasses with AsDict Conversion | Standard Python @dataclass structures with custom .to_dict(). | |
| TypedDict Mappings | Flexible typed dictionary structures. | |

**User's choice:** Pydantic v2 Models with TypeScript Schema Export  
**Notes:** Guarantees strict type safety and direct interoperability with Phase 5 React PWA and Phase 7 FastAPI services.

### Candidate Hydration Level
| Option | Description | Selected |
|--------|-------------|----------|
| Comprehensive Candidate Profile (All Top-3 Fully Hydrated) | Every candidate (Rank 1, 2, 3) contains stroke name, probability, win prob, landing coordinates (meters & norm), 9-zone grid, and tactical cue. | ✓ |
| Asymmetric Profile | Rank 1 full; Ranks 2 and 3 summary only. | |
| You decide | Agent determines payload efficiency. | |

**User's choice:** Comprehensive Candidate Profile (All Top-3 Fully Hydrated)  
**Notes:** Allows interactive hover inspection of all three tactical options on the 2D court board.

---

## PyTorch Dataset Pipeline & Apple Silicon Execution

### Compute Hardware Acceleration
| Option | Description | Selected |
|--------|-------------|----------|
| Auto-Device Selector (MPS with CPU fallback) | torch.device('mps' if torch.backends.mps.is_available() else 'cpu') with batch size 256 and pin_memory=False (~15s training). | ✓ |
| CPU Dedicated Training | Force device='cpu' with multi-threaded PyTorch. | |
| You decide | Agent profiles CPU vs MPS speed during build. | |

**User's choice:** Auto-Device Selector (MPS with CPU fallback)  
**Notes:** Leverages Apple Silicon M1 Metal Performance Shaders with safe fallback.

### Initial Serve Representation (K=0)
| Option | Description | Selected |
|--------|-------------|----------|
| Dedicated Sentinel Code (10 = None/Serve) + Server Hand Position | incoming_core_type_code = 10, incoming coordinates = server hand position, is_serve = 1.0. | ✓ |
| Zero Vector Padding | Set all incoming inputs to 0.0 with is_serve = 1.0. | |
| Court Center Imputation | Impute incoming coordinates to court center (0.5, 0.5). | |

**User's choice:** Dedicated Sentinel Code (10 = None/Serve) + Server Hand Position  
**Notes:** Unambiguous set-piece representation with zero NaNs.

---

## Out-of-Distribution Coordinates & Defensive Boundary Clamping

### Input Coordinate Clamping & Net Enforcement
| Option | Description | Selected |
|--------|-------------|----------|
| Physical 1.0m Run-off Clamping + Net Boundary Enforcement | Clamp inputs to [-1.0m, 6.18m] x [-1.0m, 14.4m]; if active player y >= 6.7m, clamp active player y <= 6.6m and opponent y >= 6.8m. | ✓ |
| Strict Court-Line Clamping | Force all markers strictly within [0, 5.18m] x [0, 13.4m]. | |
| Validation Exception / Rejection | Reject any input where player markers fall outside court lines. | |

**User's choice:** Physical 1.0m Run-off Clamping + Net Boundary Enforcement  
**Notes:** Accommodates deep out-of-court defensive retrievals while preserving rotational invariance.

### Landing Point Clamping & Margin Warning
| Option | Description | Selected |
|--------|-------------|----------|
| In-Court Safe Target Snapping + Margin Warning | Snap recommended landing targets inside legal court lines ([0.1m, 5.08m] x [6.8m, 13.3m]); flag 'Aggressive Margin Warning' if raw prediction was close to lines. | ✓ |
| Raw Coordinate Passthrough with Out-of-Bounds Flag | Render raw coordinates as-is; tag as Zone 10 ('Out-of-Bounds Error Risk') if out. | |
| Zone Centroid Snapping | Snap landing coordinate to center of predicted 9-court zone. | |

**User's choice:** In-Court Safe Target Snapping + Margin Warning  
**Notes:** Prevents the AI coach from recommending an illegal out shot while providing valuable tactical awareness on boundary margins.

---

## The Agent's Discretion

- Empirical benchmark between 3-layer MLP and Residual MLP Block to select whichever achieves lower validation spatial coordinate error.
- Early stopping patience settings for PyTorch and LightGBM training loops.
- Exact PyArrow reading configurations and batching helpers.

## Deferred Ideas

- Recurrent / Transformer multi-step sequence modeling (Markovian K=1 lag chosen for sub-50ms Wasm inference).
- In-browser real-time video computer vision (staged for v2 cloud backend).
- Doubles tactical modeling (dataset currently singles-only).
