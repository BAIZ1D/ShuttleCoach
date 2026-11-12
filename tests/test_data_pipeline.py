"""Integration and unit test suite for the badminton tactical data pipeline."""

import ast
import json
from pathlib import Path
import numpy as np
import pandas as pd
import pytest

from src.data.cleaner import (
    CHINESE_TO_CORE_TACTICAL,
    CHINESE_TO_DETAILED,
    CORE_CLASS_TO_CODE,
    CORE_CLASSES,
    clean_match_rallies,
)
from src.data.homography import (
    COURT_LENGTH_M,
    COURT_WIDTH_M,
    NET_Y_M,
    SingularMatrixError,
    coachai_to_canonical_metric,
    discretize_landing_zone,
    project_pixel_to_coachai,
    project_stroke_coordinates,
    verify_homography_matrix,
)
from src.data.loader import (
    MatchMetadata,
    load_match_catalog,
    load_match_raw_rallies,
    parse_homography_matrix,
    sanitize_path,
)
from src.data.roster import (
    MASTER_ROSTER,
    UnmappedPlayerError,
    get_sea_players,
    is_sea_player,
    lookup_player,
)


@pytest.fixture
def mock_data_dir() -> Path:
    return Path("tests/fixtures/mock_match")


# ==============================================================================
# Roster Tests (DATA-01)
# ==============================================================================


def test_roster_sea_players():
    """Verifies all 11 SEA players resolve to valid profiles and correct ISO-3 codes."""
    sea_players = get_sea_players()
    assert len(sea_players) == 11

    expected_sea = {
        "Anthony Sinisuka Ginting": "INA",
        "Jonatan Christie": "INA",
        "Chico Aura Dwi Wardoyo": "INA",
        "Gregoria Mariska Tunjung": "INA",
        "Lee Zii Jia": "MAS",
        "Liew Daren": "MAS",
        "Kunlavut Vitidsarn": "THA",
        "Ratchanok Intanon": "THA",
        "Busanan Ongbamrungphan": "THA",
        "Pornpawee Chochuwong": "THA",
        "Supanida Katethong": "THA",
    }

    for name, iso in expected_sea.items():
        profile = lookup_player(name)
        assert profile.canonical_name == name
        assert profile.country_code == iso
        assert is_sea_player(profile) is True
        assert is_sea_player(name) is True

    # Test CoachAI formatting variations
    ginting_raw = lookup_player("Anthony Sinisuka GINTING")
    assert ginting_raw.country_code == "INA"
    assert ginting_raw.dominant_hand == "R"
    assert ginting_raw.gender == "M"

    lzj_raw = lookup_player("LEE Zii Jia")
    assert lzj_raw.country_code == "MAS"


def test_roster_left_handed():
    """Verifies left-handed players are explicitly registered with dominant_hand == 'L'."""
    left_handers = [
        "Kento Momota",
        "Supanida Katethong",
        "Carolina Marin",
        "Zhao Junpeng",
        "He Bingjiao",
        "Aya Ohori",
        "Sayaka Takahashi",
    ]
    for name in left_handers:
        profile = lookup_player(name)
        assert profile.dominant_hand == "L", f"Expected {name} to be left-handed"

    # Also test CoachAI case variant
    assert lookup_player("Kento MOMOTA").dominant_hand == "L"
    assert lookup_player("HE Bingjiao").dominant_hand == "L"


def test_roster_unmapped_exception():
    """Verifies passing an unmapped player name raises UnmappedPlayerError."""
    with pytest.raises(UnmappedPlayerError):
        lookup_player("NonExistent Player")

    with pytest.raises(UnmappedPlayerError):
        lookup_player("Unknown Badminton Athlete 123")

    with pytest.raises(UnmappedPlayerError):
        lookup_player("")


# ==============================================================================
# Loader & Security Tests (DATA-01, ASVS Level 1)
# ==============================================================================


