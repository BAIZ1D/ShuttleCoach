---
phase: 01-software-engineering-specification-architecture-diagrams
plan: 01
subsystem: specs
tags:
  - srs
  - ieee830
  - iso29148
  - bdd
  - rtvm
  - homography
  - bwf-strokes
requires: []
provides:
  - ".planning/specs/SRS.md"
  - "tests/verify_phase1_specs.py"
affects:
  - "01-02-PLAN.md"
  - "01-03-PLAN.md"
tech-stack:
  added:
    - "Python 3.12+ unittest/argparse test harness"
  patterns:
    - "IEEE Std 830-1998 and ISO/IEC/IEEE 29148:2018 hybrid requirements engineering"
    - "BDD Given/When/Then acceptance criteria embedded in functional requirements"
    - "Zero-PII local-first privacy-by-design architecture"
    - "Requirements Traceability Verification Matrix (RTVM) indexing all 30 system requirements"
key-files:
  created:
    - ".planning/specs/SRS.md"
    - "tests/verify_phase1_specs.py"
  modified: []
key-decisions:
  - "Adopted hybrid IEEE 830 / ISO 29148 structure enhanced with BDD Given/When/Then acceptance criteria for all 18 functional requirements."
  - "Codified Zero-PII privacy guarantee with no mandatory accounts, anonymous opt-in telemetry capped at 50 events, and zero persistent user identifiers."
  - "Formulated temporal discount decay win probability with gamma in [0.85, 0.90] to assign credit to decisive shots without binary distortion."
  - "Standardized 4 coordinate frames (Camera Pixel, Metric Court, Normalized ML, Scalable SVG) and the planar homography projective transformation equation."
  - "Mapped all 18 BWF stroke categories across 5 languages (English, Chinese, Indonesian, Malay, Thai) with tactical intention clusters."
requirements-completed:
  - SPEC-01
duration: "5 min"
completed: "2026-11-12T10:27:00Z"
---

# Phase 01 Plan 01: Author Software Requirements Specification (SRS) & Domain Appendices Summary

Monolithic Master Software Requirements Specification (`.planning/specs/SRS.md`) authored for ShuttleCoach SEA by harmonizing IEEE Std 830-1998 and ISO/IEC/IEEE 29148:2018 standards with BDD Given/When/Then acceptance criteria, full RTVM coverage across all 30 project requirements, and four foundational domain appendices. Automated Phase 1 verification harness established at `tests/verify_phase1_specs.py`.

## Execution Highlights

1. **Test Verification Harness (`tests/verify_phase1_specs.py`)**:
   - Implemented an automated CLI test runner with `--quick`, `--full`, and target-specific `--test` flags (`srs`, `rtvm`, `usecases`, `mermaid_uc`, `components`, `sequence_dfd`, `svg_export`).
   - Verified non-tautological operation by asserting failure prior to SRS generation.

2. **Master Software Requirements Specification (`.planning/specs/SRS.md`)**:
   - **Chapters 1.0 - 3.0**: Defined project scope, four interacting system actors, entry-level hardware ceilings (<=4GB RAM, Android 10+), and 18 functional requirements (FR-01 through FR-18) each with BDD Given/When/Then acceptance criteria.
   - **Quantitative SLAs**: Formally codified sub-50ms Wasm inference latency, <=10MB INT8 ONNX model size, <=200KB initial PWA shell, <=150MB browser heap, 60fps touch interaction, and 100% offline cold boot in Airplane Mode.
   - **Chapters 4.0 - 6.0**: Formalized multi-tier architectural topology, UN SDG 4 (Quality Physical Education) and SDG 10 (Reduced Inequalities) impact frameworks, and the full Requirements Traceability Verification Matrix (RTVM) indexing all 30 requirements across all 8 development phases with MoSCoW priorities and verification methods.
   - **Domain Appendices**:
     - *Appendix A*: BWF singles court metric dimensions ($13.40\text{ m} \times 5.18\text{ m}$), 4 coordinate frames, planar homography transformation ($p_{real} = \frac{1}{w} H p_{pixel}$), 9-zone tactical grid centroid table, and temporal discount decay win probability formula ($V(s_t, a_t) = \mathbb{E}[\gamma^{(T-t)} R_T]$, $\gamma \in [0.85, 0.90]$).
     - *Appendix B*: Complete 18 BWF stroke taxonomy with Chinese source, English standard, Indonesian, Malay, and Thai translations, and tactical cluster groupings.
     - *Appendix C*: TypeScript AST client interfaces and Python Pydantic v2 schemas.
     - *Appendix D*: Rural pedagogical personas ("Student Budi" and "Coach Somchai") addressing field realities: <10ms shared device drill reset, high-contrast outdoor sunlight readability, and in-memory multilingual locale switching.

## Deviations from Plan

None - plan executed exactly as written.

## Verification

- `python3 tests/verify_phase1_specs.py --test srs` -> PASS
- `python3 tests/verify_phase1_specs.py --test rtvm` -> PASS

## Self-Check: PASSED
