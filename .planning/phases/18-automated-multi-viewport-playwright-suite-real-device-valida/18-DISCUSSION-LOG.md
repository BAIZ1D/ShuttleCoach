# Phase 18: Automated Multi-Viewport Playwright Suite & Real-Device Validation - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md — this log preserves the alternatives considered.

**Date:** 2026-12-08
**Phase:** 18-Automated Multi-Viewport Playwright Suite & Real-Device Validation
**Areas discussed:** Viewport, Language & Browser Matrix; E2E Assertions & Screenshot Artifacts; Bundle Budget Guardrail; Real-Device QA Protocol & LAN HTTPS

---

## Viewport, Language & Browser Matrix

### Q1: Multi-viewport × language × overlay test matrix
| Option | Description | Selected |
|--------|-------------|----------|
| Targeted matrix | All 4 viewports for core shell & safe-area checks; full 4-language + Green/Dark + all overlays sweep on 360×640 and 390×844 | |
| Full Cartesian matrix | Every combination of 4 viewports × 4 languages × 2 themes × all overlays (~128+ cases) | ✓ |
| You decide | Pick the best coverage-to-speed balance for M1 8GB RAM | |

**User's choice:** Full Cartesian matrix
**Notes:** User prioritized maximum layout exhaustiveness across all 4 viewports, 4 languages, 2 themes, and overlays.

### Q2: Browser engines
| Option | Description | Selected |
|--------|-------------|----------|
| Chromium + WebKit (split) | Layout checks on Chromium + WebKit; Live Camera fake-stream E2E on Chromium only | |
| Chromium only | Fastest install (~150 MB) and single browser engine for all layout and E2E tests | ✓ |
| You decide | Pick the right browser engine setup for Playwright on M1 | |

**User's choice:** Chromium only
**Notes:** Single engine keeps install footprint small and runtime practical for the Full Cartesian matrix on M1 8GB RAM.

### Q3: Touch-target geometry assertions
| Option | Description | Selected |
|--------|-------------|----------|
| Tiered touch-target rule | Zero sibling overlap everywhere, >= 44px height on primary actions, >= 32px on compact header pills | ✓ |
| Strict 44×44px everywhere | Fail if any visible button is smaller than 44×44px | |
| Overlap + clipping only | Assert overflow, clipping, and sibling overlap without height thresholds | |
| You decide | Match Phase 14 layout thresholds | |

**User's choice:** Tiered touch-target rule
**Notes:** Matches Phase 14's 360px header pill compactness while enforcing 44px on primary controls.

### Q4: Simulated iOS safe-area insets
| Option | Description | Selected |
|--------|-------------|----------|
| Dual inset profiles | Standard Android (0px) on 360×640 & 375×667; notched iOS (top 47px / bottom 34px) on 390×844 & 428×926 | ✓ |
| Notched insets on every viewport | Inject top 47px / bottom 34px on all 4 viewports as worst-case stress test | |
| You decide | Pick cleanest CSS safe-area simulation approach | |

**User's choice:** Dual inset profiles
**Notes:** Mirrors real Android budget devices and notched iOS devices accurately.

---

## E2E Assertions & Screenshot Artifacts

### Q1: Screenshot and trace artifacts
| Option | Description | Selected |
|--------|-------------|----------|
| Failure traces + curated visual review snapshots | Trace/screenshot on failure plus gitignored review gallery | |
| Failure-only artifacts | Only save traces/screenshots when a test fails | ✓ |
| Full pixel-diff visual regression | Commit baseline PNGs and fail on pixel diffs | |
| You decide | Pick cleanest Playwright artifact strategy | |

**User's choice:** Failure-only artifacts
**Notes:** Keeps runs fast and disk usage minimal.

### Q2: Live Camera & Video Analysis dock persistence depth
| Option | Description | Selected |
|--------|-------------|----------|
| Deep DOM & stream identity | Assert exact same `<video>` DOM node (`===`) and active MediaStream tracks across minimize/expand until Stop, plus Video Analysis Sample Rally auto-collapse, court updates on Next/Prev, and timeline persistence on Expand | ✓ |
| UI-state persistence only | Verify mini-player and stepper UI toggles without inspecting `<video>` DOM identity | |
| You decide | Strongest non-flaky Playwright assertions | |

**User's choice:** Deep DOM & stream identity
**Notes:** Directly verifies Phase 17's single-`<video>` DOM invariant.

### Q3: Zero-jargon leak assertion breadth
| Option | Description | Selected |
|--------|-------------|----------|
| Full-app surface sweep (all 4 languages) | Check Main Court, Coaching Bar, Shot Selector, Settings, Calibration, Drills, Live Camera Dock, Video Analysis Dock in EN/ID/MS/TH | ✓ |
| Core surfaces only (EN + 1 localized) | Check Main Court, Coaching Bar, Settings in EN and ID | |
| You decide | Match Phase 16 zero-jargon contract | |

