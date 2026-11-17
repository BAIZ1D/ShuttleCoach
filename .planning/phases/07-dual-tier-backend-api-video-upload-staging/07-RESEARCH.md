# Phase 7: Dual-Tier Backend API & Video Upload Staging - Research

**Researched:** 2026-11-17
**Domain:** FastAPI Secondary-Tier Microservice, OpenAPI 3.1 Contract, Non-Blocking PWA Sync (`fetch` + `navigator.sendBeacon`), v2 Video Staging
**Confidence:** HIGH (codebase, schemas, `manifest.json`, and runtime environment directly verified; PyPI versions resolved via `uv pip compile`)

## User Constraints

*(Copied verbatim from `.planning/phases/07-dual-tier-backend-api-video-upload-staging/07-CONTEXT.md`)*

### Implementation Decisions

#### FastAPI Service Structure, Model Registry & Telemetry Storage
- **D-01 (`src/api/` Package Layout):** Organize the FastAPI service under `src/api/` (`main.py`, `schemas.py`, `routes/model.py`, `routes/telemetry.py`, `routes/video.py`), mirroring `src/data/` and `src/models/`.
- **D-02 (Dynamic `models/onnx/manifest.json` Registry):** `GET /api/v1/health` and `GET /api/v1/model/latest` read `models/onnx/manifest.json` dynamically so model version, byte sizes, and SHA-256 checksums stay synchronized with Phase 4 exports.
- **D-03 (Bounded Ephemeral Telemetry Ingestion):** `POST /api/v1/telemetry/batch` accepts `<= 50` anonymized rally scenario events (`202 Accepted`), strictly validates zero PII/device IDs/geolocation via Pydantic (`extra="forbid"`), and stores counts in a bounded in-memory ring buffer without requiring an external database.
- **D-04 (Explicit CORS Allowlist):** Configure `CORSMiddleware` with explicit local/production origins (`http://localhost:5173`, `http://localhost:4173`, configurable `ALLOWED_ORIGINS` env var) rather than wildcard `*`.

#### v2 Video Clip Upload Staging Contract
- **D-05 (Validated Staging Request):** `POST /api/v1/video/upload-session` validates `filename`, `content_type` (`video/mp4` | `video/quicktime`), `file_size_bytes <= 52428800` (50 MB), `chunk_size_bytes`, and optional 4-point court calibration coordinates.
- **D-06 (Staged Preview Contract Response):** Returns `session_id`, `status: "staged_v2_preview"`, `max_size_bytes`, `chunk_count`, `supported_codecs: ["H.264/MP4"]`, and `pipeline_roadmap` documenting the v2 CV-01 perception pipeline.
- **D-07 (OpenAPI 3.1 Verification):** Verify the FastAPI `app.openapi()` 3.1 contract and all endpoints with automated `pytest` tests in `tests/test_api.py`.

#### Frontend Dual-Tier Sync & Video Staging UI
- **D-08 (Non-Blocking Silent Sync Client):** Implement `frontend/src/api/tier2Client.ts` as a best-effort client (`AbortSignal.timeout(2500)` on `GET /api/v1/model/latest`) that is a no-op when offline and never blocks UI or throws visible errors when the backend is unreachable.
- **D-09 (Opt-In Telemetry Toggle via `sendBeacon`):** Add an opt-in telemetry toggle (default OFF) in `SettingsDrawer.tsx`, buffering `<= 50` anonymous scenario events in memory and flushing via `navigator.sendBeacon` on `pagehide`.
- **D-10 (v2 Video Staging Preview in `SettingsDrawer`):** Place the "Video Analysis (v2 Preview)" staging section inside `SettingsDrawer.tsx` (keeping the 90%+ court board clean), displaying MP4/H.264 `<= 50MB` specs and allowing a non-blocking staging handshake test against `/api/v1/video/upload-session`.

### the agent's Discretion
- Exact Python package installation (`fastapi`, `uvicorn`, `httpx`) via `uv add` / `pyproject.toml` and `src/api/` internal helper structure.
- Exact `tier2Client.ts` base URL configuration (`VITE_API_BASE_URL` env var with graceful empty/disabled default when unset or offline).

