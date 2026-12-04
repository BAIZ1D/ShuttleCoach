---
phase: 16-intuitive-shot-visualization-plain-language-localized-ux
verified: 2026-12-04T02:58:00Z
status: human_needed
score: 21/21 must-haves verified
overrides_applied: 0
human_verification:
  - test: "Open the built PWA at 360x640 (mobile portrait) in both Tournament Green and Broadcast Dark themes, then drag Me/Opp pucks and inspect the incoming shot arrow and Top-3 return pills."
    expected: "The cobalt dashed incoming arrow (Opponent -> Shuttle) with midpoint pill ('↓ Clear' / '↓ Lob' / '↓ เคลียร์') is clearly distinct from the green/amber/orange #1/#2/#3 return arrows; all 3 return pills are legible, clamped inside the court frame, and never overlap each other even when landing zones are close."
    why_human: "Visual contrast, SVG font rendering (especially Thai vowel/tone diacritics), and perceptual clarity on a 360px viewport cannot be verified programmatically in JSDOM."
  - test: "Switch language across EN, ID, MS, and TH in SettingsDrawer while viewing a 360px-wide viewport."
    expected: "The 4 country playstyle pills (All/Indonesia/Malaysia/Thailand; Semua/Indonesia/Malaysia/Thailand; ทั้งหมด/อินโดฯ/มาเลย์/ไทย) and Settings button fit cleanly on one header row with zero horizontal overflow or text truncation; all court zones, Action Strip, CoachingPeekBar, SettingsDrawer, and modals display natural grassroots coaching language."
    why_human: "Real browser font metrics at 360px width and idiomatic naturalness of ID/MS/TH coaching phrasing require human visual and linguistic inspection."
  - test: "Tap #2 and #3 return pill badges directly on the court on a touch screen or mobile emulator."
    expected: "Tapping any pill smoothly highlights that return option on the court and updates the collapsed CoachingPeekBar header without dragging Me/Opp pucks or auto-expanding the coaching drawer; selecting Serve Start (code 10) immediately hides the incoming shot arrow."
    why_human: "Touch target ergonomics and pointer-event feel on mobile browsers require interactive human confirmation."
---

# Phase 16: Intuitive Shot Visualization & Plain-Language Localized UX Verification Report

**Phase Goal:** Any grassroots player or coach can immediately read what incoming shot arrived, compare the Top-3 numbered return options with win percentages directly on the court, and understand every label in plain `EN`, `ID`, `MS`, or `TH` language.
**Verified:** 2026-12-04T02:58:00Z
**Status:** human_needed
**Re-verification:** No — initial verification

## Goal Achievement

