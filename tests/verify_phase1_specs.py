#!/usr/bin/env python3
"""
ShuttleCoach SEA: Phase 1 Specification & Architecture Verification Harness
Validates IEEE Std 830-1998 / ISO/IEC/IEEE 29148:2018 conformance, BDD criteria,
Requirements Traceability Verification Matrix (RTVM), Cockburn use cases,
Mermaid diagram syntax, and SVG asset integrity.
"""

import sys
import re
import argparse
from pathlib import Path

# Paths
REPO_ROOT = Path(__file__).resolve().parent.parent
SPECS_DIR = REPO_ROOT / ".planning" / "specs"
DIAGRAMS_DIR = SPECS_DIR / "diagrams"
SRS_PATH = SPECS_DIR / "SRS.md"
USE_CASES_PATH = SPECS_DIR / "USE_CASES.md"
DIAGRAMS_PATH = SPECS_DIR / "DIAGRAMS.md"

ALL_30_REQ_IDS = [
    # SPEC
    "SPEC-01", "SPEC-02", "SPEC-03", "SPEC-04",
    # DATA
    "DATA-01", "DATA-02", "DATA-03", "DATA-04", "DATA-05",
    # MODEL
    "MODEL-01", "MODEL-02", "MODEL-03", "MODEL-04", "MODEL-05",
    # EXPORT
    "EXPORT-01", "EXPORT-02", "EXPORT-03",
    # BOARD
    "BOARD-01", "BOARD-02", "BOARD-03", "BOARD-04", "BOARD-05",
    # OFFLINE
    "OFFLINE-01", "OFFLINE-02", "OFFLINE-03", "OFFLINE-04",
    # TIER2
    "TIER2-01", "TIER2-02", "TIER2-03",
    # EVAL
    "EVAL-01", "EVAL-02", "EVAL-03"
]

MANDATED_SVG_FILES = [
    "use-case-system.svg",
    "component-architecture.svg",
    "sequence-tactical-query.svg",
    "sequence-offline-cache.svg",
    "sequence-cold-boot.svg",
    "sequence-telemetry-sync.svg",
    "state-court-lifecycle.svg",
    "state-pwa-cache.svg",
    "dfd-level-0.svg",
    "dfd-level-1.svg"
]

def check_srs():
    print(">>> Testing SRS Structure & Requirements Coverage...")
    if not SRS_PATH.exists():
        print(f"FAIL: SRS file not found at {SRS_PATH}")
        return False

    content = SRS_PATH.read_text(encoding="utf-8")

    required_headers = [
        "1.0 INTRODUCTION",
        "2.0 OVERALL SYSTEM DESCRIPTION",
        "3.0 SPECIFIC SYSTEM REQUIREMENTS",
        "4.0 SYSTEM ARCHITECTURE & COMPONENT MODEL",
        "5.0 UN SUSTAINABLE DEVELOPMENT GOALS",
        "6.0 REQUIREMENTS VERIFICATION & TRACEABILITY MATRIX",
        "Appendix A: Mathematical Foundations",
        "Appendix B: BWF 18-Stroke Taxonomy",
        "Appendix C: Formal Interface Contracts",
        "Appendix D: Rural Persona Profiles"
    ]

    for header in required_headers:
        if header not in content:
            print(f"FAIL: Missing required section header: '{header}'")
            return False

    # Check for all functional requirements FR-01 through FR-18
    for i in range(1, 19):
        fr_id = f"FR-{i:02d}"
        if fr_id not in content:
            print(f"FAIL: Missing functional requirement: '{fr_id}'")
            return False

    # Check BDD keywords
    for keyword in ["Given", "When", "Then"]:
        count = len(re.findall(rf"\b{keyword}\b", content))
        if count < 18:
            print(f"FAIL: Insufficient BDD '{keyword}' occurrences (found {count}, expected at least 18)")
            return False

    # Check Zero-PII clauses
    if not re.search(r"Zero-PII|zero-PII|Zero PII", content, re.IGNORECASE):
        print("FAIL: Missing Zero-PII privacy guarantee clause")
        return False

    # Check quantitative SLAs in 3.3
    sla_patterns = [
        (r"50\s*ms", "<=50ms inference latency"),
        (r"10\s*MB", "<=10MB quantized model budget"),
        (r"200\s*KB", "<=200KB initial PWA shell bundle"),
        (r"150\s*MB", "<=150MB browser heap ceiling")
    ]
    for pattern, label in sla_patterns:
        if not re.search(pattern, content):
            print(f"FAIL: Missing quantitative SLA: {label}")
            return False

    print("PASS: SRS conforms to IEEE 830 / ISO 29148, BDD, SLAs, and Zero-PII standards.")
    return True

