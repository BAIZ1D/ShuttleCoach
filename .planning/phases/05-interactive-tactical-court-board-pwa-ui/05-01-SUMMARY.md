---
phase: 05-interactive-tactical-court-board-pwa-ui
plan: 01
subsystem: ui
tags: [vite, react, typescript, tailwind, vitest, svg, bwf-court, geometry]
requires:
  - phase: 04-model-optimization-onnx-export
    provides: models/onnx/policy_config.json single source of truth
provides:
  - frontend/ Vite 6 + React 19 + TypeScript + Tailwind CSS 3.4 + Vitest 3.2 PWA scaffold
  - TypeScript tactical contracts mirroring src/models/schema.py and ITacticalPredictor
  - Deterministic courtGeometry.ts projection, clamping, half-court invariance, and 9-zone discretization
  - CourtCanvas.tsx BWF singles SVG court with faint doubles tramlines, 3x3 far-court grid, and green/dark themes
  - 100dvh zero-overflow mobile shell in App.tsx (73,257 bytes gzipped)
affects: [05-02, 05-03, 06-offline-wasm-inference]
tech-stack:
  added: [react@19.1.0, react-dom@19.1.0, lucide-react@0.511.0, vite@6.4.6, "@vitejs/plugin-react@4.3.4", typescript@5.7.3, tailwindcss@3.4.17, vitest@3.2.7, "@testing-library/react@16.3.0", "@testing-library/jest-dom@6.6.3", jsdom@25.0.1]
  patterns: [svg-xMidYMid-meet-projection, single-source-of-truth-policy-json, tdd-red-green]
key-files:
  created:
    - frontend/.gitignore
    - frontend/package.json
    - frontend/package-lock.json
    - frontend/tsconfig.json
    - frontend/vite.config.ts
    - frontend/tailwind.config.js
    - frontend/postcss.config.js
    - frontend/index.html
    - frontend/src/index.css
    - frontend/src/main.tsx
    - frontend/src/test/setup.ts
    - frontend/src/types/tactical.ts
    - frontend/src/config/policyConfig.ts
    - frontend/src/utils/courtGeometry.ts
    - frontend/src/utils/courtGeometry.test.ts
    - frontend/src/components/CourtCanvas.tsx
    - frontend/src/components/CourtCanvas.test.tsx
    - frontend/src/App.tsx
  modified: []
decisions:
  - "Import models/onnx/policy_config.json directly in frontend/src/config/policyConfig.ts via Vite server.fs.allow: ['..'] to preserve a single source of truth across Python and TypeScript"
  - "Use getBoundingClientRect() + xMidYMid meet aspect-ratio math in svgToMeters instead of getScreenCTM() for deterministic jsdom/mobile pointer projection"
  - "Added frontend/.gitignore for node_modules/ and dist/ so production build artifacts remain untracked"
metrics:
  duration: ~4m
  completed: 2026-11-17
---

# Phase 05 Plan 01: Frontend PWA Scaffold & BWF Court Canvas Summary

**Scaffolded the `frontend/` Vite 6 + React 19 + TypeScript + Tailwind CSS 3.4 PWA, shared `ITacticalPredictor` contracts, deterministic `courtGeometry.ts` utilities, and dual-theme `CourtCanvas` BWF singles SVG shell at 73,257 bytes gzipped.**

## Performance

- **Duration:** ~4 minutes
- **Tasks:** 2 auto tasks (Task 0 Package Legitimacy Gate pre-approved by user)
- **Files created:** 18

## Accomplishments

- Initialized `frontend/` with Vite 6, React 19, TypeScript strict mode, Tailwind CSS 3.4, `lucide-react`, and Vitest 3.2 + React Testing Library + `jsdom`.
- Created `frontend/src/types/tactical.ts` mirroring `src/models/schema.py` (`TacticalQuery`, `CandidateRecommendation`, `TacticalRecommendation`, `ITacticalPredictor`) and `frontend/src/config/policyConfig.ts` importing `models/onnx/policy_config.json`.
- Implemented `frontend/src/utils/courtGeometry.ts` with `Number.isFinite` input guards, `[-1.0, 6.18] x [-1.0, 14.4]` run-off envelope clamping, near/far half-court clamping, legal court snapping (`[0.10, 5.08] x [6.80, 13.30]`), `xMidYMid meet` pointer projection, and 9-zone far-court discretization matching `src/data/homography.py`.
- Implemented `frontend/src/components/CourtCanvas.tsx` rendering the official BWF singles court (`5.18m x 13.4m`, net at `6.70m`, `1.0m` run-off perimeter), faint dashed doubles tramlines, faint 3x3 far-court grid (`Zones 1-9`), and Tournament Green / High-Contrast Dark themes inside a `100dvh` zero-overflow `App.tsx` shell.

## Task Commits

1. **Task 1: Scaffold `frontend/` Vite + Tailwind + Vitest project, TypeScript contracts, and `policyConfig.ts`** - `d45d5e7` (`chore`)
2. **Task 2 (TDD RED): Add failing `courtGeometry` and `CourtCanvas` tests** - `acd150e` (`test`)
3. **Task 2 (TDD GREEN): Implement `courtGeometry.ts`, `CourtCanvas.tsx`, and `App.tsx`** - `b5d3a42` (`feat`)

## Verification Results

- `cd frontend && npx tsc --noEmit`: passed (0 errors)
- `cd frontend && npx vitest run`: passed (`2` test files, `11` tests)
- `cd frontend && npm run build`: passed (`dist/index.html` 0.53 kB / 0.35 kB gz, `dist/assets/index-*.css` 6.23 kB / 1.91 kB gz, `dist/assets/index-*.js` 227.86 kB / 71.00 kB gz)
- Gzipped shell size check: `73,257` bytes (`<= 204,800` bytes budget)

## Deviations from Plan

- Added `frontend/.gitignore` (`node_modules/`, `dist/`, `.DS_Store`) so `npm run build` outputs do not pollute `git status`.
- Created a minimal placeholder `frontend/src/App.tsx` during Task 1 so `npx tsc --noEmit` verified cleanly before Task 2 replaced `App.tsx` with the `CourtCanvas` shell.

## Known Stubs

None — `CourtCanvas` and `courtGeometry` are fully implemented and tested; interactive markers and mock tactical predictor overlays are intentionally scoped to Plans `05-02` and `05-03`.

## Threat Flags

None — `T-05-01` (`Number.isFinite` + envelope/half-court clamping) and `T-05-02` (React JSX interpolation, no `dangerouslySetInnerHTML`) mitigations are implemented.

## Self-Check: PASSED
