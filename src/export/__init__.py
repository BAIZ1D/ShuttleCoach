"""ONNX model export and policy metadata packaging for ShuttleCoach SEA."""

import os
from typing import Any

# Prevent macOS arm64 libomp conflict/deadlock between LightGBM and PyTorch
os.environ.setdefault("KMP_DUPLICATE_LIB_OK", "TRUE")
os.environ.setdefault("OMP_NUM_THREADS", "1")

import lightgbm as _lightgbm  # noqa: E402, F401

__all__ = [
    "export_all_models",
    "export_policy_config",
]


def __getattr__(name: str) -> Any:
    if name in __all__:
        from src.export import onnx_export

        return getattr(onnx_export, name)
    raise AttributeError(f"module {__name__!r} has no attribute {name!r}")