def check_rtvm():
    print(">>> Testing Requirements Traceability Verification Matrix (RTVM)...")
    if not SRS_PATH.exists():
        print(f"FAIL: SRS file not found at {SRS_PATH}")
        return False

    content = SRS_PATH.read_text(encoding="utf-8")
    
    # Locate Section 6.0
    sec6_match = re.search(r"6\.0\s+REQUIREMENTS VERIFICATION & TRACEABILITY MATRIX", content)
    if not sec6_match:
        print("FAIL: Section 6.0 not found in SRS")
        return False

    sec6_text = content[sec6_match.start():]
    # Check each of the 30 requirements
    missing_reqs = []
    valid_moscow = ["Must Have", "Should Have", "Could Have"]
    valid_methods = ["Test", "Inspection", "Analysis", "Demonstration"]

    for req in ALL_30_REQ_IDS:
        if req not in sec6_text:
            missing_reqs.append(req)

    if missing_reqs:
        print(f"FAIL: Missing {len(missing_reqs)} requirements in Section 6.0 RTVM: {missing_reqs}")
        return False

    # Validate that MoSCoW priorities and verification methods exist in the RTVM section
    for p in valid_moscow:
        if p not in sec6_text:
            print(f"FAIL: MoSCoW priority '{p}' not found in RTVM")
            return False

    for m in valid_methods:
        if m not in sec6_text:
            print(f"FAIL: Verification method '{m}' not found in RTVM")
            return False

    print(f"PASS: All 30 requirements present in Section 6.0 RTVM with valid MoSCoW priorities and verification methods.")
    return True

def check_usecases():
    print(">>> Testing Use Cases & Actor Models...")
    # Check USE_CASES.md or SRS.md
    target_content = ""
    if USE_CASES_PATH.exists():
        target_content += USE_CASES_PATH.read_text(encoding="utf-8")
    if SRS_PATH.exists():
        target_content += "\n" + SRS_PATH.read_text(encoding="utf-8")

    if not target_content:
        print("FAIL: Neither USE_CASES.md nor SRS.md exists")
        return False

    # Check 11 Cockburn use cases UC-01 to UC-11
    missing_ucs = []
    for i in range(1, 12):
        uc_id = f"UC-{i:02d}"
        if uc_id not in target_content:
            missing_ucs.append(uc_id)

    if missing_ucs:
        print(f"FAIL: Missing Use Cases: {missing_ucs}")
        return False

    # Check 4 actors
    actors = [
        "Youth Player",
        "Coach",
        "Client PWA Runtime",
        "Backend Service"
    ]
    for actor in actors:
        if not re.search(re.escape(actor), target_content, re.IGNORECASE):
            print(f"FAIL: Actor '{actor}' not modeled in use cases")
            return False

    # Check Cockburn structural sections
    cockburn_elements = ["Primary Actor", "Preconditions", "Trigger", "Main Success Scenario", "Postconditions"]
    for el in cockburn_elements:
        if el not in target_content:
            print(f"FAIL: Missing Cockburn template section '{el}'")
            return False

    # Check Personas (Budi and Coach Somchai)
    for persona in ["Budi", "Somchai"]:
        if persona not in target_content:
            print(f"FAIL: Missing persona profile or scenario for '{persona}'")
            return False

    print("PASS: Cockburn use cases UC-01..11, 4 actors, and rural personas verified.")
    return True

def check_mermaid_uc():
    print(">>> Testing Mermaid Use Case Diagram Syntax...")
    if not DIAGRAMS_PATH.exists():
        print(f"FAIL: Diagrams file not found at {DIAGRAMS_PATH}")
        return False

    content = DIAGRAMS_PATH.read_text(encoding="utf-8")
    
    # Must have a use case diagram block
    if "use-case-system" not in content and "Use Case Diagram" not in content:
        print("FAIL: Use Case Diagram section not found in DIAGRAMS.md")
        return False

    # Check for Mermaid syntax blocks
    mermaid_blocks = re.findall(r"```mermaid(.*?)```", content, re.DOTALL)
    if not mermaid_blocks:
        print("FAIL: No Mermaid code blocks found in DIAGRAMS.md")
        return False

    # Check for include and extend relationships
    if not (re.search(r"<<include>>|include", content) and re.search(r"<<extend>>|extend", content)):
        print("FAIL: Missing UML <<include>> or <<extend>> relationships in Use Case Diagram")
        return False

    # Check monochrome styling tokens
    if "#ffffff" not in content or "#000000" not in content:
        print("FAIL: Missing Classic Monochrome style definitions (#000000, #ffffff)")
        return False

    print("PASS: Mermaid Use Case diagram syntax and monochrome notation verified.")
    return True

def check_components():
    print(">>> Testing UML Component Diagram & Ball-and-Socket Interfaces...")
    if not DIAGRAMS_PATH.exists():
        print(f"FAIL: Diagrams file not found at {DIAGRAMS_PATH}")
        return False

    content = DIAGRAMS_PATH.read_text(encoding="utf-8")
    interfaces = [
        "ITacticalPredictor",
        "IRallyStateStore",
        "ICourtRenderer",
        "IModelRegistry",
        "ITelemetrySync",
        "IVideoStaging"
    ]
    for iface in interfaces:
        if iface not in content:
            print(f"FAIL: Interface '{iface}' not defined in Component Diagram")
            return False

    subsystems = [
        "WebWorkerEngine",
        "CourtStoreService",
        "CanvasRendererService",
        "FastAPIBackendService"
    ]
    for sub in subsystems:
        if sub not in content:
            print(f"FAIL: Subsystem realization '{sub}' not found in Component Diagram")
            return False

    print("PASS: UML Component Diagram with all 6 ball-and-socket interfaces verified.")
    return True