### Deferred Ideas
- Actual video file byte upload storage and TrackNet/YOLOv8 inference (v2 `CV-01`).

---

## Project Constraints (from GEMINI.md)

- **Compute / Hardware:** Must run cleanly on Apple Silicon (MacBook M1, 8GB RAM, arm64, zsh) without OOM or heavy external database dependencies.
- **Client Performance & Bundle Budget:** PWA inference remains `< 50ms` in-browser via ONNX Runtime Web; main-shell gzipped bundle must remain `<= 204,800` bytes (currently `93,615` bytes).
- **100% Offline PWA Autonomy:** Primary tactical board and coaching advice must function 100% offline; Tier-2 API calls are strictly optional, non-blocking, and silent on failure.
- **Tooling:** Use `uv` (v0.11.6 installed at `/opt/homebrew/bin/uv`) over `pip` for Python dependency management; `pytest` for Python tests; `vitest` + `tsc --noEmit` + `vite build` for frontend.
- **GSD Workflow:** Execute via GSD phase plans; atomic commits per task.

---

## Summary

Phase 7 implements the optional Secondary Tier (`src/api/`) and its non-blocking client adapter (`frontend/src/api/tier2Client.ts` + `SettingsDrawer.tsx` controls) to satisfy **TIER2-01**, **TIER2-02**, and **TIER2-03** without compromising the PWA's 100% offline autonomy.

The Python environment (`.venv/bin/python`, Python 3.12) already has `pydantic==2.14.3` and `pytest==9.2.0` installed, but `fastapi`, `uvicorn`, and `httpx` are **not yet installed** and must be added to `pyproject.toml` via `uv add`. On the frontend, `SettingsDrawer.tsx` already houses match settings, language/theme toggles, and the 4-state offline/engine status pill, making it the exact right location for the opt-in telemetry toggle (default OFF) and the "Video Analysis (v2 Preview)" staging card.

**Primary recommendation:** Build `src/api/` as a stateless FastAPI 0.163+ service using Pydantic v2 `ConfigDict(extra="forbid")` schemas, dynamic `models/onnx/manifest.json` loading, and a `collections.deque(maxlen=1000)` telemetry ring buffer; pair it with a zero-dependency `tier2Client.ts` that uses `AbortSignal.timeout(2500)` and `navigator.sendBeacon` with `application/json` `Blob` payloads, and is a complete no-op when `VITE_API_BASE_URL` is unset or `navigator.onLine` is `false`.

---

## Architectural Responsibility Map

| Capability | Primary Tier | Secondary Tier | Rationale |
|------------|-------------|----------------|-----------|
| Model registry & SHA-256 metadata (`GET /api/v1/model/latest`, `/health`) | API / Backend (`src/api/`) | Browser / Client (`tier2Client.ts`) | Backend reads `models/onnx/manifest.json` as source of truth; client only performs best-effort version check when online |
| Anonymous telemetry ingestion (`POST /api/v1/telemetry/batch`) | API / Backend (`src/api/routes/telemetry.py`) | Browser / Client (`tier2Client.ts`) | Client buffers `<= 50` opt-in events in memory and flushes via `sendBeacon` on `pagehide`; backend validates Zero-PII and stores counts in bounded ring buffer |
| v2 Video upload staging contract (`POST /api/v1/video/upload-session`) | API / Backend (`src/api/routes/video.py`) | Browser / Client (`SettingsDrawer.tsx`) | Backend validates clip metadata + optional 4-point court calibration and returns `staged_v2_preview` contract; UI triggers non-blocking handshake test |
| Tactical inference & offline caching | Browser / Client (`onnxWorker.ts`, Workbox SW) | — | 100% offline autonomy; Tier-2 API is never in the critical path of tactical recommendations |

---

## Standard Stack

