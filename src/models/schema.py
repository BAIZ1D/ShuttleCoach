"""Tactical recommendation data contracts and coordinate validation schemas."""

from typing import Literal, Optional

import numpy as np
from pydantic import BaseModel, ConfigDict, Field, model_validator

# Physical run-off envelope & legal court boundary limits (D-25, D-26)
MIN_ENVELOPE_X: float = -1.0
MAX_ENVELOPE_X: float = 6.18
MIN_ENVELOPE_Y: float = -1.0
MAX_ENVELOPE_Y: float = 14.4
MIN_LEGAL_X: float = 0.10
MAX_LEGAL_X: float = 5.08
MIN_LEGAL_Y: float = 6.80
MAX_LEGAL_Y: float = 13.30
NET_Y: float = 6.70


class TacticalQuery(BaseModel):
    """Input query describing the interactive court state and match situation."""

    model_config = ConfigDict(allow_inf_nan=False)

    player_x_m: float = Field(..., description="Active player X coordinate in meters")
    player_y_m: float = Field(
        ..., description="Active player Y coordinate in meters (near court <= 6.60)"
    )
    opponent_x_m: float = Field(..., description="Opponent X coordinate in meters")
    opponent_y_m: float = Field(
        ..., description="Opponent Y coordinate in meters (far court >= 6.80)"
    )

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
        """Clamp coordinates to physical envelope and enforce near-court invariance."""
        self.player_x_m = float(
            np.clip(self.player_x_m, MIN_ENVELOPE_X, MAX_ENVELOPE_X)
        )
        self.opponent_x_m = float(
            np.clip(self.opponent_x_m, MIN_ENVELOPE_X, MAX_ENVELOPE_X)
        )

        # Enforce near-court active player (<= 6.60m), far-court opponent (>= 6.80m)
        self.player_y_m = float(
            np.clip(self.player_y_m, MIN_ENVELOPE_Y, round(NET_Y - 0.10, 2))
        )
        self.opponent_y_m = float(
            np.clip(self.opponent_y_m, round(NET_Y + 0.10, 2), MAX_ENVELOPE_Y)
        )

        # Initial serve sentinel handler (D-24) and unknown stroke sentinel normalization
        if self.ball_round == 1:
            self.incoming_core_type_code = 10
            self.incoming_landing_x_m = self.player_x_m
            self.incoming_landing_y_m = self.player_y_m
            self.incoming_landing_zone = 0
        else:
            if self.incoming_core_type_code < 0:
                self.incoming_core_type_code = 10
            if self.incoming_landing_x_m is None or self.incoming_landing_y_m is None:
                self.incoming_landing_x_m = self.player_x_m
                self.incoming_landing_y_m = self.player_y_m
            else:
                self.incoming_landing_x_m = float(
                    np.clip(self.incoming_landing_x_m, MIN_ENVELOPE_X, MAX_ENVELOPE_X)
                )
                self.incoming_landing_y_m = float(
                    np.clip(self.incoming_landing_y_m, MIN_ENVELOPE_Y, MAX_ENVELOPE_Y)
                )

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
    tactical_cue: dict[str, str]


class TacticalRecommendation(BaseModel):
    """Complete recommendation contract with primary proposal and alternatives."""

    primary: CandidateRecommendation
    alternatives: list[CandidateRecommendation]
    active_persona: str
    differential_badge: Optional[str] = None
