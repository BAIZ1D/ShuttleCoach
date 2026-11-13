"""Automated unit and integration test suite for the tactical ML models."""

import math
from pathlib import Path

import numpy as np
import pandas as pd
import pytest

from src.models.schema import (
    CandidateRecommendation,
    TacticalQuery,
    TacticalRecommendation,
)
from src.models.stroke import TacticalStrokeClassifier
from src.models.win_prob import RallyWinProbabilityEstimator
import torch
from src.models.landing import LandingMLP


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


def test_stroke_classifier_inference_and_shapes(
    sample_query_dict: dict, sample_serve_dict: dict
):
    """Verify stroke classifier predict_proba returns (N, 10) simplex."""
    model_path = Path("models/stroke_classifier.txt")
    assert model_path.exists(), "Trained stroke_classifier.txt artifact must exist"

    clf = TacticalStrokeClassifier().load(model_path)
    df = pd.DataFrame(
        [
            {
                **sample_query_dict,
                "player_iso": sample_query_dict["persona"],
                "opponent_iso": "MAS",
            },
            {
                **sample_serve_dict,
                "incoming_core_type_code": 10,
                "incoming_landing_x_m": sample_serve_dict["player_x_m"],
                "incoming_landing_y_m": sample_serve_dict["player_y_m"],
                "incoming_landing_zone": 0,
                "acting_score": 0,
                "opponent_score": 0,
                "player_iso": "OTHER",
                "opponent_iso": "THA",
            },
        ]
    )

    probs = clf.predict_proba(df)
    assert probs.shape == (2, 10)
    assert np.all(np.isfinite(probs))
    assert np.all(probs >= 0.0)
    assert np.allclose(probs.sum(axis=1), 1.0, atol=1e-5)


def test_stroke_classifier_top3_ranking(sample_query_dict: dict):
    """Verify stroke classifier predict_top3 returns 3 distinct valid stroke indices."""
    model_path = Path("models/stroke_classifier.txt")
    assert model_path.exists(), "Trained stroke_classifier.txt artifact must exist"

    clf = TacticalStrokeClassifier().load(model_path)
    df = pd.DataFrame(
        [
            {
                **sample_query_dict,
                "player_iso": sample_query_dict["persona"],
                "opponent_iso": "MAS",
            }
        ]
        * 3
    )

    top3 = clf.predict_top3(df)
    assert len(top3) == 3
    probs = clf.predict_proba(df)
    for row_idx, candidates in enumerate(top3):
        assert len(candidates) == 3
        assert len(set(candidates)) == 3
        assert all(isinstance(c, int) and 0 <= c <= 9 for c in candidates)
        # Verify descending probability order
        assert (
            probs[row_idx, candidates[0]]
            >= probs[row_idx, candidates[1]]
            >= probs[row_idx, candidates[2]]
        )


def test_landing_mlp_forward_and_shapes():
    """Verify LandingMLP forward pass yields (N, 2) float coords and (N, 10) zone logits."""
    model = LandingMLP(emb_dim=8)
    model.eval()
    batch_size = 5
    cont = torch.rand((batch_size, 10), dtype=torch.float32)
    inc_t = torch.randint(0, 11, (batch_size,), dtype=torch.long)
    inc_z = torch.randint(0, 11, (batch_size,), dtype=torch.long)
    p_iso = torch.randint(0, 4, (batch_size,), dtype=torch.long)
    c_st = torch.randint(0, 10, (batch_size,), dtype=torch.long)

    with torch.no_grad():
        coords, zone_logits = model(cont, inc_t, inc_z, p_iso, c_st)

    assert coords.shape == (batch_size, 2)
    assert coords.dtype == torch.float32
    assert torch.all(torch.isfinite(coords))
    assert zone_logits.shape == (batch_size, 10)
    assert zone_logits.dtype == torch.float32
    assert torch.all(torch.isfinite(zone_logits))