### Core (Python Backend — `src/api/`)
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| `fastapi` | `0.163.1` `[ASSUMED]` | Async REST API & OpenAPI 3.1 schema generation | Required by SRS & D-01; native Pydantic v2 integration and `app.openapi()` 3.1 output |
| `uvicorn` | `0.54.0` `[ASSUMED]` | ASGI server for local dev & production | Standard FastAPI ASGI runner |
| `httpx` | `0.28.1` `[ASSUMED]` | Required by `starlette.testclient.TestClient` | Needed for `pytest` API integration tests in `tests/test_api.py` |
| `pydantic` | `2.14.3` `[VERIFIED: .venv]` | Request/response validation (`extra="forbid"`) | Already installed in `.venv` and used in `src/models/schema.py` |
| `pytest` | `9.2.0` `[VERIFIED: .venv]` | Automated API & OpenAPI contract testing | Already installed in `.venv` |

### Core (Frontend Client — `frontend/src/api/`)
| Library / API | Version | Purpose | Why Standard |
|---------------|---------|---------|--------------|
| Native `fetch` + `AbortSignal.timeout(2500)` | Web Standard | Non-blocking `GET /api/v1/model/latest` & staging test | Zero bundle overhead; preserves `<= 204,800` byte main-shell gzipped budget |
| `navigator.sendBeacon` + `Blob` | Web Standard | Unload-safe `POST /api/v1/telemetry/batch` on `pagehide` | Required by SRS FR-17 & D-09; never blocks UI teardown |
| `lucide-react` | `^0.511.0` `[VERIFIED: package.json]` | Icons for telemetry toggle & v2 video staging card | Already installed in `frontend/package.json` |

**Installation (Python):**
```bash
uv add fastapi uvicorn httpx
```

## Package Legitimacy Audit

*`slopcheck` was not found in the environment (`which slopcheck` returned empty). Per protocol, all newly installed packages are tagged `[ASSUMED]` and must be gated behind a `checkpoint:human-verify` task before running `uv add`.*

| Package | Registry | Version (via `uv pip compile`) | Current Status in `.venv` | slopcheck | Disposition |
|---------|----------|-------------------------------|--------------------------|-----------|-------------|
| `fastapi` | PyPI | `0.163.1` | Missing | Unavailable (`[ASSUMED]`) | Gate `uv add` behind human-verify |
| `uvicorn` | PyPI | `0.54.0` | Missing | Unavailable (`[ASSUMED]`) | Gate `uv add` behind human-verify |
| `httpx` | PyPI | `0.28.1` | Missing | Unavailable (`[ASSUMED]`) | Gate `uv add` behind human-verify |
| `pydantic` | PyPI | `2.14.3` | Installed | N/A (existing) | Approved |
| `pytest` | PyPI | `9.2.0` | Installed | N/A (existing) | Approved |

---

## Architecture Patterns

### System Architecture Diagram

```mermaid
flowchart LR
    subgraph Client["Client Edge PWA (100% Offline Autonomous)"]
        UI["SettingsDrawer.tsx<br/>(Opt-In Telemetry Toggle + v2 Video Preview)"]
        TC["tier2Client.ts<br/>(No-op if offline or VITE_API_BASE_URL unset)"]
        BUF["In-Memory Ring Buffer<br/>(<= 50 anonymous events)"]
        UI -->|toggle / stage test| TC
        UI -->|scenario event| BUF
        BUF -->|pagehide: sendBeacon Blob| TC
    end

    subgraph Backend["Optional Tier-2 FastAPI Service (src/api/)"]
        APP["FastAPI App + CORSMiddleware<br/>(Explicit Origin Allowlist)"]
        MOD["routes/model.py<br/>GET /api/v1/health, /model/latest"]
        TEL["routes/telemetry.py<br/>POST /api/v1/telemetry/batch (202)"]
        VID["routes/video.py<br/>POST /api/v1/video/upload-session"]
        MAN["models/onnx/manifest.json"]
        RING["Bounded In-Memory Deque<br/>(maxlen=1000, Zero PII)"]
        APP --> MOD
        APP --> TEL
        APP --> VID
        MOD -->|dynamic read| MAN
        TEL -->|append| RING
    end

    TC -->|"GET (2.5s timeout)"| APP
    TC -->|"POST sendBeacon / fetch"| APP
```

