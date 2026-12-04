# Phase 16: Intuitive Shot Visualization & Plain-Language Localized UX - Context

**Gathered:** 2026-12-04
**Status:** Ready for planning

<domain>
## Phase Boundary

Make the tactical court and entire user interface immediately intuitive to grassroots players and school coaches across Southeast Asia (`UX-01`, `UX-02`, `UX-03`):
- Render a distinct **incoming shot arrow** (Opponent → Shuttle) with a clear localized stroke label so users instantly see what shot came over the net.
- Render **numbered (`#1`, `#2`, `#3`) predicted return arrows** with arrowheads on all 3 options, clear landing target rings, and compact tappable percentage pill badges (win probability `%` + localized shot name) synchronized with `CoachingPeekBar`.
- Replace all cryptic acronyms and developer jargon (`DLT homography`, `TTS`, `Tier-2`, `PII`, `Acting Score`, `Ball Round`, raw `INA`/`MAS`/`THA` codes, `(v2)` / `(v2 Preview)`) with friendly grassroots coaching language localized across all 4 languages (`EN`, `ID`, `MS`, `TH`) via a lightweight, zero-dependency local TypeScript dictionary.

Out of scope for Phase 16: Persistent collapsible split / mini-player dock for Live Camera and Video Analysis (Phase 17); automated multi-viewport Playwright QA suite and real-device grassroots QA protocol (Phase 18); heavy third-party i18n or animation libraries (`i18next`, `framer-motion`).

</domain>

<decisions>
## Implementation Decisions

### Incoming Shot Arrow & Label (`UX-01`)
- **D-01:** Style the incoming shot arrow (Opponent → Shuttle) as a **cobalt/sky-blue dashed curved arc** matching the Phase 15 `Opp` puck color so it visually ties to the opponent and never clashes with green/amber/orange return arrows.
- **D-02:** Trim the incoming arrow endpoints cleanly at the outer edges of the `Opp` and `Shuttle`/`Me` pucks so arrowheads are never covered by markers.
- **D-03:** Place a **compact, non-interactive cobalt-tinted pill** at the incoming arc midpoint showing a directional incoming icon + localized stroke name (e.g., `↓ Clear`, `↓ Lob`, `↓ เคลียร์`), with `pointerEvents="none"` so it never interferes with puck dragging.
- **D-04:** **Hide the incoming shot arrow during Serve Start (`incoming_core_type_code === 10`)**, since no opponent shot has arrived yet — displaying only the 3 serve placement arrows.

### Return Arrows & Tappable Pill Badges (`UX-02`)
- **D-05:** Retain **win-probability confidence colors** (`#22C55E` green `>= 60%`, `#F59E0B` amber `45–59%`, `#F97316` orange `< 45%`) synced with `CoachingPeekBar` across all 3 return arrows. Differentiate hierarchy by rendering the active option as a **thick solid arrow + bright arrowhead + pulsing target reticle**, and inactive alternatives as **dashed, lower-opacity arrows with arrowheads + smaller static landing rings**.
- **D-06:** Render tappable pill badges for all 3 return options formatted as **`#N Shot · XX%`** (e.g., `#1 Smash · 72%`, `#2 Drop · 61%`, `#3 Clear · 54%`), with the active pill styled at full contrast/emphasis and inactive pills slightly smaller/translucent so all 3 options are readable at a glance without tapping.
- **D-07:** Anchor each `#1`/`#2`/`#3` pill badge near its **landing target ring** (offset slightly above/below) with **automatic SVG viewBox clamping and vertical nudge separation** when two landing points are close together so pills never overlap each other or clip outside the court frame on `360px` screens.
- **D-08:** Tapping any `#1`/`#2`/`#3` pill badge (or alternative arrow) on the court **selects that `activeRank` and synchronizes the court overlay + `CoachingPeekBar` header without auto-opening the expanded drawer**, keeping the court unobstructed while comparing options.

### Plain-Language Copy & Playstyle Names (`UX-03`)
- **D-09:** Replace the top-left regional playstyle pill labels (`Neutral`, `INA`, `MAS`, `THA`) with **plain localized country names** (`All`, `Indonesia`, `Malaysia`, `Thailand` in `EN`, and their natural equivalents in `ID`/`MS`/`TH`) using compact responsive sizing so all 4 fit cleanly on a `360px` header row alongside the Settings button (preserving `data-testid="persona-pill-Neutral|INA|MAS|THA"`).
- **D-10:** Replace all developer/ML jargon across Settings, Coaching Bar, and Modals with **friendly grassroots coaching terminology** and remove all `(v2)` / `(v2 Preview)` suffixes:
  - `Acting Score` / `Opponent Score` → **My Score** / **Opponent Score**
  - `Ball Round` → **Rally Shot #**
  - `4-Point Court Calibration (v2)` / `3×3 DLT homography matrix` → **Court Line Setup** / plain instruction to tap the 4 singles court corners so the camera matches the court
  - `Voice Coaching (TTS)` / `TTS Ready` → **Voice Coaching** / **Voice Ready**
  - `Tier-2` / `Zero PII or device IDs` / `Anonymous Telemetry` → **Online Sync** / **No personal data or device IDs saved** / **Share Anonymous Practice Stats**
  - `Live Camera (v2)` / `Video Analysis (v2 Preview)` / `Personalized Drills (v2)` → **Live Camera Coach** / **Match Video Analysis** / **Practice Drills**