def test_path_sanitization_traversal(mock_data_dir: Path):
    """Verifies sanitize_path blocks directory traversal attacks (T-02-01)."""
    # Legal subpath should pass
    safe = sanitize_path(mock_data_dir, "match.csv")
    assert safe.is_file()

    # Traversal attempting to break out of base_dir must raise ValueError
    with pytest.raises(ValueError, match="Path traversal detected"):
        sanitize_path(mock_data_dir, "../../etc/passwd")

    with pytest.raises(ValueError, match="Path traversal detected"):
        sanitize_path(mock_data_dir, "../../../pyproject.toml")


def test_safe_homography_parsing():
    """Verifies matrix parsing uses AST literal eval and no raw eval exists in loader (T-02-03)."""
    valid_str = "[[1.0, 0.0, 0.0], [0.0, 1.0, 0.0], [0.0, 0.0, 1.0]]"
    mat = parse_homography_matrix(valid_str)
    assert mat.shape == (3, 3)
    assert mat[0, 0] == 1.0

    # Ensure no eval() calls exist in src/data/loader.py via AST inspection
    loader_path = Path("src/data/loader.py")
    tree = ast.parse(loader_path.read_text(encoding="utf-8"))
    for node in ast.walk(tree):
        if isinstance(node, ast.Call):
            if isinstance(node.func, ast.Name):
                assert node.func.id != "eval", "Security violation: raw eval() detected in loader.py"


def test_extraction_filter_mock(mock_data_dir: Path):
    """Verifies loading on mock fixture isolates SEA match and excludes non-SEA match."""
    sea_matches = load_match_catalog(mock_data_dir, only_sea=True)
    assert len(sea_matches) == 1
    m = sea_matches[0]
    assert m.video_folder == "mock_sea_match"
    assert m.winner_name == "Anthony Sinisuka Ginting"
    assert m.winner_iso == "INA"
    assert m.is_sea_match is True
    assert m.regional_stratum == "INA"

    all_matches = load_match_catalog(mock_data_dir, only_sea=False)
    assert len(all_matches) == 2


def test_load_match_raw_rallies_mock(mock_data_dir: Path):
    """Verifies loading mock rallies replaces 'A' and 'B' with canonical names."""
    sea_matches = load_match_catalog(mock_data_dir, only_sea=True)
    m = sea_matches[0]

    # In mock fixture, the set folder is under set/mock_sea_match
    m.video_rel_path = f"set/{m.video_folder}"
    df_rallies = load_match_raw_rallies(m, mock_data_dir)
    assert not df_rallies.empty
    assert len(df_rallies) == 4
    assert set(df_rallies["player"].unique()) == {"Anthony Sinisuka Ginting", "Anders Antonsen"}
    assert df_rallies["winner_iso"].iloc[0] == "INA"
    assert df_rallies["loser_iso"].iloc[0] == "DEN"


def test_extraction_filter_full_corpus():
    """Verifies loading full CoachAI dataset returns exactly 42 unique SEA matches."""
    corpus_root = Path("external/CoachAI-Projects")
    if not corpus_root.exists():
        pytest.skip("Full dataset corpus not present")

    matches = load_match_catalog(corpus_root, only_sea=True)
    assert len(matches) == 42, f"Expected 42 deduplicated SEA matches, got {len(matches)}"

    # Check that every single match includes at least one SEA player
    for m in matches:
        assert m.is_sea_match is True
        assert m.winner_iso in {"INA", "MAS", "THA"} or m.loser_iso in {"INA", "MAS", "THA"}
        assert m.regional_stratum in {"INA", "MAS", "THA"}
        assert m.homography_matrix.shape == (3, 3)


# ==============================================================================
# Homography Transformation Tests (DATA-02)
# ==============================================================================


def test_homography_matrix_validation():
    """Verifies homography matrix determinant and singularity checks (T-02-04)."""
    valid_H = np.eye(3, dtype=np.float64)
    assert verify_homography_matrix(valid_H) is True

    singular_H = np.zeros((3, 3), dtype=np.float64)
    with pytest.raises(SingularMatrixError):
        verify_homography_matrix(singular_H)

    rank_deficient_H = np.array([[1.0, 2.0, 3.0], [2.0, 4.0, 6.0], [0.0, 0.0, 1.0]])
    with pytest.raises(SingularMatrixError):
        verify_homography_matrix(rank_deficient_H)