### Observable Truths

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| 1 | **SC-1 (`UX-01`):** Court displays a visually distinct incoming shot arrow (Opponent → Shuttle) with a clear localized stroke label | ✓ VERIFIED | `CourtOverlay.tsx:230-271` renders `#38BDF8` dashed curved `incoming-shot-arrow` with `markerEnd="url(#arrowhead-incoming)"` and cobalt midpoint pill `incoming-shot-label` (`↓ {getLocalizedStrokeName}`). |
| 2 | **SC-2 (`UX-02`):** All 3 predicted return options render numbered (`#1`, `#2`, `#3`) trajectory arrows with arrowheads, landing target rings, and compact tappable percentage pill badges synchronized with the coaching bar | ✓ VERIFIED | `CourtOverlay.tsx:274-347, 416-479` renders `markerEnd` arrowheads on all 3 `trajectory-arrow-{rank}` paths, pulsing `target-reticle` on active + static `target-ring-{rank}` on inactive options, and tappable `return-pill-{rank}` badges (`#N {Stroke} · {XX}%`) wired to `onSelectRank`. |
| 3 | **SC-3 (`UX-03`):** Switching across `EN`, `ID`, `MS`, `TH` replaces every cryptic acronym and engineering string (`DLT homography`, `TTS`, `Tier-2`, `PII`, `Acting Score`, `Ball Round`, raw `INA`/`MAS`/`THA` codes, `(v2 Preview)`) with plain coaching terms from a zero-dependency local dictionary | ✓ VERIFIED | `rg` scan across `src/components/`, `src/App.tsx`, `src/i18n/`, `src/hooks/useOfflineStatus.ts`, `src/engine/mockPredictor.ts`, `src/engine/onnxFeatures.ts` found **0 user-facing jargon matches**; `package.json` adds 0 dependencies. |
| 4 | Zero-dependency TypeScript dictionary provides 100% key parity across `EN`, `ID`, `MS`, and `TH` with safe fallback to `EN` (`D-12`) | ✓ VERIFIED | `frontend/src/i18n/translations.ts:739-744, 844-864` types `Record<Language, Record<TranslationKey, string>>` and falls back via `resolveLanguage`; `translations.test.ts` (7/7 tests) passes. |
| 5 | All 11 stroke codes (`0..10`) resolve to natural grassroots badminton terms in `EN`, `ID`, `MS`, and `TH` (`D-13`) | ✓ VERIFIED | `translations.ts:750-803, 866-879` maps codes `0..10` (`Smash`/`Smes`/`Smesy`/`ตบ`, `Net Shot`/`Netting`/`Jaring`/`หน้าเน็ต`, `Serve Start`/`Mulai Servis`/`Mula Servis`/`เริ่มเสิร์ฟ`, etc.). |
| 6 | All 4 playstyle personas (`Neutral`, `INA`, `MAS`, `THA`) resolve to plain localized country names with compact Thai header variants (`D-09`) | ✓ VERIFIED | `translations.ts:805-842, 881-891` provides full (`All`/`Indonesia`/`Malaysia`/`Thailand`, `Semua`/..., `ทั้งหมด`/`อินโดนีเซีย`/`มาเลเซีย`/`ไทย`) and compact (`ทั้งหมด`/`อินโดฯ`/`มาเลย์`/`ไทย`) tables. |
| 7 | All 9 far-court zones and out-of-bounds fallback resolve to plain-language labels in `EN`, `ID`, `MS`, and `TH` via `zoneLabels.ts` (`D-12`) | ✓ VERIFIED | `frontend/src/utils/zoneLabels.ts:9-95` translates zones 1–9 + Out of Bounds for all 4 languages, with `line2: ''` for single-line Thai and ID/MS center (`Tengah`); `zoneLabels.test.ts` (4/4 tests) passes. |
| 8 | Neither `mockPredictor` nor `onnxFeatures` emits raw `INA`/`MAS`/`THA` or `Tactical DNA` in `differential_badge`, and both populate `differential_meta` (`D-10`, `D-11`) | ✓ VERIFIED | `tactical.ts:46-58` exports `DifferentialMeta`; `mockPredictor.ts:31-38, 236-247` and `onnxFeatures.ts:432-453` emit `differential_meta` and format `differential_badge` via `formatDifferentialBadge`. |
| 9 | Incoming trajectory arc endpoints are trimmed by 34 SVG units at Opp and 30 SVG units at Shuttle/Me with short/zero-chord and non-finite guards (`D-01`, `D-02`) | ✓ VERIFIED | `bezierPath.ts:97-180` trims `34`/`30` (proportional `0.2 * len` for `len < 72` or overlapping trims, tiny vertical fallback for `len < 1`); `bezierPath.test.ts` (13/13 tests) passes. |
| 10 | Incoming trajectory midpoint `B(0.5)` is computed on the quadratic Bezier curve and clamped inside `[-70, 588] × [-70, 1410]` (`D-03`) | ✓ VERIFIED | `bezierPath.ts:167-172` computes exact `0.25*p0 + 0.5*p1 + 0.25*p2` and clamps to `[-70, 588]` and `[-70, 1410]`. |
| 11 | Return pill layouts anchor near landing rings, clamp inside `[-86, 604] × [-84, 1424]`, and nudge vertically (`±48`/`±96`) to eliminate overlap (`D-05`, `D-06`, `D-07`) | ✓ VERIFIED | `bezierPath.ts:186-359` implements `estimateSvgPillWidth` (ignoring Thai combining marks) and `computeReturnPillLayouts` with active-first priority sorting, top-baseline flip (`targetY < 60`), clamping, and vertical collision nudging. |
| 12 | Incoming shot arrow and non-interactive midpoint pill (`pointerEvents="none"`) are completely hidden during Serve Start (`incomingStrokeCode === 10`) (`D-03`, `D-04`) | ✓ VERIFIED | `CourtOverlay.tsx:113-118, 230-271` gates rendering on `incomingStrokeCode !== 10` and sets `pointerEvents="none"` on both arrow and pill; verified in `CourtOverlay.test.tsx` and `App.test.tsx`. |
| 13 | `CourtCanvas` renders localized 9-zone labels (with centered single-line `<tspan dy="0">`) and localized `Me`/`Opp` puck labels across `EN`, `ID`, `MS`, `TH` (`D-12`, `D-13`) | ✓ VERIFIED | `CourtCanvas.tsx:137, 265-303, 476, 504` passes `language` to `getZoneLabelParts(zone, language)`, renders single `<tspan dy="0">` when `line2 === ''`, and localizes court `aria-label` and `puck.opp`/`puck.me`. |
| 14 | `TopCornerControls` displays localized `360px`-safe country playstyle pills while preserving `persona-pill-Neutral|INA|MAS|THA` test IDs (`D-09`) | ✓ VERIFIED | `TopCornerControls.tsx:45-65, 71, 81` uses `getLocalizedPersonaName(item, language, { compact: true })` with `whitespace-nowrap px-2 sm:px-3` and preserves `data-testid="persona-pill-${item}"`. |
| 15 | `CoachingPeekBar` renders plain localized metrics (`Pro Pick XX%`, `Win XX%`), localized stroke names, empty state, and localized differential badges (`D-11`, `D-12`, `D-13`) | ✓ VERIFIED | `CoachingPeekBar.tsx:74-84, 100-102, 126, 228, 244, 252, 289-307` uses `t()`, `getLocalizedStrokeName()`, `getZoneLabel()`, `formatDifferentialBadge()`, and `getOfflineStatusLabel()`. |
| 16 | `RadialStrokeWheel` displays natural grassroots stroke names across `EN`/`ID`/`MS`/`TH`, and `AudioCueBanner` localizes Voice/Visual Cue badges (`D-12`, `D-13`) | ✓ VERIFIED | `RadialStrokeWheel.tsx:60-128` uses `getLocalizedStrokeName(stroke.code, language)` and `t('wheel.*')`; `AudioCueBanner.tsx:38-40` uses `t('audio.visualCue'/'audio.voiceCue', language)`. |
| 17 | `SettingsDrawer` places the 4-language switcher prominently near the top before score steppers and eliminates all forbidden jargon (`D-10`, `D-12`, `D-14`) | ✓ VERIFIED | `SettingsDrawer.tsx:181-203` places `language-selector-section` directly before `score-steppers-grid` (`line 206`); all labels, `<select>` options, status badges, and reset dialog use `t()` and `getLocalizedStrokeName()`. |
| 18 | All 4 lazy modals (`CourtCalibrationModal`, `LiveCameraModal`, `VideoAnalysisModal`, `DrillPlanModal`) render plain 4-language copy with zero `DLT`/`homography`/`reprojection`/`TTS`/`Tier-2`/`(v2)` jargon (`D-10`, `D-12`, `D-13`) | ✓ VERIFIED | All 4 modals inspected line-by-line; all accept `language`, localize headings/buttons/errors/strokes/zones (`getZoneLabel`, `getLocalizedStrokeName`), and map camera/upload errors to plain guidance. |
| 19 | `App.tsx` wires `opponentX`, `opponentY`, `incomingStrokeCode`, and `language` to `CourtOverlay`, and propagates `language={board.language}` to `CourtCanvas`, chrome controls, and all 4 lazy modals (`D-01`, `D-04`, `D-08`, `D-12`) | ✓ VERIFIED | `App.tsx:87-135, 172-205, 247-322` passes `opponentX`, `opponentY`, `incomingStrokeCode`, and `language` to `CourtOverlay` and `language={board.language}` to every child component and modal. |
| 20 | Tapping `#1`/`#2`/`#3` return pill updates `activeRank` and `CoachingPeekBar` header without auto-expanding the drawer; Row 4 Action Strip renders localized `Change Shot · {Stroke}` and `Reset Rally` (`D-08`, `D-12`, `D-13`) | ✓ VERIFIED | `App.tsx:133, 155, 162-167` wires `onSelectRank={board.setActiveRank}` (leaving `isDrawerExpanded` untouched) and localizes Action Strip; verified end-to-end in `App.test.tsx`. |
| 21 | Full Vitest suite, `tsc --noEmit`, and `npm run build` pass with main-shell gzipped JS `<= 200 KB` | ✓ VERIFIED | Independently executed: **30/30 test files, 172/172 tests passed**, `tsc --noEmit` exited 0, `npm run build` exited 0 with `dist/assets/index-D4JRmwBO.js` at **107.28 kB gzipped** (92.72 KB headroom). |