def test_landing_mlp_device_fallback():
    """Verify LandingMLP operates correctly on CPU and MPS (when available)."""
    devices = [torch.device("cpu")]
    if torch.backends.mps.is_available():
        devices.append(torch.device("mps"))

    for dev in devices:
        model = LandingMLP(emb_dim=8).to(dev)
        model.eval()
        cont = torch.rand((4, 10), dtype=torch.float32, device=dev)
        inc_t = torch.randint(0, 11, (4,), dtype=torch.long, device=dev)
        inc_z = torch.randint(0, 11, (4,), dtype=torch.long, device=dev)
        p_iso = torch.randint(0, 4, (4,), dtype=torch.long, device=dev)
        c_st = torch.randint(0, 10, (4,), dtype=torch.long, device=dev)

        with torch.no_grad():
            coords, zone_logits = model(cont, inc_t, inc_z, p_iso, c_st)

        assert coords.device.type == dev.type
        assert zone_logits.device.type == dev.type
        assert coords.shape == (4, 2)
        assert zone_logits.shape == (4, 10)
        assert torch.all(torch.isfinite(coords))
        assert torch.all(torch.isfinite(zone_logits))


def test_win_prob_estimator_bounds(
    sample_query_dict: dict, sample_serve_dict: dict
):
    """Verify RallyWinProbabilityEstimator predictions are strictly within [0.0, 1.0]."""
    model_path = Path("models/win_predictor.txt")
    assert model_path.exists(), "Trained win_predictor.txt artifact must exist"

    estimator = RallyWinProbabilityEstimator().load(model_path)
    df = pd.DataFrame(
        [
            {
                **sample_query_dict,
                "candidate_stroke": 0,
                "candidate_landing_x_m": 4.5,
                "candidate_landing_y_m": 11.5,
                "candidate_landing_zone": 9,
            },
            {
                **sample_serve_dict,
                "incoming_core_type_code": 10,
                "incoming_landing_x_m": sample_serve_dict["player_x_m"],
                "incoming_landing_y_m": sample_serve_dict["player_y_m"],
                "incoming_landing_zone": 0,
                "acting_score": 0,
                "opponent_score": 0,
                "candidate_stroke": 8,
                "candidate_landing_x_m": 2.5,
                "candidate_landing_y_m": 8.7,
                "candidate_landing_zone": 2,
            },
        ]
    )

    preds = estimator.predict(df)
    assert preds.shape == (2,)
    assert np.all(np.isfinite(preds))
    assert np.all(preds >= 0.0)
    assert np.all(preds <= 1.0)


def test_win_prob_monotonicity_on_closing_strokes():
    """Verify closing winning strokes yield significantly higher win_prob than losing strokes."""
    model_path = Path("models/win_predictor.txt")
    assert model_path.exists(), "Trained win_predictor.txt artifact must exist"

    estimator = RallyWinProbabilityEstimator().load(model_path)
    val_df = pd.read_parquet("data/processed/val.parquet")
    closing = val_df[val_df["strokes_remaining"] <= 2].copy()
    assert not closing.empty, "Validation set must contain closing strokes"

    preds = estimator.predict(closing)
    win_mean = float(preds[closing["is_rally_winner"] == 1].mean())
    lose_mean = float(preds[closing["is_rally_winner"] == 0].mean())
    assert win_mean > lose_mean + 0.15, (
        f"Expected winning closing strokes ({win_mean:.3f}) to significantly exceed "
        f"losing closing strokes ({lose_mean:.3f})"
    )


