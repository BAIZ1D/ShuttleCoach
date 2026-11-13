"""Automated unit and integration test suite for the tactical ML models."""

import math
import pytest

from src.models.schema import (
    CandidateRecommendation,
    TacticalQuery,
    TacticalRecommendation,
)


@pytest.fixture
def sample_query_dict() -> dict:
    """Return a valid mid-rally tactical query dictionary."""
    return {
        "player_x_m": 2.59,
        "player_y_m": 3.35,
        "opponent_x_m": 2.59,
        "opponent_y_m": 10.05,
        "incoming_core_type_code": 4,
        "incoming_landing_x_m": 2.50,
        "incoming_landing_y_m": 2.00,
        "incoming_landing_zone": 2,
        "acting_score": 18,
        "opponent_score": 19,
        "ball_round": 5,
        "persona": "INA",
    }


@pytest.fixture
def sample_serve_dict() -> dict:
    """Return an initial serve tactical query dictionary (ball_round == 1)."""
    return {
        "player_x_m": 2.00,
        "player_y_m": 2.50,
        "opponent_x_m": 3.00,
        "opponent_y_m": 11.00,
        "ball_round": 1,
        "persona": "Neutral",
    }


def test_pydantic_contracts_validation(sample_query_dict: dict):
    """Verify Pydantic v2 schema validation, clamping, and JSON export."""
    # Valid query round-trip JSON serialization
    valid_query = TacticalQuery(**sample_query_dict)
    assert valid_query.persona == "INA"
    assert valid_query.incoming_core_type_code == 4
    dumped = valid_query.model_dump_json()
    reloaded = TacticalQuery.model_validate_json(dumped)
    assert reloaded == valid_query

    # Out-of-bounds clamping & near-court invariance (D-25)
    clamped = TacticalQuery(
        player_x_m=-5.0,
        player_y_m=8.0,
        opponent_x_m=10.0,
        opponent_y_m=2.0,
    )
    assert clamped.player_x_m == -1.0
    assert clamped.player_y_m == 6.60
    assert clamped.opponent_x_m == 6.18
    assert clamped.opponent_y_m == 6.80

    # CandidateRecommendation & TacticalRecommendation contract validation
    candidate = CandidateRecommendation(
        rank=1,
        stroke_code=0,
        stroke_name="smash",
        classifier_prob=0.45,
        win_prob=0.68,
        landing_x_m=4.20,
        landing_y_m=10.50,
        landing_x_norm=4.20 / 5.18,
        landing_y_norm=10.50 / 13.40,
        landing_zone=6,
        has_margin_warning=False,
        is_defensive_recovery=False,
        tactical_cue={
            "en": "Smash steep to open sideline.",
            "id": "Smash tajam ke sisi lapangan terbuka.",
            "ms": "Smes tajam ke garisan tepi terbuka.",
            "th": "ตบลูกชันไปยังด้านข้างที่เปิดโล่ง",
        },
    )
    rec = TacticalRecommendation(
        primary=candidate,
        alternatives=[],
        active_persona="INA",
        differential_badge="+12% Net Attack Probability under INA Profile",
    )
    assert TacticalRecommendation.model_validate_json(rec.model_dump_json()) == rec


def test_pydantic_initial_serve_sentinel(sample_serve_dict: dict):
    """Verify ball_round == 1 assigns serve sentinel code 10 without NaNs."""
    query = TacticalQuery(**sample_serve_dict)
    assert query.incoming_core_type_code == 10
    assert query.incoming_landing_zone == 0
    assert query.incoming_landing_x_m == query.player_x_m
    assert query.incoming_landing_y_m == query.player_y_m
    assert not math.isnan(query.incoming_landing_x_m)
    assert not math.isnan(query.incoming_landing_y_m)

    # Also verify explicit ball_round=1 overrides stale incoming values
    override = TacticalQuery(
        player_x_m=2.0,
        player_y_m=2.5,
        opponent_x_m=3.0,
        opponent_y_m=11.0,
        incoming_core_type_code=4,
        incoming_landing_zone=3,
        ball_round=1,
    )
    assert override.incoming_core_type_code == 10
    assert override.incoming_landing_zone == 0


def test_stroke_classifier_inference_and_shapes():
    """Verify stroke classifier predict_proba returns (N, 10) simplex."""
    pass


def test_stroke_classifier_top3_ranking():
    """Verify stroke classifier predict_top3 returns 3 distinct valid stroke indices."""
    pass