**Score:** 21/21 truths verified

### Required Artifacts

| Artifact | Expected | Status | Details |
|----------|----------|--------|---------|
| `frontend/src/i18n/translations.ts` | Typed 4-language dictionary & helpers | ✓ VERIFIED | 929 lines; exports `TranslationKey`, `ALL_TRANSLATION_KEYS`, `t`, `getLocalizedStrokeName`, `getLocalizedPersonaName`, `formatDifferentialBadge`, `getOfflineStatusLabel`; imported across all chrome, court, predictor, and modal files. |
| `frontend/src/i18n/translations.test.ts` | Unit tests for key parity, zero jargon, helpers | ✓ VERIFIED | Exists and passes (7/7 tests). |
| `frontend/src/utils/zoneLabels.ts` | 4-language 9-zone plain-language labels | ✓ VERIFIED | 95 lines; exports `getZoneLabelParts`, `getZoneLabel`; wired into `CourtCanvas`, `CoachingPeekBar`, `DrillPlanModal`. |
| `frontend/src/types/tactical.ts` | `DifferentialMeta` interface on `TacticalRecommendation` | ✓ VERIFIED | Exports `DifferentialMeta` (`line 46`) and `differential_meta?: DifferentialMeta \| null` (`line 57`). |
| `frontend/src/utils/bezierPath.ts` | Incoming arc trimming/midpoint & return pill layout math | ✓ VERIFIED | 359 lines; exports `getConfidenceColor`, `buildTrajectoryPath`, `buildIncomingTrajectory`, `estimateSvgPillWidth`, `computeReturnPillLayouts`; wired into `CourtOverlay.tsx`. |
| `frontend/src/utils/bezierPath.test.ts` | Unit tests for trimming, clamping, collision separation | ✓ VERIFIED | Exists and passes (13/13 tests). |
| `frontend/src/components/CourtOverlay.tsx` | Incoming arrow + pill, 3 return arrowheads, static rings, tappable pills | ✓ VERIFIED | 482 lines; renders `incoming-shot-arrow`, `incoming-shot-label`, `target-ring-{rank}`, `return-pill-{rank}`; wired in `App.tsx`. |
| `frontend/src/components/CourtCanvas.tsx` | 4-language 9-zone & `Me`/`Opp` puck labels | ✓ VERIFIED | 509 lines; calls `getZoneLabelParts(zone, language)` and `t('puck.me'/'puck.opp', language)`; wired in `App.tsx`. |
| `frontend/src/components/TopCornerControls.tsx` | Localized `360px`-safe country playstyle pills | ✓ VERIFIED | 88 lines; calls `getLocalizedPersonaName(..., { compact: true })`; wired in `App.tsx`. |
| `frontend/src/components/CoachingPeekBar.tsx` | Localized Pro Pick / Win metrics & differential badge | ✓ VERIFIED | 323 lines; calls `t()`, `getLocalizedStrokeName()`, `formatDifferentialBadge()`, `getOfflineStatusLabel()`; wired in `App.tsx`. |
| `frontend/src/components/RadialStrokeWheel.tsx` | Localized natural grassroots stroke grid | ✓ VERIFIED | 133 lines; calls `getLocalizedStrokeName()` and `t('wheel.*')`; wired in `App.tsx`. |
| `frontend/src/components/SettingsDrawer.tsx` | Prominent top language selector & jargon-free settings | ✓ VERIFIED | 602 lines; `language-selector-section` precedes `score-steppers-grid`; 0 jargon strings; wired in `App.tsx`. |
| `frontend/src/components/AudioCueBanner.tsx` | Localized Voice/Visual Cue badge | ✓ VERIFIED | 45 lines; calls `t('audio.voiceCue'/'audio.visualCue', language)`; wired in `App.tsx`. |
| `frontend/src/components/CourtCalibrationModal.tsx` | Plain-language 4-language Court Line Setup modal | ✓ VERIFIED | 448 lines; localized via `t('calibration.*')` + local 4-lang copy; 0 user-facing jargon; lazy-loaded in `App.tsx`. |
| `frontend/src/components/LiveCameraModal.tsx` | Plain-language 4-language Live Camera Coach modal | ✓ VERIFIED | 463 lines; localized via `t('camera.*')`, `t('settings.*')`, `getLocalizedStrokeName()`; 0 user-facing jargon; lazy-loaded in `App.tsx`. |
| `frontend/src/components/VideoAnalysisModal.tsx` | Plain-language 4-language Match Video Analysis modal | ✓ VERIFIED | 486 lines; localized via `t('video.*')`, `getLocalizedStrokeName()`; 0 `Tier-2`/`(v2)` strings; lazy-loaded in `App.tsx`. |
| `frontend/src/components/DrillPlanModal.tsx` | Plain-language 4-language Practice Drills modal | ✓ VERIFIED | 210 lines; localized via `t('drills.*')`, `getLocalizedStrokeName()`, `getZoneLabel()`; lazy-loaded in `App.tsx`. |
| `frontend/src/App.tsx` | End-to-end wiring of incoming shot props & `language` | ✓ VERIFIED | 325 lines; wires `opponentX`, `opponentY`, `incomingStrokeCode`, and `language={board.language}` across shell, court, and all 4 modals. |

