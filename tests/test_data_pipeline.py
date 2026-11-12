"""Integration and unit test suite for the badminton tactical data pipeline."""

from pathlib import Path
import pytest


@pytest.fixture
def mock_data_dir() -> Path:
    return Path("tests/fixtures/mock_match")


def test_roster():
    """Placeholder for roster tests."""
    pass


def test_extraction_filter():
    """Placeholder for extraction filter tests."""
    pass