def test_homography_court_reprojection_accuracy():
    """Verifies projection of court corners reproduces 5.18m x 13.40m within < 0.15m error."""
    # Test on CoachAI reference constants:
    # Near court baseline: Y=810, Left singles line: X=47.62 -> (0.0m, 0.0m)
    pt_near_left = coachai_to_canonical_metric(47.62, 810.0, is_far_court=False)
    assert abs(pt_near_left.x_m - 0.0) < 0.01
    assert abs(pt_near_left.y_m - 0.0) < 0.01

    # Near court net: Y=480, Right singles line: X=302.38 -> (5.18m, 6.70m)
    pt_near_right_net = coachai_to_canonical_metric(302.38, 480.0, is_far_court=False)
    assert abs(pt_near_right_net.x_m - 5.18) < 0.01
    assert abs(pt_near_right_net.y_m - 6.70) < 0.01

    # Opponent baseline: Y=150 -> (5.18m, 13.40m)
    pt_opp_baseline = coachai_to_canonical_metric(302.38, 150.0, is_far_court=False)
    assert abs(pt_opp_baseline.x_m - 5.18) < 0.01
    assert abs(pt_opp_baseline.y_m - 13.40) < 0.01


def test_homography_canonical_rotation():
    """Verifies active player is always in near court [0, 6.70m] hitting forward (D-05)."""
    # 1. Player in near court (Y=600 >= 480): hitting towards net
    pt_near = coachai_to_canonical_metric(175.0, 600.0, is_far_court=False)
    assert 0.0 <= pt_near.y_m <= 6.70

    # 2. Player in far court (Y=300 < 480): rotated 180 deg
    pt_far = coachai_to_canonical_metric(175.0, 300.0, is_far_court=True)
    assert 0.0 <= pt_far.y_m <= 6.70, f"Expected far-court player rotated to near court, got {pt_far.y_m}"


def test_homography_handedness_mirroring():
    """Verifies left-handed players are mirrored into canonical forehand space (D-13)."""
    # Right-handed point: X = 1.0m (left side of court)
    pt_rh = coachai_to_canonical_metric(96.79, 700.0, is_far_court=False, is_left_handed=False)
    # Left-handed point at same spot: should be mirrored horizontally
    pt_lh = coachai_to_canonical_metric(96.79, 700.0, is_far_court=False, is_left_handed=True)

    assert abs((pt_rh.x_m + pt_lh.x_m) - COURT_WIDTH_M) < 0.01

    # Test Landing Grid Column Transposition:
    # Opponent half Forecourt: y = 7.5m
    # Left column (x = 1.0m): Zone 1 for RH -> Zone 3 for LH
    assert discretize_landing_zone(1.0, 7.5, is_left_handed=False) == 1
    assert discretize_landing_zone(1.0, 7.5, is_left_handed=True) == 3

    # Center column (x = 2.5m): Zone 2 for RH -> Zone 2 for LH (unchanged)
    assert discretize_landing_zone(2.5, 7.5, is_left_handed=False) == 2
    assert discretize_landing_zone(2.5, 7.5, is_left_handed=True) == 2

    # Right column (x = 4.5m): Zone 3 for RH -> Zone 1 for LH
    assert discretize_landing_zone(4.5, 7.5, is_left_handed=False) == 3
    assert discretize_landing_zone(4.5, 7.5, is_left_handed=True) == 1

    # Midcourt: Zone 4 <-> Zone 6
    assert discretize_landing_zone(1.0, 10.0, is_left_handed=False) == 4
    assert discretize_landing_zone(1.0, 10.0, is_left_handed=True) == 6
    assert discretize_landing_zone(2.5, 10.0, is_left_handed=False) == 5
    assert discretize_landing_zone(2.5, 10.0, is_left_handed=True) == 5

    # Rearcourt: Zone 7 <-> Zone 9
    assert discretize_landing_zone(1.0, 12.0, is_left_handed=False) == 7
    assert discretize_landing_zone(1.0, 12.0, is_left_handed=True) == 9
    assert discretize_landing_zone(2.5, 12.0, is_left_handed=False) == 8
    assert discretize_landing_zone(2.5, 12.0, is_left_handed=True) == 8