### Key Link Verification

| From | To | Via | Status | Details |
|------|----|-----|--------|---------|
| `mockPredictor.ts` | `tactical.ts` / `translations.ts` | `differential_meta` + `formatDifferentialBadge` | ✓ WIRED | Lines 8, 31-38, 236-247 populate both fields cleanly. |
| `onnxFeatures.ts` | `tactical.ts` / `translations.ts` | `differential_meta` + `formatDifferentialBadge` | ✓ WIRED | Lines 8, 432-453 populate both fields cleanly. |
| `CourtOverlay.tsx` | `bezierPath.ts` | `buildIncomingTrajectory`, `computeReturnPillLayouts`, `estimateSvgPillWidth` | ✓ WIRED | Lines 5-11, 123, 137, 171 invoke all geometry helpers and render outputs. |
| `CourtOverlay.tsx` | `translations.ts` | `getLocalizedStrokeName`, `t` | ✓ WIRED | Lines 3, 131, 157, 234, 430 localize incoming label, return pills, and ARIA labels. |
| `CourtCanvas.tsx` | `zoneLabels.ts` / `translations.ts` | `getZoneLabelParts(zone, language)`, `t` | ✓ WIRED | Lines 4, 8, 137, 267, 476, 504 render localized zones and pucks. |
| `SettingsDrawer.tsx` | `translations.ts` | `t`, `getLocalizedStrokeName`, `getOfflineStatusLabel` | ✓ WIRED | Lines 6-10 used throughout all drawer controls and `<select>` options. |
| `CoachingPeekBar.tsx` | `translations.ts` / `zoneLabels.ts` | `t`, `getLocalizedStrokeName`, `formatDifferentialBadge`, `getZoneLabel` | ✓ WIRED | Lines 14-19, 27, 100-102, 126-131, 289-307 render live localized coaching data. |
| `App.tsx` | `CourtOverlay.tsx` | `opponentX`, `opponentY`, `incomingStrokeCode`, `language`, `onSelectRank` | ✓ WIRED | Lines 122-134 pass all reactive `board.query` coordinates, stroke code, language, and `board.setActiveRank`. |
| `App.tsx` | `CourtCanvas.tsx` + chrome + 4 modals | `language={board.language}` | ✓ WIRED | Lines 91, 105, 116, 175, 190, 201, 251, 262, 285, 308 propagate `board.language` everywhere. |