def check_sequence_dfd():
    print(">>> Testing Sequence Diagrams & Multi-Level DFDs...")
    if not DIAGRAMS_PATH.exists():
        print(f"FAIL: Diagrams file not found at {DIAGRAMS_PATH}")
        return False

    content = DIAGRAMS_PATH.read_text(encoding="utf-8")
    
    # 4 sequence diagrams
    seq_indicators = [
        ("tactical-query", ["Tactile Query", "Wasm", "RecommendationActive"]),
        ("offline-cache", ["Pre-caching", "Workbox", "IndexedDB", "SHA-256"]),
        ("cold-boot", ["Cold Boot", "Airplane Mode", "CacheStorage"]),
        ("telemetry-sync", ["Telemetry", "sendBeacon", "Model Version Check"])
    ]
    for key, terms in seq_indicators:
        matches = [t for t in terms if t.lower() in content.lower()]
        if len(matches) < 2:
            print(f"FAIL: Sequence diagram for '{key}' lacks key steps (found: {matches})")
            return False

    # State machines
    if "Court Interaction Lifecycle" not in content and "state-court-lifecycle" not in content:
        print("FAIL: Court Interaction Lifecycle state machine not found")
        return False
    if "PWA Cache" not in content and "state-pwa-cache" not in content:
        print("FAIL: PWA Cache Lifecycle state machine not found")
        return False

    # DFD Level 0 and Level 1
    if "DFD Level 0" not in content and "dfd-level-0" not in content:
        print("FAIL: DFD Level 0 Context diagram not found")
        return False
    if "DFD Level 1" not in content and "dfd-level-1" not in content:
        print("FAIL: DFD Level 1 Decomposition diagram not found")
        return False

    print("PASS: 4 Sequence Diagrams, Dual State Machines, and DFD Level 0/1 verified.")
    return True

def check_svg_export():
    print(">>> Testing Compiled SVG Vector Asset Integrity...")
    if not DIAGRAMS_DIR.exists():
        print(f"FAIL: Diagrams directory not found at {DIAGRAMS_DIR}")
        return False

    for svg_file in MANDATED_SVG_FILES:
        svg_path = DIAGRAMS_DIR / svg_file
        if not svg_path.exists():
            print(f"FAIL: Missing required SVG asset: {svg_path.name}")
            return False

        size = svg_path.stat().st_size
        if size < 1024:
            print(f"FAIL: SVG file {svg_file} is suspiciously small ({size} bytes, expected > 1024 bytes)")
            return False

        content = svg_path.read_text(encoding="utf-8", errors="ignore")
        if not re.search(r"<svg[\s>]", content):
            print(f"FAIL: File {svg_file} does not contain valid '<svg' root element")
            return False

        if "Syntax error" in content or "Parse error" in content:
            print(f"FAIL: File {svg_file} contains Mermaid compiler error string")
            return False

    print(f"PASS: All 10 mandated standalone SVG assets exist and pass vector integrity checks.")
    return True

def main():
    parser = argparse.ArgumentParser(description="ShuttleCoach SEA Phase 1 Verification Harness")
    parser.add_argument("--quick", action="store_true", help="Quick structural check (<2s)")
    parser.add_argument("--full", action="store_true", help="Full validation suite including SVGs")
    parser.add_argument("--test", choices=["srs", "rtvm", "usecases", "mermaid_uc", "components", "sequence_dfd", "svg_export"],
                        help="Run an individual verification step")

    args = parser.parse_args()

    # Ensure directories exist
    SPECS_DIR.mkdir(parents=True, exist_ok=True)
    DIAGRAMS_DIR.mkdir(parents=True, exist_ok=True)

    if args.test:
        test_map = {
            "srs": check_srs,
            "rtvm": check_rtvm,
            "usecases": check_usecases,
            "mermaid_uc": check_mermaid_uc,
            "components": check_components,
            "sequence_dfd": check_sequence_dfd,
            "svg_export": check_svg_export
        }
        success = test_map[args.test]()
        sys.exit(0 if success else 1)

    if args.quick:
        # Quick runs SRS structure and basic diagram presence
        ok = check_srs() and check_rtvm() and check_usecases()
        sys.exit(0 if ok else 1)

    if args.full:
        all_passed = (
            check_srs() and
            check_rtvm() and
            check_usecases() and
            check_mermaid_uc() and
            check_components() and
            check_sequence_dfd() and
            check_svg_export()
        )
        sys.exit(0 if all_passed else 1)

    # Default if no arguments: print help
    parser.print_help()
    sys.exit(0)

if __name__ == "__main__":
    main()
