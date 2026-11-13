"""Tactical ML models package for ShuttleCoach SEA."""

import os

# Prevent macOS arm64 libomp conflict/deadlock between LightGBM and PyTorch
os.environ.setdefault("KMP_DUPLICATE_LIB_OK", "TRUE")
os.environ.setdefault("OMP_NUM_THREADS", "1")

import lightgbm as _lightgbm  # noqa: E402, F401

from src.models.landing import LandingDataset, LandingMLP  # noqa: E402
from src.models.policy import (  # noqa: E402
    TACTICAL_COACHING_MATRIX,
    TacticalPolicyEngine,
    snap_to_legal_court,
)
from src.models.schema import (  # noqa: E402
    CandidateRecommendation,
    TacticalQuery,
    TacticalRecommendation,
)
from src.models.stroke import TacticalStrokeClassifier  # noqa: E402
from src.models.win_prob import RallyWinProbabilityEstimator  # noqa: E402

__all__ = [
    "CandidateRecommendation",
    "LandingDataset",
    "LandingMLP",
    "RallyWinProbabilityEstimator",
    "TACTICAL_COACHING_MATRIX",
    "TacticalPolicyEngine",
    "TacticalQuery",
    "TacticalRecommendation",
    "TacticalStrokeClassifier",
    "snap_to_legal_court",
]