### Data-Flow Trace (Level 4)

| Artifact | Data Variable | Source | Produces Real Data | Status |
|----------|---------------|--------|--------------------|--------|
| `CourtOverlay.tsx` | `recommendation`, `opponentX/Y`, `incomingStrokeCode`, `activeRank`, `language` | `App.tsx` → `useTacticalBoard()` (ONNX/Mock predictor + pointer drags + stroke wheel + localStorage language) | Yes — reactive ML/mock predictions & live user state | ✓ FLOWING |
| `CourtCanvas.tsx` | `query`, `activeTargetZone`, `language` | `App.tsx` → `useTacticalBoard()` | Yes — live meter coordinates, active candidate zone, and persisted language | ✓ FLOWING |
| `CoachingPeekBar.tsx` | `recommendation`, `activeRank`, `language`, `offlineState`, `latencyMs` | `App.tsx` → `useTacticalBoard()` + `useOfflineStatus()` | Yes — real predictor outputs, `differential_meta`, latency, and SW status | ✓ FLOWING |
| `TopCornerControls.tsx` / `SettingsDrawer.tsx` | `persona`, `language`, `theme`, scores, `ballRound`, `incomingCode` | `App.tsx` → `useTacticalBoard()` | Yes — bidirectional interactive state persisted in `localStorage` | ✓ FLOWING |

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
|----------|---------|--------|--------|
| Full frontend unit & integration test suite | `cd frontend && npx vitest run` | `30 passed (30)`, `172 passed (172)` in 42.46s | ✓ PASS |
| TypeScript strict compile check | `cd frontend && npx tsc --noEmit` | Exit code 0 (0 errors) | ✓ PASS |
| Production Vite PWA build & `<= 200 KB` gzipped main-shell guardrail | `cd frontend && npm run build` | Exit code 0; `dist/assets/index-D4JRmwBO.js` = `363.82 kB` raw / **`107.28 kB` gzipped** (`92.72 KB` under budget); lazy modals `3.10–9.55 kB` gzipped | ✓ PASS |
| User-facing jargon & debt-marker scan | `rg -n -i --glob '!*.test.*' '(DLT\|homography\|reprojection\|TTS\|Tier-2\|PII\|Acting Score\|Ball Round\|\(v2\|Tactical DNA\|Preview Engine\|Warming AI)' src/components/ src/App.tsx src/i18n/ src/hooks/useOfflineStatus.ts src/engine/mockPredictor.ts src/engine/onnxFeatures.ts` | 0 user-facing jargon matches (only internal TS identifiers `loadStoredHomography`, `solveHomographyDLT`, `maxReprojectionErrorM`); 0 debt markers (`TBD`/`FIXME`/`XXX`/`TODO`/`HACK`/`PLACEHOLDER`) | ✓ PASS |