- **D-11:** Rewrite `CoachingPeekBar` expanded card metrics and regional badge to plain localized labels: **`Pro Pick XX%`** (replacing `Shot XX%`) + **`Win XX%`**, and localized playstyle differential copy such as **`+15% Net Shot (Indonesia style)`** (eliminating raw `INA`/`MAS`/`THA` codes from `mockPredictor.ts` / `onnxPredictor.ts` / UI).

### 4-Language Localization Scope (`EN`, `ID`, `MS`, `TH`) (`UX-03`)
- **D-12:** Build a **zero-dependency local TypeScript i18n dictionary** providing **full UI coverage** across `EN`, `ID`, `MS`, and `TH` — covering the court (9 zone labels via `zoneLabels.ts`, `Me`/`Opp` puck labels, incoming & return shot pills), Header Bar, Row 4 Action Strip, `CoachingPeekBar`, `RadialStrokeWheel`, `SettingsDrawer`, `AudioCueBanner`, and all 4 modals (`CourtCalibrationModal`, `LiveCameraModal`, `VideoAnalysisModal`, `DrillPlanModal`).
- **D-13:** Localize the 10 badminton stroke names using **natural grassroots badminton terms** spoken by local SEA coaches (e.g., `ID`: `Smes`, `Lob`, `Dropshot`, `Netting`, `Drive`, `Servis Pendek/Panjang`; `MS`: `Smesy`, `Lob`, `Drop`, `Jaring`, `Servis Pendek/Panjang`; `TH`: `ตบ`, `เคลียร์`, `หยอด`, `หน้าเน็ต`, `ดาด`, `เสิร์ฟสั้น/ยาว`), keeping them concise enough for `360px` court pills.
- **D-14:** Keep the **language switcher (`EN` / `ID` / `MS` / `TH`) inside `SettingsDrawer`** (positioned prominently near the top of Settings and persisted in `localStorage`) so the `360px` Header Bar remains uncluttered for the 4 country playstyle pills and Settings button.

### the agent's Discretion
- Exact TypeScript dictionary module layout (e.g., `frontend/src/i18n/` with typed `t(key, language, params?)`, stroke-name helper, persona-name helper, and `zoneLabels.ts` integration) while keeping bundle overhead minimal (`<= 200 KB` gzipped main-shell budget).
- Exact SVG pill dimensions, font sizing, rounded-rect padding, dark/light contrast styling on the emerald mat, and collision-nudge math in `CourtOverlay.tsx` / `bezierPath.ts`.
- Updating existing Vitest unit tests whose text assertions match old jargon strings (`Acting Score`, `Ball Round`, `TTS Ready`, `(v2 Preview)`, `INA`, etc.) to assert the new plain-language localized strings while keeping `data-testid` hooks intact.

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Milestone & Phase Requirements
- `.planning/ROADMAP.md` — Phase 16 goal, dependencies, and 3 success criteria
- `.planning/REQUIREMENTS.md` — `UX-01`, `UX-02`, `UX-03`, and out-of-scope guardrails (`<= 200 KB` gzipped main shell, no `i18next` / `framer-motion` / `d3`)
- `.planning/PROJECT.md` — Grassroots Southeast Asia (`ID`/`MS`/`TH`) context, offline-first PWA constraint, budget mobile phones
- `.planning/phases/14-codebase-reliability-fixes-zero-clipping-mobile-shell/14-CONTEXT.md` — Locked 4-row `h-[100dvh]` shell, single-row Action Strip, 2-column `RadialStrokeWheel`, overlay `CoachingPeekBar`
- `.planning/phases/15-authentic-bwf-tournament-court-visual-redesign/15-CONTEXT.md` — BWF Broadcast Arena palette, `Me` (amber/gold) & `Opp` (cobalt/sky blue) tokens, 9-zone plain-language grid (`zoneLabels.ts` language hook), Green/Dark theme tokens

