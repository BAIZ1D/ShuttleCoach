# Phase 3: Tactical ML Model Development & Evaluation - Pattern Map

**Generated:** 2026-11-12  
**Domain:** Tactical Badminton Machine Learning, Gradient Boosted Classifiers, Multi-Task Neural Networks, Reinforcement Value Estimation, Policy Engines, and Automated Verification on Apple Silicon M1  
**Target Phase:** Phase 3 (`03-tactical-ml-model-development-evaluation`)  

---

## 1. Executive Overview & Architectural Patterns

Phase 3 transitions the preprocessed, canonical singles tournament dataset from Phase 2 into a lightweight, client-ready tactical recommendation engine. The architectural philosophy prioritizes:
1. **Decoupled Tri-Model Specialization (D-01):** Three lightweight models (LightGBM Stroke Classifier, PyTorch Dual-Head Landing MLP, LightGBM Rally Win Probability Regressor) decoupled for isolated tuning, sub-15-second training on Apple Silicon M1, and independent ONNX exportability.
2. **Stroke-Conditioned Sequential Inference (D-10):** Eliminating spatial ambiguity by evaluating candidate strokes first, then conditioning landing trajectories and expected point conversions directly on candidate stroke codes.
3. **Hardware Acceleration & Numerical Discipline (D-23, D-24, D-25, D-26):** Native Apple Silicon Metal Performance Shaders (`mps`) with automatic CPU fallback, float32 precision enforcement, robust serve sentinel values (`ball_round == 1`), 1.0m physical envelope clamping, and safe in-court boundary snapping ($[0.10, 5.08] \times [6.80, 13.30]$).
4. **Deterministic Youth Pedagogical Guidance (D-11, D-14, D-15):** Curated multilingual tactical cues (Indonesian, Malay, Thai, English) mapped to geometric contexts, augmented with regional playstyle conditioning (INA, MAS, THA) and statistical differential badges.

---

## 2. File Catalog & Role Classification

| File Path | Role | Data Flow | Primary Analog |
|-----------|------|-----------|----------------|
| `src/models/schema.py` | Data Contract & Validation | Ingests raw state dicts/JSON $\to$ Validates & Clamps $\to$ Emits typed Pydantic instances & TypeScript defs | `src/data/roster.py` & `src/data/homography.py` |
| `src/models/stroke.py` | Multi-Class Stroke Classifier | Ingests tabular match state $\to$ Applies smoothed inverse weights $\to$ Predicts 10-class probability simplex & Top-3 candidates | `src/data/features.py` & `src/data/cleaner.py` |
| `src/models/landing.py` | Dual-Head Spatial Neural Network | Ingests normalized state + candidate stroke $\to$ Jointly outputs $(x, y)$ Huber coordinates + 9-grid zone logits | `src/data/homography.py` & `src/data/features.py` |
| `src/models/win_prob.py` | Temporal Value Regressor | Ingests state + candidate stroke + landing coordinate + opponent displacement $\to$ Predicts expected win probability $P(\text{win}) \in [0, 1]$ | `src/data/features.py` (temporal discounting equations) |
| `src/models/policy.py` | Tactical Policy & Recommendation Engine | Orchestrates Top-3 candidate filtering $\to$ landing generation $\to$ win ranking $\to$ regional prior shift $\to$ snapping $\to$ multilingual coaching cues | `src/data/roster.py` & `src/data/pipeline.py` |
| `src/models/evaluate.py` | Quantitative Verification Suite | Loads held-out `test.parquet` $\to$ Runs full batch validation $\to$ Checks acceptance gates $\to$ Writes `models/eval_report.json` | `src/data/pipeline.py` & `tests/test_data_pipeline.py` |
| `src/models/__init__.py` | Package API Gateway | Exports public classes, types, and model wrappers | `src/data/__init__.py` |
| `tests/test_models.py` | Automated Verification Suite | Executes automated pytest suite verifying schema clamping, tensor shapes, device fallback, bounds, and benchmark thresholds | `tests/test_data_pipeline.py` |

---

## 3. Data Flow Architecture & Pipeline Sequences

### On-Court Interactive Tactical Query Flow

```
User Drag / UI State
        │
        ▼
[src/models/schema.py: TacticalQuery]
        │ • Validates coordinates & match pressure
        │ • Clamps physical run-off envelope [-1.0, 6.18] x [-1.0, 14.4] (D-25)
        │ • Handles initial serve sentinel (ball_round == 1 -> code 10) (D-24)
        ▼
[src/models/stroke.py: TacticalStrokeClassifier]
        │ • Native LightGBM multi-class inference
        │ • Returns 10-stroke probability simplex
        ▼
[src/models/policy.py: Elite Plausibility Filter]
        │ • Extracts Top-3 highest probability candidate strokes (D-09)
        ▼
   For each candidate stroke (Rank 1, 2, 3):
        ├─► [src/models/landing.py: LandingMLP]
        │         • Forward pass on Apple Silicon MPS (or CPU fallback)
        │         • Predicts continuous (x, y) coordinates & 9-zone logits (D-02)
        │         • Snaps coordinates to safe legal boundaries [0.10, 5.08] x [6.80, 13.30] (D-26)
        │
        └─► [src/models/win_prob.py: RallyWinProbabilityEstimator]
                  • Ingests geometric displacement (opponent to landing target)
                  • Predicts temporal discounted win value P(win) in [0, 1] (D-03)
        ▼
[src/models/policy.py: Recommendation Engine]
        │ • Applies Regional Tactical Prior Shifts (INA: net/deception, MAS: smash/speed, THA: control) (D-14)
        │ • Ranks candidates by adjusted win expectation
        │ • Computes statistical differential badge vs Southeast Asian baseline (D-15, D-16)
        │ • Attaches defensive recovery badge & T-point footwork cues if under pressure (D-12)
        │ • Resolves localized coaching cues in ID, MS, TH, EN from deterministic matrix (D-11)
        ▼
[src/models/schema.py: TacticalRecommendation]
        │ • Primary Recommendation (Rank 1) + 2 Viable Alternatives (Ranks 2 & 3)
        │ • Metric meters & normalized canvas coords [0, 1]
        │ • Localized coaching card payload for Web UI
```

---

## 4. Component Deep Dives & Codebase Analogs

### 4.1 Data Contract & Validation (`src/models/schema.py`)

#### Role & Data Flow
Defines strict runtime data contracts for input queries (`TacticalQuery`), individual shot proposals (`CandidateRecommendation`), and the complete hydrated recommendation response (`TacticalRecommendation`). Emits auto-generated TypeScript declarations to keep the frontend PWA synchronized.