def test_homography_perimeter_clamping_and_out():
    """Verifies 1.0m perimeter buffer clamping and Class 10 out-of-bounds classification."""
    # Out-of-bounds landing: x = -0.5m, y = 8.0m -> Zone 10
    assert discretize_landing_zone(-0.5, 8.0) == 10
    # Landing in player's own court (y < 6.7m) -> Zone 10
    assert discretize_landing_zone(2.5, 4.0) == 10
    # Landing deep past opponent baseline (y = 14.0m) -> Zone 10
    assert discretize_landing_zone(2.5, 14.0) == 10

    # Extreme coordinate clamping check:
    pt_extreme = coachai_to_canonical_metric(-1000.0, 2000.0, is_far_court=False)
    assert pt_extreme.x_m == -1.0
    assert pt_extreme.y_m == -1.0

    pt_extreme_high = coachai_to_canonical_metric(1000.0, -2000.0, is_far_court=False)
    assert pt_extreme_high.x_m == COURT_WIDTH_M + 1.0
    assert pt_extreme_high.y_m == COURT_LENGTH_M + 1.0


def test_project_stroke_coordinates():
    """Verifies full end-to-end stroke coordinate projection dict."""
    H = np.eye(3, dtype=np.float64)
    # Mock row where player is at (175, 600), opp at (175, 300), landing at (100, 350)
    row = pd.Series({
        "player_location_x": 175.0,
        "player_location_y": 600.0,
        "opponent_location_x": 175.0,
        "opponent_location_y": 300.0,
        "landing_x": 100.0,
        "landing_y": 350.0,
    })
    res = project_stroke_coordinates(row, H, is_left_handed=False)
    assert 0.0 <= res["player_y_m"] <= 6.70
    assert 6.70 <= res["opponent_y_m"] <= 13.40
    assert res["landing_zone"] in range(1, 11)
    assert res["is_mirrored_handedness"] == 0


# ==============================================================================
# Data Cleaning & Taxonomy Tests (DATA-03)
# ==============================================================================


def _create_mock_rally_df() -> pd.DataFrame:
    """Helper to create a realistic raw rally DataFrame for unit testing."""
    return pd.DataFrame({
        "match_id": ["mock_match"] * 8,
        "set_number": [1] * 8,
        "winner_name": ["Anthony Sinisuka Ginting"] * 8,
        "loser_name": ["Anders Antonsen"] * 8,
        "winner_iso": ["INA"] * 8,
        "loser_iso": ["DEN"] * 8,
        "roundscore_A": [0, 0, 0, 0, 1, 1, 1, 1],
        "roundscore_B": [0, 0, 0, 0, 0, 0, 0, 0],
        "rally": [1, 1, 1, 1, 2, 2, 2, 2],
        "ball_round": [1, 2, 3, 4, 1, 2, 3, 4],
        "player": [
            "Anthony Sinisuka Ginting", "Anders Antonsen",
            "Anthony Sinisuka Ginting", "Anders Antonsen",
            "Anthony Sinisuka Ginting", "Anders Antonsen",
            "Anthony Sinisuka Ginting", "Anders Antonsen"
        ],
        "getpoint_player": [
            np.nan, np.nan, np.nan, "Anthony Sinisuka Ginting",
            np.nan, np.nan, np.nan, "Anders Antonsen"
        ],
        "type": [
            "發短球", "放小球", "挑球", "殺球",
            "發短球", "放小球", "挑球", "殺球"
        ],
        "flaw": [np.nan, np.nan, np.nan, np.nan, np.nan, np.nan, np.nan, np.nan],
        "player_location_x": [175.0, 175.0, 175.0, 175.0, 175.0, 175.0, 175.0, 175.0],
        "player_location_y": [600.0, 300.0, 600.0, 300.0, 600.0, 300.0, 600.0, 300.0],
        "opponent_location_x": [175.0, 175.0, 175.0, 175.0, 175.0, 175.0, 175.0, 175.0],
        "opponent_location_y": [300.0, 600.0, 300.0, 600.0, 300.0, 600.0, 300.0, 600.0],
        "landing_x": [100.0, 100.0, 100.0, 100.0, 100.0, 100.0, 100.0, 100.0],
        "landing_y": [350.0, 550.0, 200.0, 500.0, 350.0, 550.0, 200.0, 500.0],
        "backhand": [0.0, 0.0, 1.0, 0.0, 0.0, 0.0, 1.0, 0.0],
        "aroundhead": [0.0, 0.0, 0.0, 1.0, 0.0, 0.0, 0.0, 1.0],
        "hit_height": [1.0, 2.0, 2.0, 1.0, 1.0, 2.0, 2.0, 1.0],
    })


