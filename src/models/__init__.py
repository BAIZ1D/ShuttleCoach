"""Tactical ML models package for ShuttleCoach SEA."""

# Pre-load LightGBM before PyTorch to avoid macOS arm64 libomp conflict
import lightgbm as _lightgbm  # noqa: F401