### Recommended Project Structure

```text
src/
├── api/
│   ├── __init__.py
│   ├── main.py              # FastAPI app factory, CORSMiddleware, router mounts
│   ├── schemas.py           # Pydantic v2 models (extra="forbid", Zero-PII)
│   └── routes/
│       ├── __init__.py
│       ├── model.py         # GET /api/v1/health, GET /api/v1/model/latest
│       ├── telemetry.py     # POST /api/v1/telemetry/batch (202 Accepted)
│       └── video.py         # POST /api/v1/video/upload-session
tests/
└── test_api.py              # TestClient + OpenAPI 3.1 contract tests
frontend/src/
├── api/
│   ├── tier2Client.ts       # Non-blocking sync, beacon queue, video staging
│   └── tier2Client.test.ts  # Unit tests (offline no-op, timeout, sendBeacon)
└── components/
    └── SettingsDrawer.tsx   # Opt-in telemetry toggle + v2 Video Preview section
```

### Pattern 1: Dynamic `manifest.json` Resolution & Health Check (D-02)
Resolve `models/onnx/manifest.json` relative to repo root (`Path(__file__).resolve().parents[2] / "models" / "onnx" / "manifest.json"`) or via an optional `MANIFEST_PATH` env var / dependency override for clean testing.
- `GET /api/v1/health` returns `{"status": "ok", "model_version": manifest["model_version"], "total_onnx_bytes": manifest["total_onnx_bytes"]}` (or `503` if manifest is missing/unreadable).
- `GET /api/v1/model/latest` reads `manifest.json` on request and returns `model_version`, `created_at_utc`, `quantized`, `total_onnx_bytes`, `total_onnx_mb`, `size_budget_mb`, `models` (each with `filename`, `size_bytes`, `sha256`), and `policy_config` (`filename`, `size_bytes`, `sha256`).

### Pattern 2: Strict Zero-PII Telemetry Ingestion (D-03)
Use Pydantic v2 `model_config = ConfigDict(extra="forbid", allow_inf_nan=False)` on both `TelemetryEvent` and `TelemetryBatchRequest` (`events: list[TelemetryEvent] = Field(..., min_length=1, max_length=50)`). Any unknown field (such as `user_id`, `device_id`, `ip`, `lat`, `lng`, `email`) automatically triggers a `422 Unprocessable Entity` rejection. Store accepted batches in a `collections.deque(maxlen=1000)` with aggregate counters (e.g., stroke/persona counts) and return `202 Accepted` with `{"status": "accepted", "accepted_count": len(batch.events)}`.

### Pattern 3: Non-Blocking `tier2Client.ts` & `sendBeacon` (D-08, D-09, D-10)
- Check `const BASE_URL = (import.meta.env.VITE_API_BASE_URL ?? '').trim().replace(/\/+$/, '');`
- If `!BASE_URL` or `(typeof navigator !== 'undefined' && !navigator.onLine)`, all methods return `null` / `false` immediately with zero network calls.
- `checkLatestModelVersion()`: `fetch(\`\${BASE_URL}/api/v1/model/latest\`, { signal: AbortSignal.timeout(2500) })` wrapped in `try/catch` returning `null` on any error or timeout.
- Telemetry buffer: module-level array capped at `50` events (`if (queue.length >= 50) queue.shift()`). On `pagehide` (when opt-in toggle is enabled), flush via `navigator.sendBeacon(\`\${BASE_URL}/api/v1/telemetry/batch\`, new Blob([JSON.stringify({ events })], { type: 'application/json' }))` and clear the queue.