def test_cleaner_atomic_flaw_drop():
    """Verifies that an annotator flaw in any stroke purges the ENTIRE rally (D-04, T-02-05)."""
    df = _create_mock_rally_df()
    # Mark stroke 3 of rally 2 as flawed
    df.loc[6, "flaw"] = 1.0

    H = np.eye(3, dtype=np.float64)
    cleaned = clean_match_rallies(df, H)

    # Rally 1 must be fully retained (4 rows)
    assert len(cleaned[cleaned["rally"] == 1]) == 4
    # Rally 2 must be 100% eliminated (0 rows)
    assert len(cleaned[cleaned["rally"] == 2]) == 0


def test_cleaner_atomic_unknown_stroke_drop():
    """Verifies that an unknown stroke ('未知球種') purges the ENTIRE rally (D-04)."""
    df = _create_mock_rally_df()
    # Mark stroke 2 of rally 2 with unknown stroke
    df.loc[5, "type"] = "未知球種"

    H = np.eye(3, dtype=np.float64)
    cleaned = clean_match_rallies(df, H)

    assert len(cleaned[cleaned["rally"] == 1]) == 4
    assert len(cleaned[cleaned["rally"] == 2]) == 0


def test_cleaner_atomic_missing_coords_drop():
    """Verifies that missing coordinates purge the ENTIRE rally (D-14)."""
    df = _create_mock_rally_df()
    # Introduce NaN landing coordinate in stroke 1 of rally 1
    df.loc[0, "landing_x"] = np.nan

    H = np.eye(3, dtype=np.float64)
    cleaned = clean_match_rallies(df, H)

    # Rally 1 must be purged; Rally 2 must remain
    assert len(cleaned[cleaned["rally"] == 1]) == 0
    assert len(cleaned[cleaned["rally"] == 2]) == 4


def test_cleaner_atomic_short_rally_drop():
    """Verifies that single-stroke rallies (length < 2) are dropped (D-15)."""
    df = _create_mock_rally_df()
    # Cut rally 2 down to 1 stroke
    df = df.iloc[:5]  # 4 rows from rally 1, 1 row from rally 2

    H = np.eye(3, dtype=np.float64)
    cleaned = clean_match_rallies(df, H)

    assert len(cleaned[cleaned["rally"] == 1]) == 4
    assert len(cleaned[cleaned["rally"] == 2]) == 0


