---
phase: 18-automated-multi-viewport-playwright-suite-real-device-valida
plan: 03
subsystem: testing
tags: [real-device-qa, ios-safari, android-chrome, pwa, offline-onnx, lan-https, mkcert, cloudflared]

# Dependency graph
requires:
  - phase: 18-automated-multi-viewport-playwright-suite-real-device-valida
    provides: "preview:lan script, advisory postbuild check-bundle-budget.mjs, and overlay safe-area/44px touch-target fixes (Plan 18-01)"
provides:
  - "Repeatable Real-Device Grassroots QA Protocol (REAL-DEVICE-QA-PROTOCOL.md) inside Phase 18 directory covering zero-dependency LAN/HTTPS setup, iOS Safari, Android Chrome, Offline Airplane Mode ONNX verification, outdoor glare readability, and Device Sign-Off Log"
affects:
  - "Phase 18 verification and future v2.1 field testing / release sign-off"

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "Zero-dependency LAN preview (npm run preview:lan) paired with opt-in cloudflared/ngrok HTTPS tunnel or mkcert local CA for mobile getUserMedia and Service Worker Secure Context testing"
    - "Structured Markdown pass/fail checkbox protocol with repeatable Device Sign-Off Log table stored strictly inside the phase planning directory"

key-files:
  created:
    - .planning/phases/18-automated-multi-viewport-playwright-suite-real-device-valida/REAL-DEVICE-QA-PROTOCOL.md
  modified: []

key-decisions:
  - "Kept REAL-DEVICE-QA-PROTOCOL.md strictly inside .planning/phases/18-automated-multi-viewport-playwright-suite-real-device-valida/ with no new top-level docs/ directory (per D-11)."
  - "Documented both quick cloudflared/ngrok HTTPS tunnels (for internet-connected QA) and local mkcert CA + local-ssl-proxy (for offline intranet Wi-Fi) without adding any Vite SSL plugins (per D-12)."
  - "Embedded explicit Security Notice (T-18-03) restricting preview:lan and HTTPS tunnels to trusted private Wi-Fi networks with immediate Ctrl+C teardown."

patterns-established:
  - "Physical smartphone sign-off checklists mirror automated Playwright contracts (safe-area insets, 16px select no-zoom, Live Camera mini-player persistence, Video Analysis Sample Rally stepper, offline ONNX < 50 ms responsiveness, and 4-language glare readability)."

requirements-completed:
  - QA-03

# Metrics
duration: 2 min
completed: 2026-12-08
---

# Phase 18 Plan 03: Real-Device Grassroots QA Protocol Summary

**Structured Real-Device Grassroots QA Protocol (`REAL-DEVICE-QA-PROTOCOL.md`) covering zero-dependency macOS LAN/HTTPS mobile setup (`preview:lan`, `cloudflared`/`ngrok`, `mkcert`), iOS Safari & budget Android Chrome checklists, offline airplane-mode ONNX verification, outdoor glare readability across Green/Dark themes and `EN`/`ID`/`MS`/`TH`, and a repeatable Device Sign-Off Log**

## Performance

- **Duration:** 2 min
- **Started:** 2026-12-08T02:51:32Z
- **Completed:** 2026-12-08T02:53:30Z
- **Tasks:** 1
- **Files modified:** 1

## Accomplishments
- Authored `.planning/phases/18-automated-multi-viewport-playwright-suite-real-device-valida/REAL-DEVICE-QA-PROTOCOL.md` (188 lines) strictly within the Phase 18 planning folder (no top-level `docs/` directory created).
- Documented zero-dependency production build (`npm run build` with advisory `postbuild` bundle-budget printout) and LAN serving (`npm run preview:lan` + `ipconfig getifaddr en0`), alongside both `cloudflared`/`ngrok` quick HTTPS tunnels and `mkcert` local CA workflows for mobile Secure Context (`getUserMedia` + Service Worker) validation, guarded by an explicit Security Notice (`T-18-03`).
- Provided actionable `- [ ]` pass/fail checklists for notched/Dynamic Island iOS Safari (`390×844` / `428×926`), budget Android Chrome (`360×640` / `375×667`), Offline Airplane Mode + `< 50 ms` local ONNX inference, and Outdoor Court Glare & Contrast Readability across Green/Dark themes and all 4 languages (`EN`/`ID`/`MS`/`TH`), followed by a 10-column repeatable Device Sign-Off Log table.

## Task Commits

1. **Task 1: Author REAL-DEVICE-QA-PROTOCOL.md with LAN/HTTPS setup, iOS/Android/Offline/Glare checklists, and Device Sign-Off Log** - _Deferred to Wave 2 orchestrator commit (parallel execution with Plan 18-02)_

## Files Created/Modified
- `.planning/phases/18-automated-multi-viewport-playwright-suite-real-device-valida/REAL-DEVICE-QA-PROTOCOL.md` - Complete 6-section real-device grassroots QA sign-off protocol and Device Sign-Off Log table.

## Decisions Made
None - followed plan as specified.

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered

None.

## User Setup Required

None - no external service configuration required (`cloudflared`, `ngrok`, and `mkcert` are optional developer tools documented for physical phone QA sessions only).

## Verification Results

- File existence & content checks: **PASS** — Verified `.planning/phases/18-automated-multi-viewport-playwright-suite-real-device-valida/REAL-DEVICE-QA-PROTOCOL.md` exists (188 lines >= 120), contains `preview:lan`, `cloudflared`, `ngrok`, `mkcert`, Security Notice (`T-18-03`), all 6 required sections with `- [ ]` checkboxes, and the `Device Sign-Off Log` table.
- Repo hygiene check: **PASS** — Confirmed no top-level `docs/` directory was created.

## Next Phase Readiness
- `QA-03` is fully satisfied alongside Plan 18-01's `check-bundle-budget.mjs` and `preview:lan` script.
- Ready for orchestrator commit, `STATE.md`/`ROADMAP.md` update, and Phase 18 verification once parallel Plan 18-02 completes.

---
*Phase: 18-automated-multi-viewport-playwright-suite-real-device-valida*
*Completed: 2026-12-08*