### Requirements Coverage

| Requirement | Source Plan | Description | Status | Evidence |
|-------------|-------------|-------------|--------|----------|
| `UX-01` | 16-02, 16-03, 16-05 | Render a distinct incoming shot arrow (Opponent → Shuttle) with a clear stroke label so players immediately see what shot came over the net | ✓ SATISFIED (visual check in Human Verification) | `bezierPath.ts` (`buildIncomingTrajectory`), `CourtOverlay.tsx` (`incoming-shot-arrow`, `incoming-shot-label`, Serve Start hiding), `App.tsx` wiring, passing Vitest suites. |
| `UX-02` | 16-02, 16-03, 16-05 | Render numbered (`#1`, `#2`, `#3`) predicted return arrows with arrowheads on all 3 options, clear landing target rings, and compact tappable percentage pill badges (win probability % + shot name) synchronized with the coaching bar | ✓ SATISFIED (visual/touch check in Human Verification) | `bezierPath.ts` (`computeReturnPillLayouts`), `CourtOverlay.tsx` (arrowheads on all 3, `target-ring-{rank}`, `return-pill-{rank}`), `App.tsx` sync without auto-expanding `CoachingPeekBar`. |
| `UX-03` | 16-01, 16-03, 16-04, 16-05 | Replace all cryptic acronyms and developer jargon (`DLT homography`, `TTS`, `Tier-2`, `PII`, `Acting Score`, `Ball Round`, raw `INA`/`MAS`/`THA` codes, `(v2 Preview)`) with plain, intuitive coaching language localized across all 4 languages (`EN`, `ID`, `MS`, `TH`) via a lightweight zero-dependency dictionary | ✓ SATISFIED (visual/linguistic check in Human Verification) | `translations.ts`, `zoneLabels.ts`, `DifferentialMeta`, 0 user-facing jargon matches, 0 added npm packages, full UI/modal coverage across `EN`/`ID`/`MS`/`TH`. |

