# Phase 2: Regional Data Extraction & Preprocessing Pipeline - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md — this log preserves the alternatives considered.

**Date:** 2026-11-12  
**Phase:** 2-regional-data-extraction-preprocessing-pipeline  
**Areas discussed:** Filtering Scope & Perspective, Court Coordinate Frame & Invariance, Stroke Taxonomy & Modifier Encoding, Dataset Split & Serialized Schema, Left-Handed vs Right-Handed Player Symmetry, Missing / NaN Coordinate Recovery & Interpolation, Rally Length Filtering & Temporal Discount Boundaries, Pipeline CLI Interface & Reproducibility Verification  

---

## Filtering Scope & Perspective

### Match Inclusion Criterion
| Option | Description | Selected |
|--------|-------------|:--------:|
| At least one SEA player | Include all matches where either Player A or Player B represents INA, MAS, or THA (~60+ matches, maximizes tactical counterplay) | ✓ |
| Strictly SEA vs SEA only | Restrict to matches where both players represent SEA nations (~15-20 matches) | |
| Tiered inclusion | Train primarily on all SEA matches with metadata weights for SEA-only matches | |

**User's choice:** At least one SEA player (INA, MAS, THA).

### Tactical Stroke Perspective
| Option | Description | Selected |
|--------|-------------|:--------:|
| Both players with regional style conditioning | Train on all elite strokes, tagging each sample with player nationality (INA, MAS, THA, OTHER) for MODEL-04 conditioning | ✓ |
| SEA player strokes only | Extract and train tactical recommendations strictly from strokes played by INA/MAS/THA players | |
| Dual dataset extraction | Export both a full elite dataset and a filtered SEA-only subset | |

**User's choice:** Both players with regional style conditioning.

### Player Identity Standardization
| Option | Description | Selected |
|--------|-------------|:--------:|
| Master Player Roster registry | Curated lookup dictionary linking all name variations to canonical name, ISO-3 code, hand, and gender | ✓ |
| Minimal SEA-only dictionary | Map only known SEA champions and lump all international opponents under 'INTERNATIONAL_ELITE' | |
| Dataset-driven auto-detection | Infer nationality automatically from match title / tournament metadata | |

**User's choice:** Master Player Roster registry (`src/data/roster.py`).

### Flaw & Service Set-Piece Handling
| Option | Description | Selected |
|--------|-------------|:--------:|
| Strict rally-level integrity with serve flags | Drop entire rally if any stroke has flaw or unknown type; retain serves with 'is_serve' and 'ball_round' | ✓ |
| Open rallies only | Filter out serve/return strokes (ball_round <= 2) and train strictly on open exchanges | |
| Shot-level imputation | Keep flawed rallies by interpolating missing coordinates or default types | |

**User's choice:** Strict rally-level integrity with serve flags.

---

## Court Coordinate Frame & Invariance

### Perspective Normalization
| Option | Description | Selected |
|--------|-------------|:--------:|
| Canonical Active-Player Perspective | Rotate/flip coordinates so acting player is always at the bottom half attacking upward; doubles data density and matches mobile PWA orientation | ✓ |
| Absolute Static Court Coordinates | Preserve absolute BWF court coordinates [0, 5.18m] x [0, 13.4m] with side parity flags | |
| Center-Relative Offset Coordinates | Express all coordinates relative to net center (0,0) | |

**User's choice:** Canonical Active-Player Perspective (Rotational Invariance).

### Coordinate Unit Representation
| Option | Description | Selected |
|--------|-------------|:--------:|
| Dual Metric Meters & Normalized [0, 1] | Store physical meters and unit floats in parquet schema for ML flexibility and PWA SVG scaling | ✓ |
| Normalized [0.0, 1.0] floats only | Standardize solely on unit coordinates | |
| Centimeter Integers | Store coordinates as integer centimeters [0, 518] x [0, 1340] | |

**User's choice:** Dual Metric Meters & Normalized [0, 1].