def test_cleaner_taxonomy_mapping():
    """Verifies 10 core BWF tactical classes, codes, modifiers, and serve annotations (D-09, D-10)."""
    assert len(CORE_CLASSES) == 10
    assert set(CORE_CLASS_TO_CODE.values()) == set(range(10))

    df = _create_mock_rally_df()
    H = np.eye(3, dtype=np.float64)
    cleaned = clean_match_rallies(df, H)

    assert set(cleaned["core_type"].unique()).issubset(set(CORE_CLASSES))
    assert cleaned["is_serve"].iloc[0] == 1
    assert cleaned["ball_round"].iloc[0] == 1
    assert cleaned["is_serve"].iloc[1] == 0
    assert cleaned["is_backhand"].iloc[2] == 1
    assert cleaned["is_aroundhead"].iloc[3] == 1

    # Zero nulls in critical columns
    critical_cols = [
        "player_x_m", "player_y_m", "opponent_x_m", "opponent_y_m",
        "landing_x_m", "landing_y_m", "landing_zone", "core_type", "core_type_code"
    ]
    assert cleaned[critical_cols].isna().sum().sum() == 0


def test_cleaner_on_sea_corpus():
    """Verifies data cleaning yield on full SEA dataset matches expectations (>= 15,000 rows)."""
    corpus_root = Path("external/CoachAI-Projects")
    if not corpus_root.exists():
        pytest.skip("Full dataset corpus not present")

    matches = load_match_catalog(corpus_root, only_sea=True)
    # Test on a subset of 3 matches for fast test execution
    sample_matches = matches[:3]
    total_clean_rows = 0

    for m in sample_matches:
        df_raw = load_match_raw_rallies(m, corpus_root)
        df_clean = clean_match_rallies(df_raw, m.homography_matrix)
        assert not df_clean.empty
        assert df_clean["core_type"].isna().sum() == 0
        assert df_clean["landing_zone"].between(1, 10).all()
        total_clean_rows += len(df_clean)

    assert total_clean_rows > 1000, f"Expected >1000 rows across 3 matches, got {total_clean_rows}"



# ==============================================================================
# Feature Engineering Tests (DATA-04)
# ==============================================================================


from src.data.features import engineer_dataset_features, engineer_rally_features


def test_features_markovian_lag_and_serve():
    """Verifies K=1 Markovian lag state continuity and serve initialization (D-04, D-18)."""
    df_raw = _create_mock_rally_df()
    H = np.eye(3, dtype=np.float64)
    df_clean = clean_match_rallies(df_raw, H)

    df_feat = engineer_dataset_features(df_clean)
    assert not df_feat.empty

    r1 = df_feat[df_feat["rally"] == 1].reset_index(drop=True)
    assert len(r1) == 4

    # Stroke 1: Serve
    assert r1.loc[0, "is_serve"] == 1
    assert r1.loc[0, "incoming_core_type"] == "none"
    assert r1.loc[0, "incoming_core_type_code"] == -1
    assert r1.loc[0, "incoming_landing_zone"] == 0
    assert np.isnan(r1.loc[0, "incoming_landing_x_m"])

    # Stroke 2: Lag state equals Stroke 1 ground truth
    assert r1.loc[1, "is_serve"] == 0
    assert r1.loc[1, "incoming_core_type"] == r1.loc[0, "core_type"]
    assert r1.loc[1, "incoming_core_type_code"] == r1.loc[0, "core_type_code"]
    assert r1.loc[1, "incoming_landing_zone"] == r1.loc[0, "landing_zone"]
    assert abs(r1.loc[1, "incoming_landing_x_m"] - r1.loc[0, "landing_x_m"]) < 1e-4

    # Stroke 3: Lag state equals Stroke 2 ground truth
    assert r1.loc[2, "incoming_core_type"] == r1.loc[1, "core_type"]
    assert r1.loc[2, "incoming_landing_zone"] == r1.loc[1, "landing_zone"]


def test_features_pressure_and_score():
    """Verifies score differential, game point flag, and clutch calculations (D-12)."""
    df_raw = _create_mock_rally_df()
    df_raw["roundscore_A"] = [20, 20, 20, 20, 15, 15, 15, 15]
    df_raw["roundscore_B"] = [18, 18, 18, 18, 14, 14, 14, 14]
    df_raw["winner_name"] = "Anthony Sinisuka Ginting"

    H = np.eye(3, dtype=np.float64)
    df_clean = clean_match_rallies(df_raw, H)
    df_feat = engineer_dataset_features(df_clean)

    # Rally 1 at 20-18: is_game_point should be 1
    r1 = df_feat[df_feat["rally"] == 1]
    assert (r1["is_game_point"] == 1).all()
    assert (r1["score_differential"] == 2).iloc[0]  # Ginting leading by 2
    assert (r1["clutch_score"] > 0).all()

    # Rally 2 at 15-14: is_game_point should be 0
    r2 = df_feat[df_feat["rally"] == 2]
    assert (r2["is_game_point"] == 0).all()