### Anti-Patterns to Avoid
- **Wildcard CORS (`allow_origins=["*"]`):** Violates D-04; use explicit list (`http://localhost:5173`, `http://localhost:4173`) + `ALLOWED_ORIGINS` comma-separated env var.
- **String payload in `navigator.sendBeacon`:** Passing `JSON.stringify(...)` as a string sends `Content-Type: text/plain;charset=UTF-8`, which FastAPI rejects with `422`. Always wrap in `new Blob([JSON.stringify(payload)], { type: 'application/json' })`.
- **Blocking UI or throwing on Tier-2 failure:** Never `await` Tier-2 sync before rendering court state or show error toasts when offline/unreachable.

---

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| HTTP test harness for FastAPI | Manual `uvicorn` subprocess in tests | `fastapi.testclient.TestClient` (backed by `httpx`) | Synchronous, deterministic, in-process ASGI testing |
| Zero-PII field rejection | Manual `dict.keys()` allowlist checks | Pydantic v2 `ConfigDict(extra="forbid")` | Enforces strict schema at validation layer and reflects in OpenAPI 3.1 |
| Bounded telemetry storage | Unbounded Python `list` with manual slicing | `collections.deque(maxlen=1000)` | Thread-safe O(1) append with automatic eviction |
| Fetch timeout handling | Manual `setTimeout` + `AbortController` | `AbortSignal.timeout(2500)` | Built-in Web API supported in modern browsers and Node 20+ / Vitest |

---

## Common Pitfalls

### Pitfall 1: `sendBeacon` `Content-Type` Mismatch with FastAPI
**What goes wrong:** `navigator.sendBeacon(url, JSON.stringify(data))` sends `text/plain;charset=UTF-8`, causing FastAPI to return `422` ("Input should be a valid dictionary or object to extract fields from").
**How to avoid:** Always construct `new Blob([JSON.stringify({ events })], { type: 'application/json' })`.

### Pitfall 2: Stroke Code Range Drift Between `SRS.md` Draft and Phase 3/4 Model (`0..10` vs `0..17`)
**What goes wrong:** Early `SRS.md` Appendix C.2 drafted `0..17` stroke codes, whereas the actual Phase 3/4 trained model (`models/onnx/manifest.json`, `src/models/schema.py`, `frontend/src/config/policyConfig.ts`) uses `0..9` core stroke classes plus `10` (`serve start`), i.e., `0..10`.
**How to avoid:** Validate `incoming_stroke` (`0..10`) and `chosen_stroke` (`0..9`) to match `src/models/schema.py` and `policy_config.json` so real PWA events never fail backend validation.

### Pitfall 3: Main-Shell Gzipped Bundle Budget (`<= 204,800` bytes)
**What goes wrong:** Importing heavy libraries or bloating `SettingsDrawer.tsx` could push the main shell over 200 KB gzipped. Currently `dist/index.html` + `dist/assets/index-*.js` + `dist/assets/index-*.css` + `dist/assets/workbox-window*.js` totals **93,615 bytes** gzipped (while `onnxWorker-*.js` is a separate 119,630-byte lazy worker chunk).
**How to avoid:** Keep `tier2Client.ts` dependency-free using native `fetch` and `navigator.sendBeacon`, and verify main-shell gzipped bytes after `npm run build`.

---

## Open Questions (RESOLVED)

1. **Stroke code & persona schema alignment (`SRS.md` vs `src/models/schema.py`)**
   - **What we know:** `src/models/schema.py` and `frontend/src/types/tactical.ts` use `persona: Literal["INA", "MAS", "THA", "Neutral"]`, `incoming_core_type_code` in `0..10`, and `stroke_code` in `0..9`. Early `SRS.md` Appendix C.2 used `BALANCED` and `0..17`.
   - **Resolution:** Align `src/api/schemas.py` with the implemented Phase 3–6 contract (`persona: Literal["INA", "MAS", "THA", "Neutral"]`, `incoming_stroke: int = Field(..., ge=0, le=10)`, `chosen_stroke: int = Field(..., ge=0, le=9)`).

2. **`VITE_API_BASE_URL` default when unset**
   - **What we know:** Rural PWA deployments have no mandatory backend.
   - **Resolution:** Default `VITE_API_BASE_URL` to `""` (disabled/no-op). When configured (e.g., `VITE_API_BASE_URL=http://localhost:8000`), `tier2Client.ts` performs best-effort sync when `navigator.onLine` is `true`.