### Landing Zone Grid Discretization
| Option | Description | Selected |
|--------|-------------|:--------:|
| Standard 9-Zone Target Grid + Out | Maintain standard CoachAI 3x3 tactical grid (Zones 1-9) + Class 10 for out-of-bounds | ✓ |
| 6-Zone Primary Attack Sectors | Simplify to 6 key attacking zones | |
| Continuous-Only (No discrete grid) | Rely solely on continuous (x, y) coordinates | |

**User's choice:** Standard 9-Zone Target Grid + Out (Zones 1-9, 10 for Out).

### Boundary Outlier Handling
| Option | Description | Selected |
|--------|-------------|:--------:|
| 1.0-Meter Realistic Perimeter Buffer | Allow coordinates within a 1.0m run-off perimeter ([-1.0m, 6.18m] x [-1.0m, 14.4m]) to preserve authentic out-of-bounds and wide retrievals | ✓ |
| Strict Court Line Clamping | Hard-clamp all projected coordinates strictly to [0.0m, 5.18m] x [0.0m, 13.4m] | |
| Drop Extreme Outlier Rallies | Drop any rally where projected coordinates exceed court lines by >0.5m | |

**User's choice:** 1.0-Meter Realistic Perimeter Buffer.

---

## Stroke Taxonomy & Modifier Encoding

### Chinese Stroke Label Mapping
| Option | Description | Selected |
|--------|-------------|:--------:|
| Dual-Layer Taxonomy | 10 robust BWF coaching classes as primary ML target + auxiliary 'detailed_type' retaining 18-variant detail | ✓ |
| Strict 10 Core BWF Classes Only | Completely collapse into 10 standard categories | |
| Full 18-Class Granular Taxonomy | Retain all 18 specific stroke variants as primary classification target | |

**User's choice:** Dual-Layer Taxonomy (10 Core Tactical Classes + Granular Sub-type).

### Biomechanical Execution Modifiers
| Option | Description | Selected |
|--------|-------------|:--------:|
| Explicit Binary & Categorical State Features | Encode 'is_backhand' (0/1), 'is_aroundhead' (0/1), and 'hit_height' (1=overhead, 2=underhand) as distinct state inputs | ✓ |
| Compound Target Labels | Concatenate modifiers into prediction targets | |
| Omit Modifiers in Baseline | Exclude backhand/aroundhead modifiers from v1 feature tensors | |

**User's choice:** Explicit Binary & Categorical State Features.

### Temporal Discount Value & Rally Outcome
| Option | Description | Selected |
|--------|-------------|:--------:|
| Precomputed Temporal Discount Value | Precalculate 'is_rally_winner' (1/0), 'strokes_remaining' (T-t), and geometric reward (+/- gamma^(T-t), gamma=0.90) | ✓ |
| Raw Binary Outcome Only | Record only 'is_rally_winner' and 'terminal_reason' in preprocessing | |
| Terminal Stroke Only | Only flag final stroke of rally | |

**User's choice:** Precomputed Temporal Discount Value & Relative Win.

### Score & Pressure Context
| Option | Description | Selected |
|--------|-------------|:--------:|
| Relative Score Differential & Clutch Indicator | Engineer 'acting_score', 'opponent_score', 'score_differential', 'is_game_point', and 'set_number' | ✓ |
| Raw Absolute Scores | Include raw integer set scores without perspective re-centering | |
| Spatial-Only (Omit Score Features) | Train purely on spatial geometry | |

**User's choice:** Relative Score Differential & Clutch Indicator.

---

## Dataset Split & Serialized Schema

### Partitioning Strategy
| Option | Description | Selected |
|--------|-------------|:--------:|
| Grouped Match-Level Stratified Split | Group by entire matches (70% Train / 15% Val / 15% Test) stratified by SEA nationality to prevent tactical leakage | ✓ |
| Rally-Level Stratified Split | Randomly partition individual rallies across splits | |
| Chronological Tournament Split | Split by tournament years (2018-2020 train, 2021 val, 2022 test) | |

**User's choice:** Grouped Match-Level Stratified Split (70% Train / 15% Val / 15% Test).

### On-Disk Serialization Format
| Option | Description | Selected |
|--------|-------------|:--------:|
| Standard Parquet + Metadata JSON | Export 'train.parquet', 'val.parquet', 'test.parquet' under 'data/processed/' with 'metadata.json' | ✓ |
| Dual Parquet + Compressed CSV | Export both '.parquet' and '.csv.gz' formats | |
| Monolithic SQLite / DuckDB Database | Store all tables inside a single local relational database | |