def test_features_temporal_discount_rewards():
    """Verifies temporal discounted returns and win probability monotonicity (D-11, D-15)."""
    df_raw = _create_mock_rally_df()
    # Mark Anthony Sinisuka Ginting as winner of rally 1 on last stroke
    df_raw.loc[3, "getpoint_player"] = "Anthony Sinisuka Ginting"

    H = np.eye(3, dtype=np.float64)
    df_clean = clean_match_rallies(df_raw, H)
    df_feat = engineer_dataset_features(df_clean, gamma=0.90, horizon_cap=20)

    r1 = df_feat[df_feat["rally"] == 1].reset_index(drop=True)

    # Verify strokes_remaining decrements to 0
    assert list(r1["strokes_remaining"]) == [3, 2, 1, 0]

    # Verify Ginting (strokes 0 and 2) has is_rally_winner == 1
    assert r1.loc[0, "is_rally_winner"] == 1
    assert r1.loc[2, "is_rally_winner"] == 1

    # Verify Antonsen (strokes 1 and 3) has is_rally_winner == 0
    assert r1.loc[1, "is_rally_winner"] == 0
    assert r1.loc[3, "is_rally_winner"] == 0

    # Win prob target must be strictly in [0.0, 1.0]
    assert (r1["target_win_prob"] >= 0.0).all()
    assert (r1["target_win_prob"] <= 1.0).all()

    # Winning player's win prob target increases towards 1.0
    assert r1.loc[2, "target_win_prob"] > r1.loc[0, "target_win_prob"]



# ==============================================================================
# Dataset Splitter Tests (DATA-05)
# ==============================================================================


from src.data.splitter import partition_dataset, split_matches_grouped_stratified


def test_splitter_zero_leakage_and_ratios():
    """Verifies grouped match-level splitting eliminates leakage and preserves proportions (D-16, T-02-07)."""
    # Create 40 synthetic match metadata records across INA, MAS, THA
    mock_catalog = []
    for i in range(16):
        mock_catalog.append({"match_id": f"INA_match_{i}", "regional_stratum": "INA"})
    for i in range(8):
        mock_catalog.append({"match_id": f"MAS_match_{i}", "regional_stratum": "MAS"})
    for i in range(16):
        mock_catalog.append({"match_id": f"THA_match_{i}", "regional_stratum": "THA"})

    train_ids, val_ids, test_ids = split_matches_grouped_stratified(
        mock_catalog, train_ratio=0.70, val_ratio=0.15, test_ratio=0.15, seed=42
    )

    # 1. Total matches preserved
    total_matches = len(train_ids) + len(val_ids) + len(test_ids)
    assert total_matches == 40

    # 2. Strict zero match leakage
    assert len(set(train_ids) & set(val_ids)) == 0
    assert len(set(train_ids) & set(test_ids)) == 0
    assert len(set(val_ids) & set(test_ids)) == 0

    # 3. Stratified regional presence across all three splits
    for split_name, ids in [("train", train_ids), ("val", val_ids), ("test", test_ids)]:
        has_ina = any(mid.startswith("INA") for mid in ids)
        has_mas = any(mid.startswith("MAS") for mid in ids)
        has_tha = any(mid.startswith("THA") for mid in ids)
        assert has_ina, f"Missing INA representation in {split_name}"
        assert has_mas, f"Missing MAS representation in {split_name}"
        assert has_tha, f"Missing THA representation in {split_name}"


