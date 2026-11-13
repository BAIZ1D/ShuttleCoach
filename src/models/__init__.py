"""Tactical ML models package for ShuttleCoach SEA."""

import os

# Prevent macOS arm64 libomp conflict/deadlock between LightGBM and PyTorch
os.environ.setdefault("KMP_DUPLICATE_LIB_OK", "TRUE")
os.environ.setdefault("OMP_NUM_THREADS", "1")

import lightgbm as _lightgbm  # noqa: E402, F401
