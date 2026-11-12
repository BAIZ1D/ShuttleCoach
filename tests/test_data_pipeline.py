"""Integration and unit test suite for the badminton tactical data pipeline."""

import ast
from pathlib import Path
import pytest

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