**User's choice:** Full-app surface sweep (all 4 languages)
**Notes:** Guarantees zero leaked developer terms anywhere in the app.

### Q4: Playwright build/preview execution & Vitest isolation
| Option | Description | Selected |
|--------|-------------|----------|
| Auto-preview with dedicated scripts | Exclude `e2e/**` in `vite.config.ts`, `webServer` runs `vite preview`, expose `test:e2e` and `test:e2e:full` | ✓ |
| Always rebuild before every Playwright run | Run `npm run build && playwright test` every time | |
| You decide | Cleanest standard Playwright + Vitest layout | |

**User's choice:** Auto-preview with dedicated scripts
**Notes:** Fast iterative E2E runs plus one-command full pipeline (`test:e2e:full`).

---

## Bundle Budget Guardrail

### Q1: What the `<= 200 KB` gzipped main-shell check measures
| Option | Description | Selected |
|--------|-------------|----------|
| Entry JS + Entry CSS combined <= 200 KB gz (plus lazy isolation check) | Sum initial assets referenced by `dist/index.html` and assert heavy lazy chunks stay out of main shell | ✓ |
| Entry JS only <= 200 KB gz | Check only primary `index-*.js` chunk | |
| You decide | Strictest accurate definition | |

**User's choice:** Entry JS + Entry CSS combined (plus lazy isolation check)
**Notes:** Captures full initial main-shell transfer size and protects lazy splitting.

### Q2: Enforcement behavior on `npm run build`
| Option | Description | Selected |
|--------|-------------|----------|
| Automatic postbuild gate + standalone script | Wire into `postbuild` and fail build if > 200 KB | |
| Standalone script only | Expose `npm run check:budget` without failing `npm run build` | |
| Custom (clarified in follow-up) | Advisory non-blocking `postbuild` check (warns without failing `npm run build`; optional `--strict` flag) | ✓ |

**User's choice:** Advisory non-blocking `postbuild` check
**Notes:** User explicitly clarified: "Doesn't fail immediately if over 200kb! It's not binding! And also the app size could be a bit bigger too."

---

## Real-Device QA Protocol & LAN HTTPS

### Q1: Document location
| Option | Description | Selected |
|--------|-------------|----------|
| `docs/REAL_DEVICE_QA_PROTOCOL.md` (linked from README) | Top-level `docs/` folder | |
| Inside `.planning/phases/18-.../` only | Keep strictly as a GSD phase deliverable | ✓ |
| You decide | Fit project structure | |

**User's choice:** Inside `.planning/phases/18-.../` only
**Notes:** Avoids creating a new top-level `docs/` directory.

### Q2: LAN HTTPS setup for phone camera testing
| Option | Description | Selected |
|--------|-------------|----------|
| Document both options (zero-dependency) | Add `npm run preview:lan` and document `mkcert` + `cloudflared`/`ngrok` HTTPS tunnel steps | ✓ |
| Built-in Vite self-signed HTTPS script | Add `@vitejs/plugin-basic-ssl` devDependency | |
| You decide | Cleanest LAN phone testing setup | |

**User's choice:** Document both options (zero-dependency)
**Notes:** Keeps `frontend/package.json` lean with zero extra SSL plugins.

### Q3: Checklist & sign-off format
| Option | Description | Selected |
|--------|-------------|----------|
| Structured Markdown sign-off table | Step-by-step pass/fail checkboxes for LAN/HTTPS, iOS Safari, Android Chrome, offline airplane mode, outdoor glare readability, plus Device Sign-Off Log table | ✓ |
| Compact 1-page quick checklist | Short bullet checklist without sign-off table | |
| You decide | Match v1.0/v2.0 UAT rigor | |

**User's choice:** Structured Markdown sign-off table
**Notes:** Practical, repeatable sign-off format for physical rural Android & iOS phone testing.

---

## the agent's Discretion

- Playwright worker concurrency and spec file organization under `frontend/e2e/` for M1 8GB RAM stability.
- CSS safe-area simulation hook mechanism in Chromium.
- Bounding-box overlap math and `localStorage` fixture pre-seeding helpers.

## Deferred Ideas

- **Fast one-tap inline incoming shot selector** on the main court screen (faster than opening/closing `RadialStrokeWheel` during live match play).
- **Video upload falsely reporting Wi-Fi unavailable** (`tier2Client.ts` / backend connectivity check).
- **Head-height / low-angle video analysis projecting players near the net** (server-side CV court-projection / homography calibration).
