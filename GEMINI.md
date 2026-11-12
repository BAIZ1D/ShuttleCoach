<!-- GSD:project-start source:PROJECT.md -->
## Project

**ShuttleCoach SEA: AI Badminton Tactical Coaching PWA**

ShuttleCoach SEA is an accessible, mobile-first Progressive Web App (PWA) and lightweight machine learning coaching system designed for grassroots badminton players and school coaches in rural Southeast Asia (Indonesia, Malaysia, Thailand). Trained on human-annotated stroke-level tactical sequences of elite Southeast Asian champions from the ShuttleSet dataset, it predicts optimal shot choices and court landing zones to maximize rally win probability from any court situation, democratizing elite sports coaching (supporting UN SDG 4 and SDG 10).

**Core Value:** Deliver instant, high-accuracy tactical shot and landing zone recommendations that maximize point-winning probability directly on grassroots smartphones, functioning completely offline without expensive coaching staff or cloud computing overhead.

### Constraints

- **Compute / Hardware**: Must train and evaluate smoothly on Apple Silicon (MacBook M1, 8GB RAM, MPS acceleration) without out-of-memory errors.
- **Client Performance**: Inference in the PWA must execute under 50ms locally on mobile browsers using ONNX Runtime Web / WebAssembly.
- **Connectivity**: Primary tactical board and coaching advice must function 100% offline via Service Worker and local model assets.
- **Engineering Rigor**: Full software development lifecycle documentation with standard UML/Mermaid diagrams.
<!-- GSD:project-end -->

<!-- GSD:stack-start source:research/STACK.md -->
## Technology Stack

## Recommended Stack
### Core Technologies
| Technology | Version | Purpose | Why Recommended |
|------------|---------|---------|-----------------|
| **Python** | 3.12 | Data processing, feature engineering, and model training | Standard environment on Apple Silicon M1; compatible with PyTorch MPS and modern scientific Python libraries. |
| **LightGBM / PyTorch** | 4.3+ / 2.5+ (MPS) | Tactical prediction & win-probability estimation | Ultra-fast training on M1 (Apple Silicon MPS backend); LightGBM provides low latency tabular gradient boosting, while PyTorch enables lightweight sequence/MLP models. |
| **ONNX / ONNX Runtime Web** | 1.19+ | Client-side mobile in-browser inference | Executes quantized models locally in the user's mobile browser via WebAssembly (Wasm) and WebGL/WebGPU. Zero server cost, zero network latency, operates 100% offline. |
| **React + TypeScript + Vite** | React 18/19, Vite 6, TS 5 | PWA frontend framework | Fast build tool, strict typing for rally states and court geometry, lightweight bundle size (<200KB initial JS) suitable for rural 3G/4G connections. |
| **Tailwind CSS** | 3.4+ | Mobile-first UI styling | Responsive utility classes for touch-friendly interactive court boards, dark mode, and high-contrast outdoor court visibility. |
| **FastAPI** | 0.115+ | Dual-tier synchronization & future backend API | Asynchronous, lightweight Python API framework with native Pydantic validation for model distribution, telemetry sync, and roadmap endpoints. |
### Supporting Libraries
| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| **pandas & numpy** | 2.2+ / 1.26+ | ShuttleSet data parsing, cleaning, and matrix math | Computing homography transforms ($p_{real} = H \cdot p_{pixel}$), player trajectory normalization, and regional filtering. |
| **scikit-learn** | 1.5+ | Preprocessing, label encoding, cross-validation metrics | Categorical stroke encoding (18 classes), grid stratification, precision/recall, and log-loss evaluation. |
| **onnxruntime (Python)** | 1.19+ | Model validation and export pipeline | Validating model outputs match between PyTorch/LightGBM and the exported `.onnx` model before browser deployment. |
| **vite-plugin-pwa (Workbox)** | 0.20+ | PWA service worker and offline asset caching | Pre-caches HTML/CSS/JS and the quantized `.onnx` model weights in CacheStorage/IndexedDB for complete offline operation. |
| **Lucide React** | Latest | Lightweight icons | UI indicators for badminton equipment, direction arrows, tactical badges, and network status. |
### Development Tools & Runtimes
| Tool | Purpose | Notes |
|------|---------|-------|
| **uv** | Ultra-fast Python package & environment manager | Installed at `/opt/homebrew/bin/uv`; replaces standard pip/venv with instant resolution. |
| **Node.js & pnpm / npm** | Frontend package management and bundling | Running Node v24 (fnm); fast bundle compilation. |
| **pytest & vitest** | Python pipeline tests and Frontend unit tests | Automated testing for homography math, stroke encodings, court coordinate mappings, and UI components. |
## Installation
### Python Environment (ML Pipeline & Backend)
# Using uv for virtualenv creation and package management
# Core data & ML dependencies
# Testing & utilities
### Frontend Environment (PWA)
# Frontend setup with Vite, React, TypeScript, Tailwind, and ONNX Runtime Web
<!-- GSD:stack-end -->

<!-- GSD:conventions-start source:CONVENTIONS.md -->
## Conventions

Conventions not yet established. Will populate as patterns emerge during development.
<!-- GSD:conventions-end -->

<!-- GSD:architecture-start source:ARCHITECTURE.md -->
## Architecture

Architecture not yet mapped. Follow existing patterns found in the codebase.
<!-- GSD:architecture-end -->

<!-- GSD:skills-start source:skills/ -->
## Project Skills

No project skills found. Add skills to any of: `.claude/skills/`, `.agents/skills/`, `.cursor/skills/`, `.github/skills/`, or `.codex/skills/` with a `SKILL.md` index file.
<!-- GSD:skills-end -->

<!-- GSD:workflow-start source:GSD defaults -->
## GSD Workflow Enforcement

Before using Edit, Write, or other file-changing tools, start work through a GSD command so planning artifacts and execution context stay in sync.

Use these entry points:
- `/gsd-quick` for small fixes, doc updates, and ad-hoc tasks
- `/gsd-debug` for investigation and bug fixing
- `/gsd-execute-phase` for planned phase work

Do not make direct repo edits outside a GSD workflow unless the user explicitly asks to bypass it.
<!-- GSD:workflow-end -->



<!-- GSD:profile-start -->
## Developer Profile

> Profile not yet configured. Run `/gsd-profile-user` to generate your developer profile.
> This section is managed by `generate-claude-profile` -- do not edit manually.
<!-- GSD:profile-end -->
