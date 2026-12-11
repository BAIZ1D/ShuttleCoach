---
phase: 20
title: GitHub Repository Hygiene, PWA GitHub Pages Deployment & Cloud Backend Hosting
status: context_locked
created: 2026-12-11
---

# Phase 20 Context — Deployment & Hosting Decisions

## Locked Hosting Architecture

1. **GitHub Repository (`origin`)**
   - Remote: `git@github.com:BAIZ1D/ShuttleCoach.git` (SSH verified via `gh auth status` for `BAIZ1D`).
   - Clean staging before push: resolve working-tree drift (121 items: archived phase deletions, `playwright-report/`, `test-results/`, `.egg-info/`, stale `subagent-Phase-16-*` worktree branches), harden `.gitignore`, ensure no >100 MB files or stray build/dataset artifacts are pushed.

2. **Frontend + Offline AI PWA → GitHub Pages**
   - Public URL: `https://baiz1d.github.io/ShuttleCoach/`
   - Deployed automatically via GitHub Actions (`.github/workflows/deploy-pages.yml`) on push to `main`.
   - Subpath support: Vite `base` configurable via `VITE_BASE_PATH` (default `/` locally, `/ShuttleCoach/` on GitHub Pages); all runtime fetches (`/models/*`, `/ort/*`, manifest icons, `start_url`, `scope`) must respect `import.meta.env.BASE_URL` so both local dev (`:4173`/`:5173`) and GitHub Pages (`/ShuttleCoach/`) work identically.
   - PWA installability, Service Worker offline caching, ONNX Runtime Web Wasm, MediaPipe Live Camera, Voice Coaching, and Drill Generator work 100% client-side over HTTPS.

3. **Tier-2 FastAPI + OpenCV Video Analysis Backend → Hugging Face Spaces (Docker)**
   - Free tier CPU Basic (2 vCPU, 16 GB RAM) — ideal for OpenCV (`opencv-python-headless`) video frame extraction.
   - Container listens on port `7860` (Hugging Face Spaces standard `PORT=7860` / `app_port: 7860`), while **local development remains permanently pinned to port `6251`** (`127.0.0.1:6251`, never `8000`).
   - CORS: `src/api/main.py` allows `https://baiz1d.github.io` (and `ALLOWED_ORIGINS` env override).
   - Frontend wiring: GitHub Actions Pages build reads `VITE_API_BASE_URL` (repository variable, e.g. `https://<hf-user>-<space-name>.hf.space`) so uploaded match clips from the GitHub Pages PWA hit the live Hugging Face Space API seamlessly.
   - Include a Hugging Face Spaces deployment bundle (`Dockerfile`, `.dockerignore`, and HF Space sync/push instructions or automated GitHub Action sync to HF Space).

4. **User Walkthrough Requirement**
   - Provide a clear, step-by-step walkthrough for every manual click the user needs on Hugging Face and GitHub (creating the Docker Space, enabling GitHub Pages via GitHub Actions, setting `VITE_API_BASE_URL` / optional `HF_TOKEN` secret for auto-sync) and accept the user's HF Space URL/username to finish wiring and verifying live end-to-end.
