# Stack Research: ShuttleCoach SEA

**Domain:** Sports AI, Badminton Tactical Modeling & Mobile-First Progressive Web Application  
**Researched:** 2026-11-12  
**Confidence:** HIGH (Verified against ShuttleSet dataset, CoachAI benchmarks, Apple Silicon M1 benchmarks, and ONNX Runtime Web capabilities)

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

```bash
# Using uv for virtualenv creation and package management
uv venv .venv
source .venv/bin/activate

# Core data & ML dependencies
uv pip install numpy pandas scikit-learn lightgbm torch torchvision onnx onnxruntime fastapi uvicorn pydantic

# Testing & utilities
uv pip install pytest pytest-asyncio
```

### Frontend Environment (PWA)

```bash
# Frontend setup with Vite, React, TypeScript, Tailwind, and ONNX Runtime Web
npm create vite@latest frontend -- --template react-ts
cd frontend
npm install onnxruntime-web lucide-react clsx tailwind-merge
npm install -D tailwindcss postcss autoprefixer vite-plugin-pwa vitest
npx tailwindcss init -p
```

---
*Research verified against ShuttleSet official specification and CoachAI baseline architectures.*
