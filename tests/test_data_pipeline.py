"""Integration and unit test suite for the badminton tactical data pipeline."""

from pathlib import Path
import pytest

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


def test_extraction_filter():
    """Placeholder for extraction filter tests."""
    pass