def test_landing_mlp_coordinate_bounds():
    """Verify extreme player positions produce finite metric coordinates without NaNs/Infs (T-03-03)."""
    model_path = Path("models/landing_mlp.pt")
    assert model_path.exists(), "Trained landing_mlp.pt artifact must exist"

    cpu = torch.device("cpu")
    model = LandingMLP(emb_dim=8).load(model_path, device=cpu)
    model.eval()

    # Extreme normalized coordinates (-0.2..1.2), max scores (30/30=1.0), high round (1.0)
    extreme_cont = torch.tensor(
        [
            [-0.2, -0.1, 1.2, 1.1, -0.2, -0.1, 1.0, 1.0, 0.0, 1.0],
            [1.2, 0.5, -0.2, 0.5, 1.2, 0.5, 0.0, 1.0, -1.0, 0.05],
            [0.0, 0.0, 1.0, 1.0, 0.0, 0.0, 1.0, 0.0, 1.0, 1.0],
            [0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.0, 0.5],
        ],
        dtype=torch.float32,
        device=cpu,
    )
    inc_t = torch.tensor([0, 9, 10, 4], dtype=torch.long, device=cpu)
    inc_z = torch.tensor([1, 10, 0, 5], dtype=torch.long, device=cpu)
    p_iso = torch.tensor([0, 1, 2, 3], dtype=torch.long, device=cpu)
    c_st = torch.tensor([0, 1, 8, 9], dtype=torch.long, device=cpu)

    with torch.no_grad():
        coords, zone_logits = model(extreme_cont, inc_t, inc_z, p_iso, c_st)

    assert torch.all(torch.isfinite(coords))
    assert torch.all(torch.isfinite(zone_logits))

    # Unscale to metric meters and assert finite floats
    x_m = ((coords[:, 0] + 1.0) / 2.0) * 5.18
    y_m = ((coords[:, 1] + 1.0) / 2.0) * 13.40
    assert torch.all(torch.isfinite(x_m))
    assert torch.all(torch.isfinite(y_m))


def test_models_serialization_integrity(tmp_path: Path, sample_query_dict: dict):
    """Verify saved models reload cleanly and produce identical predictions (T-03-04)."""
    landing_path = Path("models/landing_mlp.pt")
    win_path = Path("models/win_predictor.txt")
    assert landing_path.exists() and win_path.exists()

    # 1. LandingMLP round-trip serialization
    cpu = torch.device("cpu")
    mlp_a = LandingMLP(emb_dim=8).load(landing_path, device=cpu)
    landing_copy = tmp_path / "landing_copy.pt"
    mlp_a.save(landing_copy)
    mlp_b = LandingMLP(emb_dim=8).load(landing_copy, device=cpu)

    cont = torch.rand((6, 10), dtype=torch.float32, device=cpu)
    inc_t = torch.randint(0, 11, (6,), dtype=torch.long, device=cpu)
    inc_z = torch.randint(0, 11, (6,), dtype=torch.long, device=cpu)
    p_iso = torch.randint(0, 4, (6,), dtype=torch.long, device=cpu)
    c_st = torch.randint(0, 10, (6,), dtype=torch.long, device=cpu)

    with torch.no_grad():
        coords_a, logits_a = mlp_a(cont, inc_t, inc_z, p_iso, c_st)
        coords_b, logits_b = mlp_b(cont, inc_t, inc_z, p_iso, c_st)

    assert torch.allclose(coords_a, coords_b, atol=1e-6)
    assert torch.allclose(logits_a, logits_b, atol=1e-6)

    # 2. RallyWinProbabilityEstimator round-trip serialization
    win_a = RallyWinProbabilityEstimator().load(win_path)
    win_copy = tmp_path / "win_copy.txt"
    win_a.save(win_copy)
    win_b = RallyWinProbabilityEstimator().load(win_copy)

    df = pd.DataFrame(
        [
            {
                **sample_query_dict,
                "candidate_stroke": stroke_code,
                "candidate_landing_x_m": 2.5 + 0.3 * stroke_code,
                "candidate_landing_y_m": 9.0 + 0.2 * stroke_code,
                "candidate_landing_zone": 5,
            }
            for stroke_code in range(5)
        ]
    )
    preds_a = win_a.predict(df)
    preds_b = win_b.predict(df)
    assert np.allclose(preds_a, preds_b, atol=1e-6)