**User's choice:** Standard Parquet + Metadata JSON under `data/processed/`.

### Sequence History Window
| Option | Description | Selected |
|--------|-------------|:--------:|
| Single-Exchange Markovian State (K=1 lag) | Incoming stroke + arrival coordinates + acting player position + opponent position (matches 1:1 with PWA court board) | ✓ |
| Multi-Step Sliding History (K=3) | Include preceding 3 strokes with zero-padding | |
| Hierarchical Hybrid Schema | Store flat K=1 columns alongside nested sequence array | |

**User's choice:** Single-Exchange Markovian State (K=1 lag).

### Pipeline Test Automation
| Option | Description | Selected |
|--------|-------------|:--------:|
| Automated Pytest Pipeline Test Suite | Comprehensive pytest suite verifying bounds, invertibility, zero-nulls, mapping coverage, and zero leakage | ✓ |
| Lightweight Script Assertions | Inline Python assertions within extraction script | |
| Statistical Log Inspection | Rely on stdout logging of DataFrame info() and describe() | |

**User's choice:** Automated Pytest Pipeline Test Suite (`tests/test_data_pipeline.py`).

---

## Specialized Edge Cases

### Left-Handed vs Right-Handed Player Symmetry
| Option | Description | Selected |
|--------|-------------|:--------:|
| Dominant-Hand Geometric Mirroring | Horizontally mirror X coordinates (x' = 5.18 - x) and swap grid columns for left-handed players, with 'is_mirrored' flag | ✓ |
| Categorical Handedness Features Only | Supply 'player_hand' as input feature without geometric mirroring | |
| No Handedness Normalization | Treat court strictly as spatial geometry | |

**User's choice:** Dominant-Hand Geometric Mirroring.

### Missing / NaN Coordinate Recovery
| Option | Description | Selected |
|--------|-------------|:--------:|
| Zero Tolerance (Drop Rally on Missing Coordinates) | Drop any rally containing NaN continuous coordinates, ensuring 100% human-annotated ground truth | ✓ |
| Bounded Linear Interpolation | Interpolate player tracking positions if missing for a single stroke | |
| Grid Centroid Imputation | Impute center point of discrete grid area | |

**User's choice:** Zero Tolerance (Drop Rally on Missing Coordinates).

### Rally Length & Horizon Boundaries
| Option | Description | Selected |
|--------|-------------|:--------:|
| Natural Rallies (>= 2 strokes) with 20-Stroke Horizon Cap | Retain completed rallies >= 2 strokes; cap discount horizon at 20 strokes to avoid vanishing gradients | ✓ |
| Open Exchanges Only (>= 3 strokes) | Drop 1-stroke service faults and 2-stroke immediate return errors | |
| CoachAI Competition Filter (>= 5 strokes) | Discard all rallies shorter than 5 strokes | |

**User's choice:** Natural Rallies (>= 2 strokes) with 20-Stroke Discount Horizon Cap.

### Code Architecture & CLI Interface
| Option | Description | Selected |
|--------|-------------|:--------:|
| Modular 'src/data/' Package with CLI & Manifest | Clean separation into modular units (roster, homography, cleaner, features, splitter, pipeline) with CLI flags and manifest.json | ✓ |
| Single Monolithic Script | Keep all transformation logic in scripts/preprocess.py | |
| Jupyter Notebook Execution | Structure pipeline primarily as an interactive Jupyter Notebook | |

**User's choice:** Modular `src/data/` Package with CLI & Manifest Checksums.

---

## The Agent's Discretion
- Internal helper function modularity and PyArrow compression settings (Snappy).
- Deterministic random seed default (seed 42) for reproducible data splits.

## Deferred Ideas
- TrackNet/YOLO real-time video computer vision: deferred to v2 cloud processing.
- Doubles match analytics: deferred to future release.
- Recurrent sequence modeling (RNN/Transformer): Markovian $K=1$ lag chosen for v1 mobile Wasm performance.