3. **v2 Video Staging Request & Calibration Coordinates**
   - **What we know:** D-05 specifies `filename`, `content_type` (`video/mp4` | `video/quicktime`), `file_size_bytes <= 52428800`, `chunk_size_bytes`, and optional 4-point court calibration coordinates.
   - **Resolution:** Model `court_calibration_points` as `Optional[list[CalibrationPoint]]` with `min_length=4, max_length=4` where `CalibrationPoint` has `x: float = Field(..., ge=0.0, le=1.0)` and `y: float = Field(..., ge=0.0, le=1.0)` (normalized frame coordinates). Return `session_id` (UUID4), `status: "staged_v2_preview"`, `max_size_bytes: 52428800`, `chunk_count: math.ceil(file_size_bytes / chunk_size_bytes)`, `supported_codecs: ["H.264/MP4"]`, and `pipeline_roadmap`.

---

## Environment Availability

| Dependency | Required By | Available | Version | Fallback |
|------------|------------|-----------|---------|----------|
| Python `.venv` | FastAPI & pytest | ✓ | 3.12 (`pydantic 2.14.3`, `pytest 9.2.0`) | — |
| `uv` | Installing Python deps | ✓ | `0.11.6` | — |
| `fastapi`, `uvicorn`, `httpx` | `src/api/` & `tests/test_api.py` | ✗ | Resolved: `0.163.1`, `0.54.0`, `0.28.1` | Install via `uv add fastapi uvicorn httpx` (after human-verify) |
| Node / npm | Frontend build & Vitest | ✓ | `v20.20.2` / `10.8.2` | — |

**Missing dependencies with no fallback:**
- `fastapi`, `uvicorn`, `httpx` in `.venv` — must be installed in Plan 07-01 Task 1 (gated by `checkpoint:human-verify` per Package Legitimacy Protocol since `slopcheck` is unavailable).

---

## Validation Architecture

### Test Framework
| Property | Value |
|----------|-------|
| Python Framework | `pytest 9.2.0` (configured in `pyproject.toml`) |
| Frontend Framework | `vitest 3.2.4` + `@testing-library/react` + `tsc --noEmit` |
| Quick Python API command | `.venv/bin/pytest tests/test_api.py -q` |
| Full Python suite | `.venv/bin/pytest -q` (currently 55 passed) |
| Full Frontend suite | `cd frontend && npx tsc --noEmit && npx vitest run && npm run build` (currently 11 files, 50 tests passed) |
| Main-shell gzipped check | `cd frontend && python3 -c "import gzip, glob, pathlib; files = sorted(glob.glob('dist/index.html') + glob.glob('dist/assets/index-*.js') + glob.glob('dist/assets/index-*.css') + glob.glob('dist/assets/workbox-window*.js')); total = sum(len(gzip.compress(pathlib.Path(p).read_bytes())) for p in files); print(total); assert total <= 204800"` (currently `93,615` bytes `<= 204,800`) |

### Phase Requirements → Test Map
| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| TIER2-01 | `/api/v1/health`, `/api/v1/model/latest` dynamic `manifest.json`, CORS allowlist, OpenAPI 3.1 | integration | `.venv/bin/pytest tests/test_api.py -k "health or model or cors or openapi" -q` | ❌ Wave 0 |
| TIER2-02 | `/api/v1/telemetry/batch` (`202`, `<= 50` events, `extra="forbid"` rejects PII) + `tier2Client` `sendBeacon` & offline no-op | integration + unit | `.venv/bin/pytest tests/test_api.py -k telemetry -q && cd frontend && npx vitest run src/api/tier2Client.test.ts` | ❌ Wave 0 |
| TIER2-03 | `/api/v1/video/upload-session` validation (`<= 50MB`, codecs, 4-point calibration) + `SettingsDrawer` v2 preview UI | integration + unit | `.venv/bin/pytest tests/test_api.py -k video -q && cd frontend && npx vitest run src/components/SettingsDrawer.test.tsx` | ❌ Wave 0 (`test_api.py`), ✅ (`SettingsDrawer.test.tsx`) |