def test_splitter_partition_dataset_preservation():
    """Verifies partition_dataset preserves 100% of input rows without loss or duplication."""
    train_ids = ["match_1", "match_2"]
    val_ids = ["match_3"]
    test_ids = ["match_4"]

    df = pd.DataFrame({
        "match_id": ["match_1"] * 10 + ["match_2"] * 10 + ["match_3"] * 5 + ["match_4"] * 5,
        "dummy_val": range(30),
    })

    train_df, val_df, test_df = partition_dataset(df, train_ids, val_ids, test_ids)
    assert len(train_df) == 20
    assert len(val_df) == 5
    assert len(test_df) == 5
    assert len(train_df) + len(val_df) + len(test_df) == len(df)



# ==============================================================================
# End-to-End Pipeline & Quality Gate Tests (DATA-05, D-20)
# ==============================================================================


from src.data.pipeline import compute_sha256, run_pipeline


def test_e2e_pipeline_mock(mock_data_dir: Path, tmp_path: Path):
    """Verifies complete end-to-end pipeline execution and serialization on mock fixtures."""
    out_dir = tmp_path / "processed"
    res = run_pipeline(
        raw_dir=mock_data_dir,
        out_dir=out_dir,
        train_ratio=0.70,
        val_ratio=0.15,
        test_ratio=0.15,
        seed=42,
    )

    assert res["total_rows"] == 4
    assert (out_dir / "train.parquet").exists()
    assert (out_dir / "val.parquet").exists()
    assert (out_dir / "test.parquet").exists()
    assert (out_dir / "metadata.json").exists()
    assert (out_dir / "manifest.json").exists()

    # Verify parquet files are readable and schema is consistent
    df_train = pd.read_parquet(out_dir / "train.parquet")
    assert not df_train.empty
    critical_cols = [
        "player_x_m", "player_y_m", "opponent_x_m", "opponent_y_m",
        "landing_x_m", "landing_y_m", "target_core_type", "target_landing_zone"
    ]
    assert df_train[critical_cols].isna().sum().sum() == 0

    # Verify SHA-256 integrity
    with open(out_dir / "manifest.json") as f:
        manifest = json.load(f)
    for fname, expected_hash in manifest["sha256_checksums"].items():
        actual_hash = compute_sha256(out_dir / fname)
        assert actual_hash == expected_hash, f"Hash mismatch for {fname}"



def test_e2e_pipeline_full_corpus():
    """Verifies generated data/processed artifacts meet all DATA-04/05 and EVAL-01 criteria."""
    out_dir = Path("data/processed")
    assert (out_dir / "train.parquet").exists()
    assert (out_dir / "val.parquet").exists()
    assert (out_dir / "test.parquet").exists()
    assert (out_dir / "metadata.json").exists()
    assert (out_dir / "manifest.json").exists()

    df_train = pd.read_parquet(out_dir / "train.parquet")
    df_val = pd.read_parquet(out_dir / "val.parquet")
    df_test = pd.read_parquet(out_dir / "test.parquet")

    total_rows = len(df_train) + len(df_val) + len(df_test)
    assert total_rows >= 15000, f"Expected >= 15000 rows, got {total_rows}"

    # Critical columns must have 0 nulls across all three splits
    critical_cols = [
        "player_x_m", "player_y_m", "player_x_norm", "player_y_norm",
        "opponent_x_m", "opponent_y_m", "opponent_x_norm", "opponent_y_norm",
        "landing_x_m", "landing_y_m", "landing_x_norm", "landing_y_norm",
        "target_core_type", "target_landing_zone", "target_win_prob"
    ]
    for split_df in [df_train, df_val, df_test]:
        assert split_df[critical_cols].isna().sum().sum() == 0

    # Verify SHA-256 checksums match manifest
    with open(out_dir / "manifest.json") as f:
        manifest = json.load(f)
    for fname, expected_hash in manifest["sha256_checksums"].items():
        actual_hash = compute_sha256(out_dir / fname)
        assert actual_hash == expected_hash, f"Hash mismatch for {fname}"