**Orphaned requirements check:** `REQUIREMENTS.md` maps exactly `UX-01`, `UX-02`, and `UX-03` to Phase 16 — all 3 are claimed by plans and verified. Zero orphaned requirements.

### Anti-Patterns Found

| File | Line | Pattern | Severity | Impact |
|------|------|---------|----------|--------|
| `frontend/src/drills/drillGenerator.ts` | 46-58 | `WEEK_FOCUS_TITLES` and `PROGRESSIVE_RECOVERY_CUES` remain English-only coaching phrases (not modified in Phase 16; `AUDIO_CALLOUTS_BY_STROKE`, modal chrome, stroke names, and zone names are 4-language) | ℹ️ Info | Contains zero technical jargon; minor enhancement opportunity if full drill-card prose translation is desired later. |

### Human Verification Required

### 1. On-Court Incoming Arrow & Top-3 Return Pill Legibility (360×640, Green & Dark Themes)

**Test:** Run `cd frontend && npm run preview` and open the built PWA at `360×640` mobile portrait in both **Tournament Green** and **Broadcast Dark** themes. Drag the `Me` and `Opp` pucks across the court and switch between `EN`, `ID`, `MS`, and `TH`.
**Expected:** The cobalt dashed incoming shot arrow (`Opp -> Shuttle`) and its midpoint pill (`↓ Clear` / `↓ Lob` / `↓ เคลียร์`) stand out cleanly from the green/amber/orange `#1`/`#2`/`#3` return arrows. All 3 return pills (`#N Shot · XX%`) stay clamped inside the court frame without overlapping each other or clipping Thai vowel/tone diacritics.
**Why human:** Visual contrast, SVG glyph metrics (especially Thai combining diacritics), and perceptual clarity on a compact 360px screen cannot be verified programmatically in JSDOM.

### 2. 360px Header Playstyle Pills & 4-Language Grassroots Copy Quality

**Test:** Open **Coaching Settings** at `360px` width and switch **Coaching Language** through `EN`, `ID`, `MS`, and `TH`, inspecting the Header Bar, Row 4 Action Strip, `CoachingPeekBar`, `RadialStrokeWheel`, `SettingsDrawer`, and the 4 modals (`Court Line Setup`, `Live Camera Coach`, `Match Video Analysis`, `Practice Drills`).
**Expected:** The 4 country playstyle pills (`All`/`Indonesia`/`Malaysia`/`Thailand`, `Semua`/..., `ทั้งหมด`/`อินโดฯ`/`มาเลย์`/`ไทย`) and Settings button fit cleanly on one header row with zero horizontal overflow; all visible labels read naturally to grassroots badminton players/coaches with zero technical jargon.
**Why human:** Real browser horizontal layout fit across 4 scripts and naturalness of grassroots `ID`/`MS`/`TH` coaching terminology require human visual and linguistic judgment.

### 3. Touch Interaction on Return Pill Badges & Serve Start Behavior

**Test:** Tap `#2` and `#3` return pill badges directly on the court, then open the stroke picker and select **Serve Start** (`code 10`).
**Expected:** Tapping `#2` or `#3` highlights that return trajectory and updates the collapsed `CoachingPeekBar` header without dragging `Me`/`Opp` pucks or auto-expanding the coaching drawer. Selecting **Serve Start** immediately hides the incoming shot arrow and midpoint pill while keeping the 3 serve placement arrows visible.
**Why human:** Touch target comfort and pointer-event isolation feel on real mobile browsers require interactive confirmation.

### Gaps Summary

No programmatic gaps or blockers found. All 21/21 must-have truths, artifacts, key links, data-flow traces, jargon scans, Vitest tests (`172/172`), TypeScript checks, and `<= 200 KB` gzipped bundle checks (`107.28 KB`) passed. Status is `human_needed` solely for the 3 visual, linguistic, and touch-ergonomics checks listed above.

---

_Verified: 2026-12-04T02:58:00Z_
_Verifier: the agent (gsd-verifier)_