### Sampling Rate
- **Per task commit:** `.venv/bin/pytest tests/test_api.py -q` (for Python tasks) or `cd frontend && npx tsc --noEmit && npx vitest run` (for frontend tasks)
- **Per wave merge:** Full Python + Frontend suites + `npm run build` + `<= 204,800` bytes main-shell gzipped check
- **Phase gate:** Full suites green before `/gsd-verify-work`

### Wave 0 Gaps
- [ ] `tests/test_api.py` — covers TIER2-01, TIER2-02, TIER2-03, and OpenAPI 3.1 contract
- [ ] `frontend/src/api/tier2Client.test.ts` — covers offline no-op, timeout handling, `<= 50` buffer, `sendBeacon` Blob dispatch, and video staging handshake

---

## Security Domain

### Applicable ASVS Categories
| ASVS Category | Applies | Standard Control |
|---------------|---------|-----------------|
| V2 Authentication | No | Explicitly excluded by NFR-10 (No Mandatory Accounts) |
| V3 Session Management | No | Stateless API; v2 video staging returns ephemeral `session_id` only |
| V4 Access Control | Partial | Explicit `CORSMiddleware` origin allowlist (D-04, no `*` wildcard) |
| V5 Input Validation | Yes | Pydantic v2 `ConfigDict(extra="forbid", allow_inf_nan=False)`, strict bounds (`<= 50` events, `<= 52428800` bytes, `0..10` strokes) |
| V6 Cryptography | Yes (integrity only) | SHA-256 hashes read from `models/onnx/manifest.json` |

### Known Threat Patterns for FastAPI + PWA Telemetry Stack
| Pattern | STRIDE | Standard Mitigation |
|---------|--------|---------------------|
| Accidental PII / device fingerprint leakage | Information Disclosure | `extra="forbid"` on Pydantic telemetry schemas; no IP/User-Agent persistence; opt-in default OFF |
| Unbounded memory growth / DoS via telemetry flood | Denial of Service | `max_length=50` per batch + `collections.deque(maxlen=1000)` ring buffer |
| Oversized or invalid video staging requests | Tampering / DoS | `file_size_bytes <= 52428800` (50 MB), `content_type` literal allowlist, `chunk_size_bytes > 0` |
| Cross-origin abuse | Elevation / Spoofing | Explicit `ALLOWED_ORIGINS` allowlist in `CORSMiddleware` |

---

## Sources

### Primary (HIGH confidence)
- Codebase files verified in session: `.planning/phases/07-dual-tier-backend-api-video-upload-staging/07-CONTEXT.md`, `.planning/REQUIREMENTS.md`, `.planning/ROADMAP.md`, `.planning/specs/SRS.md`, `pyproject.toml`, `models/onnx/manifest.json`, `src/models/schema.py`, `frontend/src/components/SettingsDrawer.tsx`, `frontend/src/hooks/useOfflineStatus.ts`, `frontend/src/config/policyConfig.ts`, `frontend/package.json`, `frontend/vite.config.ts`.
- Runtime & build verification in session: `.venv/bin/pytest -q` (55 passed), `cd frontend && npx vitest run` (50 passed), `uv pip compile` PyPI resolution (`fastapi==0.163.1`, `uvicorn==0.54.0`, `httpx==0.28.1`), main-shell gzipped measurement (`93,615` bytes).

---

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH (versions resolved directly via `uv pip compile` against PyPI; existing `.venv` and `frontend` verified)
- Architecture: HIGH (directly follows `07-CONTEXT.md` D-01..D-10 and existing `src/models/schema.py` & `SettingsDrawer.tsx` patterns)
- Pitfalls: HIGH (`sendBeacon` `Blob` `Content-Type`, stroke range `0..10`, and main-shell gzipped exclusion of `onnxWorker-*.js` all verified directly)

**Research date:** 2026-11-17
**Valid until:** 2026-12-17 (30 days)
