# Phase 4: Model Optimization & ONNX Export - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md — this log preserves the alternatives considered.

**Date:** 2026-11-13
**Phase:** 4-Model Optimization & ONNX Export
**Areas discussed:** Quantization & Parity Gate, ONNX Web / Wasm Compatibility, Artifact Layout & Versioning, Parity Test Harness Scope

---

## Quantization & Parity Gate

| Option | Description | Selected |
|--------|-------------|----------|
| Dual-gate: FP32 ONNX ±1e-4 parity + INT8 dynamic quantization on LandingMLP (Recommended) | Verify ±1e-4 on FP32 ONNX, then INT8 quantize LandingMLP | |
| INT8 everywhere possible with relaxed ±1e-2 parity | Quantize LandingMLP to INT8 and only test ±1e-4 on LightGBM | |
| FP32 ONNX only if total size <= 10 MB | Skip INT8 quantization if exported FP32 ONNX bundle is already <= 10 MB, keeping ±1e-4 parity across all 3 models | ✓ |

**User's choice:** FP32 ONNX only if total size <= 10 MB — Skip INT8 quantization if exported FP32 ONNX bundle is already well under 10 MB, keeping ±1e-4 parity across all 3 models.
**Notes:** User also requested and received a full Phase 3 verification & re-tuning pass before proceeding (`LandingMLP` upgraded to 2-block Residual MLP, reducing held-out test distance error by 10cm to 1.5393m, with visual court report generated).

| Option | Description | Selected |
|--------|-------------|----------|
| Strict ±1e-4 max absolute error across all outputs (Recommended) | Assert max |python - onnx| <= 1e-4 | |
| Mean <= 1e-5 + Top-1/Top-3 agreement 100% | Allow rare float32 tree-threshold tie-breaks | |
| You decide | Let the export pipeline enforce the strictest tolerance that passes deterministically on test.parquet | ✓ |

**User's choice:** You decide.

---

## ONNX Web / Wasm Compatibility

| Option | Description | Selected |
|--------|-------------|----------|
| Export zipmap=False + Opset 17 (Recommended) | Flat (N, 10) float32 tensor and opset 17 | |
| Opset 18+ with default LightGBM converter | Latest opset without pinning | |
| You decide | Let the export pipeline choose the highest opset verified to load cleanly in onnxruntime | ✓ |

**User's choice:** You decide.

| Option | Description | Selected |
|--------|-------------|----------|
| Export policy_config.json alongside .onnx models (Recommended) | Serialize CORE_CLASSES, ISO_MAP, _REGIONAL_BOOSTS, TACTICAL_COACHING_MATRIX (en/id/ms/th), and court/snapping constants | ✓ |
| ONNX graphs only | Keep coaching matrix and regional priors inside Phase 5/6 TypeScript code manually | |

**User's choice:** Export policy_config.json alongside .onnx models (Recommended).

---

## Artifact Layout & Versioning

| Option | Description | Selected |
|--------|-------------|----------|
| models/onnx/ with versioned manifest.json (Recommended) | Store .onnx files, policy_config.json, and manifest.json in models/onnx/ | ✓ |
| Flat inside models/ | Place .onnx files directly alongside .txt and .pt files in models/ | |

**User's choice:** models/onnx/ with versioned manifest.json (Recommended).

---

## Parity Test Harness Scope

| Option | Description | Selected |
|--------|-------------|----------|
| Full test.parquet (3,253 rows) + edge cases + size & latency gates (Recommended) | Verify parity on all 3,253 held-out strokes, edge cases, Top-3 policy agreement, <=10 MB bundle size, and CPU latency | ✓ |
| Fast 200-row sample + size gate only | Keep pytest under 1 second by sampling 200 test rows | |

**User's choice:** Full test.parquet (3,253 rows) + edge cases + size & latency gates (Recommended).

---

## the agent's Discretion

- Highest ONNX opset verified to load cleanly in `onnxruntime` and `onnxruntime-web` (with `zipmap=False` for flat `float32` LightGBM outputs).
- Strictest deterministic `float64` vs `float32` tolerance on `test.parquet`.
- Python export module/package structure (`src/export/` or `src/models/export.py`).

## Deferred Ideas

None.