#### Closest Existing Codebase Analog
- [src/data/roster.py](file:///Users/baizid_alhamid/Downloads/GSE%20Project/src/data/roster.py#L16-L23): Strict frozen dataclass pattern with explicit typing, string literal enumerations, and validation errors.
- [src/data/homography.py](file:///Users/baizid_alhamid/Downloads/GSE%20Project/src/data/homography.py#L18-L20): Court geometry boundary constants (`COURT_WIDTH_M = 5.18`, `COURT_LENGTH_M = 13.40`, `NET_Y_M = 6.70`).

#### Concrete Analog Excerpt (`src/data/roster.py`)
```python
# From src/data/roster.py
@dataclass(frozen=True)
class PlayerProfile:
    """Canonical representation of an elite badminton athlete."""
    canonical_name: str
    country_code: str  # ISO-3 country code
    dominant_hand: Literal["R", "L"]
    gender: Literal["M", "F"]
```

#### Target Implementation Pattern (`src/models/schema.py`)
```python
"""Tactical recommendation data contracts and coordinate validation schemas."""

from typing import Literal, Optional
from pydantic import BaseModel, Field, field_validator, model_validator
import numpy as np

# Court envelope limits (D-25, D-26)
MIN_ENVELOPE_X, MAX_ENVELOPE_X = -1.0, 6.18
MIN_ENVELOPE_Y, MAX_ENVELOPE_Y = -1.0, 14.4
MIN_LEGAL_X, MAX_LEGAL_X = 0.10, 5.08
MIN_LEGAL_Y, MAX_LEGAL_Y = 6.80, 13.30
NET_Y = 6.70


class TacticalQuery(BaseModel):
    """Input query describing the interactive court state and match situation."""
    player_x_m: float = Field(..., description="Active player X coordinate in meters")
    player_y_m: float = Field(..., description="Active player Y coordinate in meters (near court <= 6.70)")
    opponent_x_m: float = Field(..., description="Opponent X coordinate in meters")
    opponent_y_m: float = Field(..., description="Opponent Y coordinate in meters (far court >= 6.70)")
    
    incoming_core_type_code: int = Field(default=10, ge=-1, le=10)
    incoming_landing_x_m: Optional[float] = Field(default=None)
    incoming_landing_y_m: Optional[float] = Field(default=None)
    incoming_landing_zone: int = Field(default=0, ge=0, le=10)
    
    acting_score: int = Field(default=0, ge=0, le=30)
    opponent_score: int = Field(default=0, ge=0, le=30)
    ball_round: int = Field(default=1, ge=1)
    persona: Literal["INA", "MAS", "THA", "Neutral"] = Field(default="Neutral")

    @model_validator(mode="after")
    def clamp_and_enforce_near_court_invariance(self) -> "TacticalQuery":
        # Physical run-off envelope clamping (D-25)
        self.player_x_m = float(np.clip(self.player_x_m, MIN_ENVELOPE_X, MAX_ENVELOPE_X))
        self.opponent_x_m = float(np.clip(self.opponent_x_m, MIN_ENVELOPE_X, MAX_ENVELOPE_X))
        
        # Enforce near-court active player, far-court opponent invariance
        self.player_y_m = float(np.clip(self.player_y_m, MIN_ENVELOPE_Y, NET_Y - 0.10))
        self.opponent_y_m = float(np.clip(self.opponent_y_m, NET_Y + 0.10, MAX_ENVELOPE_Y))
        
        # Initial serve sentinel handler (D-24)
        if self.ball_round == 1:
            self.incoming_core_type_code = 10
            self.incoming_landing_x_m = self.player_x_m
            self.incoming_landing_y_m = self.player_y_m
            self.incoming_landing_zone = 0
        elif self.incoming_landing_x_m is None or self.incoming_landing_y_m is None:
            self.incoming_landing_x_m = self.player_x_m
            self.incoming_landing_y_m = self.player_y_m
            
        return self


class CandidateRecommendation(BaseModel):
    """Hydrated single shot candidate recommendation."""
    rank: int = Field(..., ge=1, le=3)
    stroke_code: int = Field(..., ge=0, le=9)
    stroke_name: str
    classifier_prob: float = Field(..., ge=0.0, le=1.0)
    win_prob: float = Field(..., ge=0.0, le=1.0)
    
    landing_x_m: float
    landing_y_m: float
    landing_x_norm: float
    landing_y_norm: float
    landing_zone: int = Field(..., ge=1, le=10)
    
    has_margin_warning: bool
    is_defensive_recovery: bool
    tactical_cue: dict[str, str]  # {"en": ..., "id": ..., "ms": ..., "th": ...}


class TacticalRecommendation(BaseModel):
    """Complete recommendation contract with primary proposal and 2 alternatives."""
    primary: CandidateRecommendation
    alternatives: list[CandidateRecommendation]
    active_persona: str
    differential_badge: Optional[str] = None
```

---

### 4.2 Tactical Stroke Classifier (`src/models/stroke.py`)

#### Role & Data Flow
Trains a LightGBM multi-class model on the 10 BWF core tactical shot classes (`smash`, `drop`, `clear`, `drive`, `net shot`, `lob`, `push/rush`, `defensive shot`, `short service`, `long service`). Features match pressure, player/opponent positioning, and Markovian lag state. Implements smoothed square-root inverse class weighting ($w_c \propto 1/\sqrt{N_c}$) to balance tactical variety without noise overfitting.

#### Closest Existing Codebase Analog
- [src/data/features.py](file:///Users/baizid_alhamid/Downloads/GSE%20Project/src/data/features.py#L38-L53): Lag state extraction, sentinel serve assignment, and regional ISO mapping.
- [src/data/cleaner.py](file:///Users/baizid_alhamid/Downloads/GSE%20Project/src/data/cleaner.py#L22-L37): Core class mapping and enumeration.

#### Concrete Analog Excerpt (`src/data/features.py`)
```python
# From src/data/features.py
df["incoming_core_type"] = df["core_type"].shift(1).fillna("none")
df["incoming_core_type_code"] = (
    pd.to_numeric(df["core_type_code"].shift(1), errors="coerce").fillna(-1).astype(int)
)
df["is_serve"] = (df["ball_round"] == 1).astype(int)
df["score_differential"] = acting_score - opponent_score
df["is_game_point"] = ((acting_score >= 20) | (opponent_score >= 20)).astype(int)
df["clutch_score"] = (
    df["is_game_point"] * (1.0 / (1.0 + np.abs(df["score_differential"])))
).astype(float)
```

#### Target Implementation Pattern (`src/models/stroke.py`)
```python
"""LightGBM Tactical Stroke Classifier with Smoothed Class Weighting."""

import json
from pathlib import Path
from typing import Optional
import lightgbm as lgb
import numpy as np
import pandas as pd
from sklearn.metrics import accuracy_score, f1_score


class TacticalStrokeClassifier:
    """Classifies shot selection across 10 core BWF tactical stroke categories."""

    FEATURE_COLS = [
        "player_x_m", "player_y_m", "opponent_x_m", "opponent_y_m",
        "incoming_core_type_code", "incoming_landing_x_m", "incoming_landing_y_m",
        "incoming_landing_zone", "is_serve",
        "acting_score", "opponent_score", "score_differential",
        "is_game_point", "clutch_score", "ball_round",
        "player_iso_code", "opponent_iso_code"
    ]

    ISO_MAP = {"INA": 0, "MAS": 1, "THA": 2, "OTHER": 3}

    def __init__(self, n_estimators: int = 120, learning_rate: float = 0.08, num_leaves: int = 31):
        self.model = lgb.LGBMClassifier(
            objective="multiclass",
            num_class=10,
            n_estimators=n_estimators,
            learning_rate=learning_rate,
            num_leaves=num_leaves,
            random_state=42,
            n_jobs=4,  # Unified Firestorm cores on Apple Silicon M1
            verbose=-1
        )
        self.best_params_: dict = {}

    def prepare_features(self, df: pd.DataFrame) -> pd.DataFrame:
        data = df.copy()
        # Serve sentinel handler (D-24)
        serve_mask = data["ball_round"] == 1
        data.loc[serve_mask, "incoming_core_type_code"] = 10
        data.loc[serve_mask, "incoming_landing_x_m"] = data.loc[serve_mask, "player_x_m"]
        data.loc[serve_mask, "incoming_landing_y_m"] = data.loc[serve_mask, "player_y_m"]
        data.loc[serve_mask, "incoming_landing_zone"] = 0
        data["is_serve"] = serve_mask.astype(int)

        data["score_differential"] = data["acting_score"] - data["opponent_score"]
        data["is_game_point"] = ((data["acting_score"] >= 20) | (data["opponent_score"] >= 20)).astype(int)
        data["clutch_score"] = data["is_game_point"] * (1.0 / (1.0 + np.abs(data["score_differential"])))

        data["player_iso_code"] = data["player_iso"].map(self.ISO_MAP).fillna(3).astype(int)
        data["opponent_iso_code"] = data["opponent_iso"].map(self.ISO_MAP).fillna(3).astype(int)
        return data[self.FEATURE_COLS]

    def fit(self, train_df: pd.DataFrame, target_col: str = "target_core_type") -> "TacticalStrokeClassifier":
        X = self.prepare_features(train_df)
        y = train_df[target_col].astype(int)

        # Smoothed inverse class frequency weighting: w_c ~ 1 / sqrt(N_c) (D-04)
        counts = y.value_counts().sort_index()
        weights_dict = {c: 1.0 / np.sqrt(count) for c, count in counts.items()}
        # Normalize weights so mean equals 1.0
        mean_w = np.mean(list(weights_dict.values()))
        weights_dict = {c: w / mean_w for c, w in weights_dict.items()}
        sample_weights = y.map(weights_dict)

        self.model.fit(X, y, sample_weight=sample_weights)
        return self

    def predict_proba(self, df: pd.DataFrame) -> np.ndarray:
        X = self.prepare_features(df)
        return self.model.predict_proba(X)

    def predict_top3(self, df: pd.DataFrame) -> list[list[int]]:
        probs = self.predict_proba(df)
        return [np.argsort(prob)[-3:][::-1].tolist() for prob in probs]

    def save(self, model_path: Path | str) -> None:
        p = Path(model_path)
        p.parent.mkdir(parents=True, exist_ok=True)
        self.model.booster_.save_model(str(p))

    def load(self, model_path: Path | str) -> "TacticalStrokeClassifier":
        self.model = lgb.Booster(model_file=str(model_path))
        return self
```

---

### 4.3 Dual-Head Landing Location MLP (`src/models/landing.py`)

#### Role & Data Flow
Deep metric neural network predicting continuous court coordinates $(x, y)$ alongside discrete 9-grid zone logits. Conditioned on candidate stroke code (D-10) and active player persona. Accelerated on Apple Silicon Metal Performance Shaders (`mps`) with automatic CPU fallback.

#### Closest Existing Codebase Analog
- [src/data/homography.py](file:///Users/baizid_alhamid/Downloads/GSE%20Project/src/data/homography.py#L90-L135): Coordinate normalization, 9-zone partitioning logic, and metric Euclidean distance formulas.

#### Concrete Analog Excerpt (`src/data/homography.py`)
```python
# From src/data/homography.py
def discretize_landing_zone(
    x_m: float, y_m: float, is_left_handed: bool = False
) -> int:
    """Discretizes a metric court landing coordinate into a standard 9-zone tactical grid."""
    if x_m < 0.0 or x_m > COURT_WIDTH_M or y_m < NET_Y_M or y_m > COURT_LENGTH_M:
        return 10  # Out of bounds
    # Zone 1..9 calculation...
```

#### Target Implementation Pattern (`src/models/landing.py`)
```python
"""PyTorch Dual-Target Court Landing Location Neural Network with MPS Acceleration."""

from pathlib import Path
from typing import Tuple
import numpy as np
import pandas as pd
import torch
import torch.nn as nn
from torch.utils.data import DataLoader, Dataset

# Device selector with MPS unified memory optimization (D-23)
DEVICE = torch.device("mps" if torch.backends.mps.is_available() else "cpu")


class LandingDataset(Dataset):
    """PyTorch Dataset extracting continuous features, categoricals, and dual landing targets."""

    CONTINUOUS_COLS = [
        "player_x_norm", "player_y_norm", "opponent_x_norm", "opponent_y_norm",
        "incoming_landing_x_norm", "incoming_landing_y_norm",
        "acting_score", "opponent_score", "score_differential", "ball_round"
    ]

    ISO_MAP = {"INA": 0, "MAS": 1, "THA": 2, "OTHER": 3}

    def __init__(self, df: pd.DataFrame, is_train: bool = True):
        data = df.copy()
        serve_mask = data["ball_round"] == 1
        data.loc[serve_mask, "incoming_core_type_code"] = 10
        data.loc[serve_mask, "incoming_landing_x_norm"] = data.loc[serve_mask, "player_x_norm"]
        data.loc[serve_mask, "incoming_landing_y_norm"] = data.loc[serve_mask, "player_y_norm"]
        data.loc[serve_mask, "incoming_landing_zone"] = 0

        # Scale scores and round (D-07)
        data["acting_score"] = data["acting_score"] / 30.0
        data["opponent_score"] = data["opponent_score"] / 30.0
        data["score_differential"] = data["score_differential"] / 30.0
        data["ball_round"] = np.minimum(data["ball_round"], 20.0) / 20.0

        # Continuous inputs (zero-centered)
        self.continuous = torch.tensor(data[self.CONTINUOUS_COLS].values, dtype=torch.float32)

        # Categoricals (torch.long for MPS embedding compatibility)
        self.inc_type = torch.tensor(data["incoming_core_type_code"].clip(0, 10).values, dtype=torch.long)
        self.inc_zone = torch.tensor(data["incoming_landing_zone"].clip(0, 10).values, dtype=torch.long)
        self.player_iso = torch.tensor(data["player_iso"].map(self.ISO_MAP).fillna(3).values, dtype=torch.long)
        
        # Candidate stroke conditioning (D-10)
        cand_col = "target_core_type" if "target_core_type" in data.columns else "candidate_stroke"
        self.cand_stroke = torch.tensor(data[cand_col].clip(0, 9).values, dtype=torch.long)

        # Targets (if training/eval)
        if "target_landing_x_norm" in data.columns:
            # Shift [0, 1] to zero-centered [-1, 1] (D-07)
            cx = data["target_landing_x_norm"].values * 2.0 - 1.0
            cy = data["target_landing_y_norm"].values * 2.0 - 1.0
            self.target_coords = torch.tensor(np.stack([cx, cy], axis=1), dtype=torch.float32)
            # 9-zone targets (0..9 index)
            self.target_zone = torch.tensor(data["target_landing_zone"].clip(1, 10).values - 1, dtype=torch.long)
        else:
            self.target_coords = None
            self.target_zone = None

    def __len__(self) -> int:
        return len(self.continuous)

    def __getitem__(self, idx: int):
        item = {
            "continuous": self.continuous[idx],
            "inc_type": self.inc_type[idx],
            "inc_zone": self.inc_zone[idx],
            "player_iso": self.player_iso[idx],
            "cand_stroke": self.cand_stroke[idx],
        }
        if self.target_coords is not None:
            item["target_coords"] = self.target_coords[idx]
            item["target_zone"] = self.target_zone[idx]
        return item


class LandingMLP(nn.Module):
    """Dual-head neural network predicting continuous coordinates and discrete grid logits."""

    def __init__(self, emb_dim: int = 8):
        super().__init__()
        self.emb_inc_type = nn.Embedding(11, emb_dim)     # 0..9 strokes + 10 sentinel
        self.emb_inc_zone = nn.Embedding(11, emb_dim)     # 1..10 zones + 0 sentinel
        self.emb_player_iso = nn.Embedding(4, emb_dim)    # INA, MAS, THA, OTHER
        self.emb_cand_stroke = nn.Embedding(10, emb_dim)  # candidate stroke conditioning (D-10)

        in_dim = 10 + 4 * emb_dim  # 10 + 32 = 42

        # 3-Layer MLP with LayerNorm and GELU (D-05)
        self.backbone = nn.Sequential(
            nn.Linear(in_dim, 128),
            nn.LayerNorm(128),
            nn.GELU(),
            nn.Dropout(0.08),
            nn.Linear(128, 64),
            nn.LayerNorm(64),
            nn.GELU(),
            nn.Dropout(0.08),
            nn.Linear(64, 32),
            nn.LayerNorm(32),
            nn.GELU(),
        )

        self.head_coords = nn.Linear(32, 2)   # (x, y) zero-centered in [-1, 1]
        self.head_zone = nn.Linear(32, 10)    # discrete logits for 10 zones

    def forward(
        self,
        continuous: torch.Tensor,
        inc_type: torch.Tensor,
        inc_zone: torch.Tensor,
        player_iso: torch.Tensor,
        cand_stroke: torch.Tensor
    ) -> Tuple[torch.Tensor, torch.Tensor]:
        emb = torch.cat([
            self.emb_inc_type(inc_type),
            self.emb_inc_zone(inc_zone),
            self.emb_player_iso(player_iso),
            self.emb_cand_stroke(cand_stroke)
        ], dim=-1)

        x = torch.cat([continuous, emb], dim=-1)
        feat = self.backbone(x)
        coords = self.head_coords(feat)
        zone_logits = self.head_zone(feat)
        return coords, zone_logits

    def save(self, model_path: Path | str) -> None:
        p = Path(model_path)
        p.parent.mkdir(parents=True, exist_ok=True)
        torch.save(self.state_dict(), str(p))

    def load(self, model_path: Path | str, device: torch.device = DEVICE) -> "LandingMLP":
        self.load_state_dict(torch.load(str(model_path), map_location=device))
        self.to(device)
        self.eval()
        return self
```

---

### 4.4 Temporal Discounted Rally Win Regressor (`src/models/win_prob.py`)

#### Role & Data Flow
Predicts expected point conversion $P(\text{win}) \in [0, 1]$ conditioned on candidate stroke, predicted landing target, and opponent displacement. Evaluates candidate options to identify which stroke maximizes expected conversion from the active player's position.

#### Closest Existing Codebase Analog
- [src/data/features.py](file:///Users/baizid_alhamid/Downloads/GSE%20Project/src/data/features.py#L99-L111): Temporal discounted reward equations, discount horizon clamping ($\gamma = 0.90, H = 20$), and label normalization.

#### Concrete Analog Excerpt (`src/data/features.py`)
```python
# From src/data/features.py
strokes_remaining = np.array([T - t for t in range(1, T + 1)], dtype=int)
effective_remaining = np.minimum(strokes_remaining, horizon_cap)
discount = np.power(gamma, effective_remaining)
sign = np.where(is_winner == 1, 1.0, -1.0)
discounted_reward = sign * discount
win_prob_target = (discounted_reward + 1.0) / 2.0  # Normalized to [0.0, 1.0]
```

#### Target Implementation Pattern (`src/models/win_prob.py`)
```python
"""LightGBM Rally Win Probability Regressor conditioned on Candidate Shot."""

from pathlib import Path
import lightgbm as lgb
import numpy as np
import pandas as pd


class RallyWinProbabilityEstimator:
    """Estimates expected point conversion for candidate strokes and target landing locations."""

    FEATURE_COLS = [
        "player_x_m", "player_y_m", "opponent_x_m", "opponent_y_m",
        "incoming_core_type_code", "incoming_landing_x_m", "incoming_landing_y_m",
        "incoming_landing_zone", "is_serve",
        "acting_score", "opponent_score", "score_differential",
        "is_game_point", "clutch_score", "ball_round",
        "dx_opp", "dy_opp", "dist_opp", "dist_t_player", "dist_t_opponent",
        "candidate_stroke", "candidate_landing_x_m", "candidate_landing_y_m",
        "candidate_landing_zone", "opp_disp_to_landing"
    ]

    def __init__(self, n_estimators: int = 200, learning_rate: float = 0.04, num_leaves: int = 63):
        self.model = lgb.LGBMRegressor(
            objective="regression",
            n_estimators=n_estimators,
            learning_rate=learning_rate,
            num_leaves=num_leaves,
            subsample=0.8,
            colsample_bytree=0.8,
            random_state=42,
            n_jobs=4,
            verbose=-1
        )

    def prepare_features(self, df: pd.DataFrame) -> pd.DataFrame:
        data = df.copy()
        serve_mask = data["ball_round"] == 1
        data.loc[serve_mask, "incoming_core_type_code"] = 10
        data.loc[serve_mask, "incoming_landing_x_m"] = data.loc[serve_mask, "player_x_m"]
        data.loc[serve_mask, "incoming_landing_y_m"] = data.loc[serve_mask, "player_y_m"]
        data.loc[serve_mask, "incoming_landing_zone"] = 0
        data["is_serve"] = serve_mask.astype(int)

        data["score_differential"] = data["acting_score"] - data["opponent_score"]
        data["is_game_point"] = ((data["acting_score"] >= 20) | (data["opponent_score"] >= 20)).astype(int)
        data["clutch_score"] = data["is_game_point"] * (1.0 / (1.0 + np.abs(data["score_differential"])))

        # Geometric displacement features
        data["dx_opp"] = data["opponent_x_m"] - data["player_x_m"]
        data["dy_opp"] = data["opponent_y_m"] - data["player_y_m"]
        data["dist_opp"] = np.sqrt(data["dx_opp"]**2 + data["dy_opp"]**2)
        data["dist_t_player"] = np.sqrt((data["player_x_m"] - 2.59)**2 + (data["player_y_m"] - 3.35)**2)
        data["dist_t_opponent"] = np.sqrt((data["opponent_x_m"] - 2.59)**2 + (data["opponent_y_m"] - 10.05)**2)
        
        # Candidate features fallback if training on dataset targets
        if "candidate_stroke" not in data.columns and "target_core_type" in data.columns:
            data["candidate_stroke"] = data["target_core_type"]
            data["candidate_landing_x_m"] = data["target_landing_x_m"]
            data["candidate_landing_y_m"] = data["target_landing_y_m"]
            data["candidate_landing_zone"] = data["target_landing_zone"]

        # Opponent displacement to candidate landing spot
        data["opp_disp_to_landing"] = np.sqrt(
            (data["candidate_landing_x_m"] - data["opponent_x_m"])**2 +
            (data["candidate_landing_y_m"] - data["opponent_y_m"])**2
        )
        return data[self.FEATURE_COLS]

    def fit(self, train_df: pd.DataFrame, target_col: str = "target_win_prob") -> "RallyWinProbabilityEstimator":
        X = self.prepare_features(train_df)
        y = train_df[target_col].astype(float)
        self.model.fit(X, y)
        return self

    def predict(self, df: pd.DataFrame) -> np.ndarray:
        X = self.prepare_features(df)
        return np.clip(self.model.predict(X), 0.0, 1.0)

    def save(self, model_path: Path | str) -> None:
        p = Path(model_path)
        p.parent.mkdir(parents=True, exist_ok=True)
        self.model.booster_.save_model(str(p))

    def load(self, model_path: Path | str) -> "RallyWinProbabilityEstimator":
        self.model = lgb.Booster(model_file=str(model_path))
        return self
```

---

### 4.5 Recommendation Policy Engine (`src/models/policy.py`)

#### Role & Data Flow
Coordinates the sequential execution of the Tri-Model pipeline:
1. Stroke classification $\to$ Top-3 candidates.
2. For each candidate $\to$ Landing prediction + Legal boundary snapping + Win estimation.
3. Regional tactical prior shift + Differential badge calculation.
4. Deterministic multilingual tactical coaching cue lookup.

#### Closest Existing Codebase Analog
- [src/data/roster.py](file:///Users/baizid_alhamid/Downloads/GSE%20Project/src/data/roster.py#L247-L266): Regional persona checks (`is_sea_player`, ISO matching).
- [src/data/cleaner.py](file:///Users/baizid_alhamid/Downloads/GSE%20Project/src/data/cleaner.py#L26-L37): Core class names and string lookup dictionaries.

#### Concrete Analog Excerpt (`src/data/cleaner.py`)
```python
# From src/data/cleaner.py
CORE_CLASSES = [
    "smash", "drop", "clear", "drive", "net shot",
    "lob", "push/rush", "defensive shot", "short service", "long service",
]
```

#### Target Implementation Pattern (`src/models/policy.py`)
```python
"""Tactical Policy Engine with Multilingual Coaching Matrix and Court Snapping."""

from typing import Tuple
import numpy as np
import pandas as pd
import torch

from src.data.cleaner import CORE_CLASSES
from src.data.homography import COURT_LENGTH_M, COURT_WIDTH_M, discretize_landing_zone
from src.models.landing import LandingMLP
from src.models.schema import CandidateRecommendation, TacticalQuery, TacticalRecommendation
from src.models.stroke import TacticalStrokeClassifier
from src.models.win_prob import RallyWinProbabilityEstimator

# Legal singles boundary constraints (D-25, D-26)
MIN_LEGAL_X, MAX_LEGAL_X = 0.10, 5.08
MIN_LEGAL_Y, MAX_LEGAL_Y = 6.80, 13.30
MARGIN_THRESHOLD = 0.20  # 20cm triggers aggressive margin warning


def snap_to_legal_court(xm: float, ym: float) -> Tuple[float, float, bool]:
    """Snaps continuous coordinate to legal court boundary and annotates margin warning."""
    snapped_x = float(np.clip(xm, MIN_LEGAL_X, MAX_LEGAL_X))
    snapped_y = float(np.clip(ym, MIN_LEGAL_Y, MAX_LEGAL_Y))

    near_sideline = (snapped_x <= MIN_LEGAL_X + MARGIN_THRESHOLD) or (snapped_x >= MAX_LEGAL_X - MARGIN_THRESHOLD)
    near_baseline = (snapped_y >= MAX_LEGAL_Y - MARGIN_THRESHOLD)
    has_margin_warning = bool(near_sideline or near_baseline or (snapped_x != xm) or (snapped_y != ym))

    return snapped_x, snapped_y, has_margin_warning


# Curated multilingual youth coaching matrix (D-11, D-12)
TACTICAL_COACHING_MATRIX = {
    0: {  # smash
        "en": "Opponent out of position — drive steep smash down the tramline away from opponent's reach.",
        "id": "Lawan kehilangan posisi tengah — lancarkan smash tajam lurus menyusur garis samping.",
        "ms": "Lawan hilang posisi tengah — lepaskan smash tajam lurus ke garisan tepi.",
        "th": "คู่ต่อสู้อยู่ผิดตำแหน่ง — ตบลูกกดลงเส้นข้างให้เร็วและชันเพื่อทำแต้มเด็ดขาด"
    },
    1: {  # drop
        "en": "Opponent trapped in rearcourt — execute tight sliced drop to exploit open front corners.",
        "id": "Lawan tertinggal di area belakang — lepaskan drop shot tipis ke sudut depan yang kosong.",
        "ms": "Lawan terperangkap di gelanggang belakang — laksanakan pukulan junam ke penjuru hadapan.",
        "th": "คู่ต่อสู้อยู่แดนหลัง — เล่นลูกหยอดคมๆ เข้ามุมหน้าเพื่อตัดกำลัง"
    },
    2: {  # clear
        "en": "Defensive recovery needed — push high, deep clear to baseline to reset your court positioning.",
        "id": "Pemulihan posisi bertahan — dorong lob tinggi ke garis belakang untuk mengambil kembali posisi T.",
        "ms": "Pemulihan pertahanan — tolak lob tinggi ke garisan belakang untuk kembali ke posisi T.",
        "th": "กู้คืนจังหวะเกมรับ — โด่งลูกสูงลึกถึงเส้นหลังเพื่อรีเซ็ตตำแหน่งยืนกลางคอร์ท"
    },
    3: {  # drive
        "en": "Flat exchange — accelerate shuttle flat across tape to seize attacking initiative.",
        "id": "Adu drive cepat — percepat laju kok mendatar di atas bibir net untuk merebut inisiatif serang.",
        "ms": "Pertarungan mendatar — lajukan bulu tangkis laju di atas jaring untuk rebut inisiatif serangan.",
        "th": "ตีลูกดาดเร็ว — ดันลูกเลียดข้ามเน็ตเพื่อแย่งจังหวะบุก"
    },
    4: {  # net shot
        "en": "Hairpin net exchange — tumble shuttle close to tape to force opponent into lifting.",
        "id": "Adu net tipis — putar kok dekat bibir net untuk memaksa lawan mengangkat bola.",
        "ms": "Pertarungan jaring — putar bulu tangkis rapat jaring untuk paksa lawan angkat bola.",
        "th": "เล่นหน้าเน็ตประชิด — หยอดลูกให้ติดเน็ตเพื่อบีบให้คู่ต่อสู้ต้องโยนสูง"
    },
    5: {  # lob
        "en": "Under pressure at the tape — lift high and deep to far baseline corner to escape frontcourt trap.",
        "id": "Tertekan di area net — angkat kok tinggi dan jauh ke sudut belakang untuk keluar dari jebakan.",
        "ms": "Tertekan di jaring — angkat tinggi dan jauh ke penjuru gelanggang belakang.",
        "th": "ตกเป็นฝ่ายเสียเปรียบหน้าเน็ต — โยนลูกสูงลึกไปมุมหลังเพื่อแก้สถานการณ์"
    },
    6: {  # push/rush
        "en": "Fast midcourt transition — push flat shuttle into opponent's hip pocket to cramp return.",
        "id": "Transisi cepat lapangan tengah — dorong kok mendatar ke arah pinggang lawan.",
        "ms": "Transisi pantas gelanggang tengah — tolak bulu tangkis mendatar ke arah pinggang lawan.",
        "th": "เปลี่ยนเกมแดนกลางรวดเร็ว — ดันลูกเลียดเข้าลำตัวคู่ต่อสู้เพื่อจำกัดวงสวิง"
    },
    7: {  # defensive shot
        "en": "Heavy opponent smash incoming — soft block into open frontcourt to redirect attack momentum.",
        "id": "Menghadapi smash keras — tahan kok pelan ke area depan yang kosong untuk mematikan momentum lawan.",
        "ms": "Hadapi smash kencang — hadang lembut ke gelanggang hadapan untuk matikan momentum.",
        "th": "รับลูกตบหนักหน่วง — วางบล็อกเบาๆ ลงหน้าเน็ตเพื่อเปลี่ยนจังหวะการบุก"
    },
    8: {  # short service
        "en": "Low service initiation — skim shuttle tightly over the tape aiming for the T-junction line.",
        "id": "Servis pendek akurat — arahkan kok tipis di atas bibir net tepat ke perempatan garis T.",
        "ms": "Servis pendek — lepaskan bulu tangkis rapat jaring menuju garisan persimpangan T.",
        "th": "เสิร์ฟสั้นชิดเน็ต — เล็งลูกเฉียดขอบเน็ตลงเส้นตัวทีเพื่อชิงความได้เปรียบ"
    },
    9: {  # long service
        "en": "High flick service — drive deep to back boundary to surprise aggressive receiver stance.",
        "id": "Servis flick tinggi — lambungkan kok jauh ke garis belakang untuk mengejutkan lawan yang maju.",
        "ms": "Servis tinggi mengejut — tolak jauh ke garisan belakang untuk perdaya lawan yang agresif.",
        "th": "เสิร์ฟสะบัดสูง — ส่งลูกโด่งลึกถึงเส้นหลังเพื่อทำลายจังหวะคู่ต่อสู้ที่ดักหน้า"
    }
}


class TacticalPolicyEngine:
    """Orchestrates candidate filtering, stroke-conditioned trajectories, regional priors, and coaching cues."""

    def __init__(
        self,
        stroke_classifier: TacticalStrokeClassifier,
        landing_model: LandingMLP,
        win_estimator: RallyWinProbabilityEstimator
    ):
        self.stroke_classifier = stroke_classifier
        self.landing_model = landing_model
        self.win_estimator = win_estimator

    def recommend(self, query: TacticalQuery) -> TacticalRecommendation:
        # 1. State DataFrame preparation
        state_dict = {
            "player_x_m": query.player_x_m,
            "player_y_m": query.player_y_m,
            "player_x_norm": query.player_x_m / COURT_WIDTH_M,
            "player_y_norm": query.player_y_m / COURT_LENGTH_M,
            "opponent_x_m": query.opponent_x_m,
            "opponent_y_m": query.opponent_y_m,
            "opponent_x_norm": query.opponent_x_m / COURT_WIDTH_M,
            "opponent_y_norm": query.opponent_y_m / COURT_LENGTH_M,
            "incoming_core_type_code": query.incoming_core_type_code,
            "incoming_landing_x_m": query.incoming_landing_x_m,
            "incoming_landing_y_m": query.incoming_landing_y_m,
            "incoming_landing_x_norm": query.incoming_landing_x_m / COURT_WIDTH_M,
            "incoming_landing_y_norm": query.incoming_landing_y_m / COURT_LENGTH_M,
            "incoming_landing_zone": query.incoming_landing_zone,
            "acting_score": query.acting_score,
            "opponent_score": query.opponent_score,
            "ball_round": query.ball_round,
            "player_iso": query.persona if query.persona != "Neutral" else "OTHER",
            "opponent_iso": "OTHER"
        }
        df_state = pd.DataFrame([state_dict])

        # 2. Predict Stroke Probabilities
        stroke_probs = self.stroke_classifier.predict_proba(df_state)[0]
        
        # Apply Regional Tactical Prior Shift (D-14)
        adjusted_probs = stroke_probs.copy()
        if query.persona == "INA":
            adjusted_probs[4] *= 1.15  # net shot
            adjusted_probs[1] *= 1.10  # drop
        elif query.persona == "MAS":
            adjusted_probs[0] *= 1.15  # smash
            adjusted_probs[3] *= 1.10  # drive
        elif query.persona == "THA":
            adjusted_probs[2] *= 1.12  # clear
            adjusted_probs[5] *= 1.12  # lob

        # Renormalize probability simplex
        adjusted_probs /= np.sum(adjusted_probs)

        # Extract Top-3 Plausible Candidates (D-09)
        top3_indices = np.argsort(adjusted_probs)[-3:][::-1].tolist()

        # 3. Hydrate each candidate
        candidates: list[CandidateRecommendation] = []
        is_defensive = query.incoming_core_type_code in {0, 6} or (query.player_y_m < 1.5)  # smash/rush pressure

        for rank, stroke_code in enumerate(top3_indices, start=1):
            stroke_name = CORE_CLASSES[stroke_code]

            # Landing inference conditioned on candidate stroke (D-10)
            with torch.no_grad():
                # Prepare single item tensor
                cont = torch.tensor(
                    [[
                        state_dict["player_x_norm"], state_dict["player_y_norm"],
                        state_dict["opponent_x_norm"], state_dict["opponent_y_norm"],
                        state_dict["incoming_landing_x_norm"], state_dict["incoming_landing_y_norm"],
                        state_dict["acting_score"] / 30.0, state_dict["opponent_score"] / 30.0,
                        (state_dict["acting_score"] - state_dict["opponent_score"]) / 30.0,
                        min(state_dict["ball_round"], 20.0) / 20.0
                    ]], dtype=torch.float32
                )
                inc_t = torch.tensor([state_dict["incoming_core_type_code"]], dtype=torch.long)
                inc_z = torch.tensor([state_dict["incoming_landing_zone"]], dtype=torch.long)
                p_iso = torch.tensor([TacticalStrokeClassifier.ISO_MAP.get(state_dict["player_iso"], 3)], dtype=torch.long)
                c_st = torch.tensor([stroke_code], dtype=torch.long)

                coords_pred, zone_logits = self.landing_model(cont, inc_t, inc_z, p_iso, c_st)
                
                # Unscale zero-centered coords [-1, 1] -> [0, 1] -> metric meters
                norm_x = (coords_pred[0, 0].item() + 1.0) / 2.0
                norm_y = (coords_pred[0, 1].item() + 1.0) / 2.0
                raw_xm = norm_x * COURT_WIDTH_M
                raw_ym = norm_y * COURT_LENGTH_M

            # Snapping to legal boundary (D-26)
            safe_xm, safe_ym, has_margin = snap_to_legal_court(raw_xm, raw_ym)
            zone_id = discretize_landing_zone(safe_xm, safe_ym)

            # Win probability conditioned on candidate stroke and landing
            df_cand = df_state.copy()
            df_cand["candidate_stroke"] = stroke_code
            df_cand["candidate_landing_x_m"] = safe_xm
            df_cand["candidate_landing_y_m"] = safe_ym
            df_cand["candidate_landing_zone"] = zone_id
            win_p = float(self.win_estimator.predict(df_cand)[0])

            cues = TACTICAL_COACHING_MATRIX.get(stroke_code, TACTICAL_COACHING_MATRIX[1])

            candidates.append(CandidateRecommendation(
                rank=rank,
                stroke_code=stroke_code,
                stroke_name=stroke_name,
                classifier_prob=float(adjusted_probs[stroke_code]),
                win_prob=win_p,
                landing_x_m=round(safe_xm, 2),
                landing_y_m=round(safe_ym, 2),
                landing_x_norm=round(safe_xm / COURT_WIDTH_M, 3),
                landing_y_norm=round(safe_ym / COURT_LENGTH_M, 3),
                landing_zone=zone_id,
                has_margin_warning=has_margin,
                is_defensive_recovery=is_defensive and (stroke_code in {2, 5, 7}),
                tactical_cue=cues
            ))

        # Re-sort candidates by win_prob while preserving elite plausibility
        candidates = sorted(candidates, key=lambda c: c.win_prob, reverse=True)
        for idx, c in enumerate(candidates, start=1):
            c.rank = idx

        # Statistical differential badge (D-15, D-16)
        diff_badge = None
        if query.persona in {"INA", "MAS", "THA"}:
            baseline_prob = stroke_probs[candidates[0].stroke_code]
            pers_prob = adjusted_probs[candidates[0].stroke_code]
            delta_pct = int(round((pers_prob - baseline_prob) * 100))
            if delta_pct != 0:
                sign = "+" if delta_pct > 0 else ""
                diff_badge = f"{sign}{delta_pct}% {candidates[0].stroke_name.title()} Likelihood under {query.persona} Tactical DNA"

        return TacticalRecommendation(
            primary=candidates[0],
            alternatives=candidates[1:3],
            active_persona=query.persona,
            differential_badge=diff_badge
        )
```

---

### 4.6 Verification & Benchmarking Harness (`src/models/evaluate.py`)

#### Role & Data Flow
Evaluates the trained models against the held-out test match split (`data/processed/test.parquet`). Computes all acceptance gate metrics specified in CONTEXT.md and SRS: Top-1 Accuracy, Top-3 Accuracy, Macro F1, MRR, Spatial Euclidean distance error, 9-zone Top-2 Accuracy, Pearson correlation, MSE, and terminal closing shot ROC-AUC. Serializes the full quantitative verification report to `models/eval_report.json`.

#### Closest Existing Codebase Analog
- [src/data/pipeline.py](file:///Users/baizid_alhamid/Downloads/GSE%20Project/src/data/pipeline.py#L230-L290): Manifest compilation, checksum verification, and JSON serialization.

#### Concrete Analog Excerpt (`src/data/pipeline.py`)
```python
# From src/data/pipeline.py
manifest = {
    "manifest_version": "1.0.0",
    "timestamp": datetime.now(timezone.utc).isoformat(),
    "seed": seed,
    "row_counts": {...},
    "sha256_checksums": {...}
}
with open(out_path / "manifest.json", "w", encoding="utf-8") as f:
    json.dump(manifest, f, indent=2)
```

#### Target Implementation Pattern (`src/models/evaluate.py`)
```python
"""Comprehensive Model Evaluation Suite against Held-Out Test Matches."""

import json
from pathlib import Path
import numpy as np
import pandas as pd
from scipy.stats import pearsonr
from sklearn.metrics import accuracy_score, f1_score, mean_squared_error, roc_auc_score
import torch

from src.models.landing import LandingDataset, LandingMLP
from src.models.stroke import TacticalStrokeClassifier
from src.models.win_prob import RallyWinProbabilityEstimator


def evaluate_test_split(
    test_path: Path | str = "data/processed/test.parquet",
    models_dir: Path | str = "models",
    output_report: Path | str = "models/eval_report.json"
) -> dict:
    """Executes full evaluation on held-out test tournament matches."""
    test_df = pd.read_parquet(test_path)
    models_path = Path(models_dir)
    
    # 1. Stroke Classifier Evaluation
    stroke_model = TacticalStrokeClassifier()
    stroke_model.load(models_path / "stroke_classifier.txt")
    probs = stroke_model.predict_proba(test_df)
    y_true_stroke = test_df["target_core_type"].astype(int).values

    top1_preds = np.argmax(probs, axis=1)
    top1_acc = float(accuracy_score(y_true_stroke, top1_preds))
    macro_f1 = float(f1_score(y_true_stroke, top1_preds, average="macro", zero_division=0))

    top3_preds = [np.argsort(p)[-3:][::-1] for p in probs]
    top3_correct = sum(y_true_stroke[i] in top3_preds[i] for i in range(len(y_true_stroke)))
    top3_acc = float(top3_correct / len(y_true_stroke))

    ranks = [np.where(np.argsort(probs[i])[::-1] == y_true_stroke[i])[0][0] + 1 for i in range(len(y_true_stroke))]
    mrr = float(np.mean([1.0 / r for r in ranks]))

    # 2. Landing MLP Evaluation
    landing_model = LandingMLP()
    landing_model.load(models_path / "landing_mlp.pt", device=torch.device("cpu"))
    ds = LandingDataset(test_df, is_train=False)

    with torch.no_grad():
        coords_pred, zone_logits = landing_model(
            ds.continuous, ds.inc_type, ds.inc_zone, ds.player_iso, ds.cand_stroke
        )
        # Unscale [-1, 1] -> [0, 1] -> metric meters
        pred_x_m = ((coords_pred[:, 0].numpy() + 1.0) / 2.0) * 5.18
        pred_y_m = ((coords_pred[:, 1].numpy() + 1.0) / 2.0) * 13.40
        true_x_m = test_df["target_landing_x_m"].values
        true_y_m = test_df["target_landing_y_m"].values

        euclidean_errors = np.sqrt((pred_x_m - true_x_m)**2 + (pred_y_m - true_y_m)**2)
        mean_spatial_error = float(np.mean(euclidean_errors))

        zone_preds = torch.argsort(zone_logits, dim=-1, descending=True)[:, :2].numpy()
        true_zones = test_df["target_landing_zone"].clip(1, 10).values - 1
        top2_zone_acc = float(np.mean([true_zones[i] in zone_preds[i] for i in range(len(true_zones))]))

    # 3. Win Probability Evaluation
    win_model = RallyWinProbabilityEstimator()
    win_model.load(models_path / "win_predictor.txt")
    pred_win = win_model.predict(test_df)
    true_win = test_df["target_win_prob"].values

    corr, _ = pearsonr(pred_win, true_win)
    mse = float(mean_squared_error(true_win, pred_win))

    # Terminal shot closing evaluation (last 3 shots of each rally)
    terminal_mask = test_df["strokes_remaining"] <= 2
    y_terminal_true = test_df.loc[terminal_mask, "is_rally_winner"].values
    y_terminal_pred = pred_win[terminal_mask]
    terminal_roc_auc = float(roc_auc_score(y_terminal_true, y_terminal_pred))

    report = {
        "dataset_rows": len(test_df),
        "stroke_classifier": {
            "top1_accuracy": top1_acc,
            "top3_accuracy": top3_acc,
            "macro_f1": macro_f1,
            "mrr": mrr,
            "gate_passed": top3_acc >= 0.65 and top1_acc >= 0.40 and macro_f1 >= 0.35
        },
        "landing_mlp": {
            "mean_euclidean_error_m": mean_spatial_error,
            "top2_zone_accuracy": top2_zone_acc,
            "gate_passed": top2_zone_acc >= 0.60
        },
        "win_probability": {
            "pearson_r": float(corr),
            "mse": mse,
            "terminal_roc_auc": terminal_roc_auc,
            "gate_passed": corr >= 0.40 and terminal_roc_auc >= 0.75
        },
        "all_gates_passed": bool(
            (top3_acc >= 0.65) and (top2_zone_acc >= 0.60) and (terminal_roc_auc >= 0.75)
        )
    }

    out_file = Path(output_report)
    out_file.parent.mkdir(parents=True, exist_ok=True)
    with open(out_file, "w", encoding="utf-8") as f:
        json.dump(report, f, indent=2)

    return report
```

---

## 5. Cross-Cutting Design Patterns

### 5.1 Coordinate Frame Scaling & Boundary Clamping
To satisfy the spatial integrity requirements of both PyTorch gradient flow and visual UI canvases:
- **PyTorch Scaling (D-07):** Physical continuous metric coordinates $[x_m, y_m]$ are first normalized by court dimensions ($x/5.18, y/13.40 \in [0, 1]$), then shifted to zero-centered space $[-1, 1]$ via $2c - 1.0$. This ensures the net ($y=6.70$m) aligns with $0.0$ and prevents saturation in GELU activations.
- **Physical Clamping (D-25):** Raw interactive pointer inputs are clamped to the homography run-off envelope $[-1.0\text{m}, 6.18\text{m}] \times [-1.0\text{m}, 14.40\text{m}]$. If a user drags an active player past the net line ($y \ge 6.70$m), near-court invariance clamps player $y \le 6.60$m and opponent $y \ge 6.80$m.
- **Legal Court Line Snapping (D-26):** Recommended target locations are strictly snapped into singles lines $[0.10\text{m}, 5.08\text{m}] \times [6.80\text{m}, 13.30\text{m}]$ so tactical cues never advise youth athletes to hit out-of-bounds. A margin flag (`has_margin_warning = True`) is emitted if raw targets were within 20cm of court lines.

### 5.2 Apple Silicon Unified Memory & Hardware Execution (M1 MPS)
- **Automatic Device Resolution (D-23):** `torch.device("mps" if torch.backends.mps.is_available() else "cpu")`.
- **Float32 Enforcement:** PyTorch on MPS does not support `float64` double precision. All dataset tensors are explicitly cast to `torch.float32` and categoricals to `torch.long`.
- **Memory Optimization:** In `DataLoader`, set `pin_memory=False` to prevent unnecessary CUDA pinned memory overhead on macOS Darwin arm64 unified RAM.
- **LightGBM Thread Affinity:** Set `n_jobs=4` to isolate execution to M1's high-performance Firestorm cores, avoiding thread contention with efficiency cores.

### 5.3 Deterministic Hyperparameter Tuning (D-08)
Structured deterministic grid search across:
- `num_leaves` $\in [15, 31, 63, 127]$
- `learning_rate` $\in [0.03, 0.05, 0.08]$
Evaluated on `data/processed/val.parquet` with fixed seed `42` ensuring 100% reproducible model checkpoints.

---

## 6. Test Pattern Catalog (`tests/test_models.py`)

The automated verification suite in `tests/test_models.py` adheres to the established testing conventions in `tests/test_data_pipeline.py`.

### Test Organization Matrix

```python
# ==============================================================================
# 1. Pydantic Contracts & Coordinate Clamping Tests (MODEL-01, T-03-01)
# ==============================================================================
def test_pydantic_contracts_validation():
    """Verifies TacticalQuery input clamping to [-1.0, 6.18] x [-1.0, 14.4] and near-court invariance."""

def test_pydantic_initial_serve_sentinel():
    """Verifies ball_round == 1 hydrates incoming_core_type_code = 10 without NaNs (D-24)."""


# ==============================================================================
# 2. LightGBM Stroke Classifier Tests (MODEL-01, T-03-02)
# ==============================================================================
def test_stroke_classifier_inference_and_shapes():
    """Verifies predict_proba returns (N, 10) valid probability simplex summing to 1.0."""

def test_stroke_classifier_top3_ranking():
    """Verifies predict_top3 extracts exactly 3 distinct ranked integer class codes."""


# ==============================================================================
# 3. PyTorch Dual-Head Landing MLP Tests (MODEL-02, T-03-03)
# ==============================================================================
def test_landing_mlp_forward_and_shapes():
    """Verifies LandingMLP forward pass yields continuous (N, 2) coords and discrete (N, 10) zone logits."""

def test_landing_mlp_device_fallback():
    """Verifies LandingMLP executes seamlessly on both CPU and MPS devices."""


# ==============================================================================
# 4. LightGBM Win Probability Regressor Tests (MODEL-03, T-03-04)
# ==============================================================================
def test_win_prob_estimator_bounds():
    """Verifies win probability outputs are strictly bounded in [0.0, 1.0]."""

def test_win_prob_monotonicity_on_closing_strokes():
    """Verifies that decisive ending strokes yield high conviction win estimates."""


# ==============================================================================
# 5. Tactical Policy Engine & Snapping Tests (MODEL-04, T-03-05)
# ==============================================================================
def test_policy_engine_recommendation_flow():
    """Verifies end-to-end recommendation generation: Top-3 hydration, snapping, and localized cues."""

def test_policy_engine_legal_court_snapping():
    """Verifies predicted coordinates snap inside [0.10, 5.08] x [6.80, 13.30] with margin warnings."""

def test_policy_regional_conditioning_toggle():
    """Verifies toggling INA, MAS, THA personas shifts stroke probabilities and produces differential badges."""

def test_policy_defensive_recovery_badging():
    """Verifies defensive clears and recovery cues trigger under opponent smash pressure (D-12)."""


# ==============================================================================
# 6. Benchmark Acceptance Gates Tests (MODEL-05, T-03-06)
# ==============================================================================
def test_model_evaluation_acceptance_gates():
    """Verifies all Phase 3 acceptance thresholds: Top-3 >= 65%, Top-2 Zone >= 60%, ROC-AUC >= 0.75."""
```

---

## 7. Implementation Checklist & Wave Sequence

- [ ] **Wave 1: Contracts, Schemas & Stroke Classification**
  - Create `src/models/schema.py` (`TacticalQuery`, `CandidateRecommendation`, `TacticalRecommendation`)
  - Create `src/models/stroke.py` (`TacticalStrokeClassifier` with smoothed inverse frequency weighting)
  - Verify via `pytest tests/test_models.py -k "contracts or stroke"`
- [ ] **Wave 2: Dual-Head Landing MLP & Win Probability Regressor**
  - Create `src/models/landing.py` (`LandingMLP`, `LandingDataset`, Huber continuous + CrossEntropy zone loss)
  - Create `src/models/win_prob.py` (`RallyWinProbabilityEstimator` with temporal discounting $\gamma=0.90$)
  - Verify via `pytest tests/test_models.py -k "landing or win_prob"`
- [ ] **Wave 3: Policy Engine, Regional Conditioning & Evaluation Suite**
  - Create `src/models/policy.py` (`TacticalPolicyEngine`, boundary snapping, multilingual tactical matrix)
  - Create `src/models/evaluate.py` (Evaluation harness against `data/processed/test.parquet`)
  - Create `src/models/__init__.py` (Package exports)
  - Train all models to `models/` directory and generate `models/eval_report.json`
  - Execute full test suite `pytest tests/test_models.py -v`