### Primary Source Files Affected
- `frontend/src/components/CourtOverlay.tsx` — Incoming Opponent → Shuttle dashed cobalt arc + midpoint pill label, `#1`/`#2`/`#3` return arrows with arrowheads on all 3, static alternative landing rings, tappable `#N Shot · XX%` pill badges with clamping & overlap separation
- `frontend/src/utils/bezierPath.ts` — Trajectory curve math, endpoint trimming, arc midpoint calculation, win-probability confidence colors
- `frontend/src/utils/zoneLabels.ts` — Extend `getZoneLabelParts()` / `getZoneLabel()` with `ID`, `MS`, `TH` 9-zone translations
- `frontend/src/App.tsx` — Pass `opponentX`, `opponentY`, `incomingStrokeCode`, and `language` to `CourtOverlay`, `CourtCanvas`, `TopCornerControls`, `RadialStrokeWheel`, and modals; localize Action Strip (`Change Shot` / `Reset Rally`)
- `frontend/src/components/CourtCanvas.tsx` — Pass `language` to `getZoneLabelParts()` and localize `Me` / `Opp` puck labels
- `frontend/src/components/TopCornerControls.tsx` — Localized country playstyle pills (`All`, `Indonesia`, `Malaysia`, `Thailand`) fitting `360px` with zero overflow
- `frontend/src/components/CoachingPeekBar.tsx` — Localized plain-language labels (`Pro Pick XX%`, `Win XX%`, localized differential badge, status labels, empty state)
- `frontend/src/components/RadialStrokeWheel.tsx` — Localized natural grassroots stroke names & sheet copy
- `frontend/src/components/SettingsDrawer.tsx` — Localized plain-language coaching copy (zero `DLT`, `TTS`, `Tier-2`, `PII`, `Acting Score`, `Ball Round`, `(v2)` jargon); prominent language selector
- `frontend/src/components/AudioCueBanner.tsx` — Localized labels if any
- `frontend/src/components/CourtCalibrationModal.tsx`, `LiveCameraModal.tsx`, `VideoAnalysisModal.tsx`, `DrillPlanModal.tsx` — Full 4-language plain-language localization & jargon removal
- `frontend/src/engine/mockPredictor.ts` & `frontend/src/engine/onnxPredictor.ts` — Ensure `differential_badge` (or structured differential fields) avoids leaking raw `INA`/`MAS`/`THA` codes

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- `frontend/src/utils/zoneLabels.ts`: Already designed in Phase 15 with `getZoneLabelParts(zone, language)` and `getZoneLabel(zone, language)` signature ready for `id`/`ms`/`th` dictionaries without changing call sites.
- `frontend/src/utils/bezierPath.ts`: Already exports `getConfidenceColor(winProb)` and `buildTrajectoryPath(startX, startY, endX, endY, rank)` — can cleanly add midpoint sampling, endpoint trimming, and incoming arc helpers.
- `frontend/src/config/policyConfig.ts`: Canonical `STROKE_OPTIONS` (codes `0..9` + `10` Serve Start) — can pair with a `getLocalizedStrokeName(code, language)` dictionary helper.
- `frontend/src/utils/themeTokens.ts`: Unified Green (Warm-Neutral Light) and Dark (Matte Broadcast Slate) theme tokens from Phase 15.

### Established Patterns
- Zero external i18n/animation libraries — all localization must live in a lightweight, tree-shakable TypeScript module to stay well under `<= 200 KB` gzipped main shell (currently ~`99 KB`).
- `CourtOverlay.tsx` renders inside `CourtCanvas`'s SVG `VIEWBOX` (`-100 -100 718 1540`) and already uses `onPointerDown={(e) => e.stopPropagation()}` + `onClick` on alternative arrows so tapping never drags pucks — reuse this exact pattern for `#1`/`#2`/`#3` pill badges.
- Existing `data-testid` attributes (`trajectory-arrow-{rank}`, `target-reticle`, `target-zone-highlight`, `persona-pill-{item}`, `candidate-card-{rank}`, `stroke-option-{code}`, `court-action-strip`, `coaching-peek-bar`) should be preserved alongside new test IDs (e.g., `incoming-shot-arrow`, `incoming-shot-label`, `return-pill-{rank}`).

### Integration Points
- `App.tsx` already holds `board.language` (`'en' | 'id' | 'ms' | 'th'`), `board.query.opponent_x_m`, `board.query.opponent_y_m`, `board.query.incoming_core_type_code`, and `board.setActiveRank`, so wiring incoming arrow props and `language` into `CourtOverlay`, `CourtCanvas`, `TopCornerControls`, `RadialStrokeWheel`, and the 4 lazy modals requires no new global state library.
- `useOfflineStatus.ts` (`OFFLINE_STATUS_META`) currently holds hardcoded English status labels (`Offline Ready`, `Preview Mode`, etc.) — should be mapped through the i18n dictionary so status pills localize cleanly too.

</code_context>

<specifics>
## Specific Ideas

- Incoming shot arrow visually mirrors the Phase 15 cobalt/sky-blue `Opp` puck so players immediately read "Blue = Opponent's incoming shot; Green/Amber/Orange `#1`/`#2`/`#3` = My return options".
- Stroke names in `ID`, `MS`, and `TH` should sound like a real Southeast Asian grassroots badminton coach on court (`Smes`, `Dropshot`, `Netting`, `Smesy`, `Jaring`, `ตบ`, `หยอด`, `หน้าเน็ต`), not robotic literal translations.
- Every single cryptic engineering term (`DLT homography`, `TTS`, `Tier-2`, `PII`, `Acting Score`, `Ball Round`, raw `INA`/`MAS`/`THA`, `(v2 Preview)`) must be completely gone from the UI across all 4 languages, preparing cleanly for Phase 18's automated Playwright jargon-leak checks.

</specifics>

<deferred>
## Deferred Ideas

None — discussion stayed within phase scope.

</deferred>

---

*Phase: 16-intuitive-shot-visualization-plain-language-localized-ux*
*Context gathered: 2026-12-04*
