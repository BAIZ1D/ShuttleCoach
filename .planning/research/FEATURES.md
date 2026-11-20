# Feature Research

**Domain:** Mobile-First Badminton Tactical Coaching PWA (v2.1 Mobile UX Overhaul, Visual Redesign & Reliability)
**Researched:** 2026-11-20
**Confidence:** HIGH (grounded in direct audit of `frontend/src/`, `models/onnx/policy_config.json`, and BWF/mobile PWA UX standards)

---

## Feature Landscape

### Table Stakes (Users Expect These)

Features grassroots players and school coaches assume work out of the box on a smartphone. Missing or broken items here make the app feel buggy, illegible, or unplayable on real phones.

| Feature | Why Expected | Complexity | Notes |
|---------|--------------|------------|-------|
| **Zero-clipping mobile viewport architecture (360px–428px+)** | Entry-level Android phones in rural SEA (360×640, 360×800) and notched iPhones (375×812, 390×844) must show the entire court and all controls with zero horizontal scroll, cut-off modals, or notch overlap. | MEDIUM | Currently `index.html:7` sets `viewport-fit=cover`, yet `TopCornerControls.tsx:26` (`fixed top-3`) and `CoachingPeekBar.tsx:85` (`fixed bottom-0`) omit `env(safe-area-inset-top/bottom)`. `RadialStrokeWheel.tsx:48` hardcodes `328px` + `64px` padding = `392px`, clipping on 360px screens. `App.tsx:107` duplicates `CourtCanvas.tsx:336` `"Change Shot"` trigger. |
| **Authentic BWF Tournament Court visual layout** | Players and coaches instantly orient themselves on a recognizable BWF tournament green/teal court mat with crisp white regulation lines, net tape/posts, and clear singles vs. doubles alley contrast. | MEDIUM | Replace flat `green-900`/`#1B6B3A` fills (`CourtCanvas.tsx:26-30`) with tournament emerald/teal mat + darker arena apron, solid white regulation court lines with subtle alley dimming for singles focus, and realistic net band/posts. |
| **9 clearly divided & readable tactical court zones** | Coaches teach badminton using the 9-box court grid (Front/Mid/Back × Left/Center/Right). Faint `0.18` opacity dashed lines and `0.28` opacity digits (`CourtCanvas.tsx:174,191`) are invisible outdoors in sunlight. | LOW | Upgrade far-court 3×3 grid dividers to crisp high-contrast tactical guides with legible zone badges (`FL/FC/FR` or localized short labels + zone number) and clear active-zone highlighting that never obscures player pucks or landing targets. |
| **Distinct incoming-shot arrow on the court** | Without an incoming trajectory from Opponent → Player/Shuttle, users cannot visually connect the selected incoming shot (`clear`, `smash`, `drop`) to the recommended return. | MEDIUM | `CourtOverlay.tsx` currently renders zero incoming-shot visuals. Add a visually distinct incoming arrow (e.g., cool cyan/white dashed or tapered vector from `opponent` puck to `shuttle`/`player` impact point) labeled with the localized incoming shot name. |
| **Numbered (`#1`, `#2`, `#3`) return arrows with win % badges** | Coaches need to compare Top-3 tactical options directly on the court without opening a drawer. Currently `CourtOverlay.tsx:178` omits arrowheads on `#2`/`#3` and all three can render identical green (`#22C55E`) with zero labels. | MEDIUM | Render all Top-3 return arrows with distinct visual hierarchy (solid `#1`, medium `#2`, subtle `#3`), arrowheads on all three, and compact non-overlapping pill badges showing `#1 68%`, `#2 54%`, `#3 47%` anchored near each arrow's landing target or midpoint. |
| **Plain-language, fully localized UI (`EN`/`ID`/`MS`/`TH`)** | Switching language in `SettingsDrawer.tsx:325` currently translates only the 1-line coaching tip (`policy_config.json`), leaving 95%+ of buttons, headers, zone names, and modals in English technical jargon (`DLT homography`, `Acting Score`, `Tier-2`, `AUDIO-01`). | MEDIUM | Introduce a lightweight typed `uiCopy` dictionary (`EN`/`ID`/`MS`/`TH`) covering all chrome, controls, stroke names, zone names, and status labels; strip all internal version tags (`v2`), requirement IDs (`AUDIO-01`), and ML/CV acronyms. |
| **Non-blocking, state-preserving Live Camera & Video Analysis dock** | Opening `LiveCameraModal.tsx:129` or `VideoAnalysisModal.tsx:268` currently covers 100% of the court with a dark backdrop, and closing/loading a shot unmounts the modal (`App.tsx:210,242`), killing the camera stream (`LiveCameraModal.tsx:96`) or wiping the extracted video timeline (`VideoAnalysisModal.tsx:433`). | HIGH | Refactor Live Camera and Video Analysis into a persistent, collapsible top split/mini-player dock so the live camera feed or video timeline stays active and updates the tactical court in real time beneath it. |
| **Automated multi-viewport mobile layout verification** | Prevents regressions where a padding change or translated Thai/Indonesian string clips off-screen on 360px phones or overlaps the bottom peek bar. | MEDIUM | Add Playwright mobile viewport tests (`360×640`, `375×667`, `390×844`, `428×926`) asserting zero horizontal overflow (`scrollWidth <= innerWidth`), bounding-box non-overlap for controls, and E2E dock-to-court sync. |

---

### Differentiators (Competitive Advantage)

Features that elevate ShuttleCoach SEA from a generic sports utility to an authentic, court-side grassroots coaching tool tailored for Southeast Asia.

| Feature | Value Proposition | Complexity | Notes |
|---------|-------------------|------------|-------|
| **One-tap Return Option Comparison on Court** | Tapping any `#1`/`#2`/`#3` arrow badge directly on the court promotes it to active, highlights its target zone, updates the bottom coaching cue, and speaks the cue if voice is enabled — enabling instant "what-if" teaching with students. | LOW | Builds directly on `onSelectRank` (`CourtOverlay.tsx:14`) with enlarged 44–48px touch targets around each `#1`/`#2`/`#3` badge pill. |
| **Outdoor / High-Glare Court Contrast & Clean Coaching Chrome** | Grassroots courts in rural SEA are often semi-outdoor or fluorescent-lit school halls. Warm-neutral / deep-slate broadcast-style coaching chrome paired with high-contrast tournament mat greens ensures legibility at arm's length. | LOW | Replaces generic AI neon-dark glassmorphism (`slate-900/95` + `#FACC15` everywhere) with cohesive BWF broadcast-inspired styling (clean surface hierarchy, tabular numerals, WCAG AA/AAA text contrast). |
| **Dock-Integrated Rally Stepper for Video Clips** | In the collapsed Video Analysis mini-dock, coaches can tap `Prev` / `Next` shot buttons to step through an entire rally (`Shot 1 of 6 → Shot 2 of 6`) while watching the player pucks, incoming arrow, and Top-3 returns animate live on the court below. | MEDIUM | Eliminates the broken "open modal → tap Load onto Court → modal closes & loses state" loop in `VideoAnalysisModal.tsx:431-434`. |
| **Contextual Plain-Language Playstyle Badges** | Instead of cryptic `INA`/`MAS`/`THA` pills and `+15% Net Shot under INA`, show human-readable regional styles (`Standard`, `Indonesia · Net Play`, `Malaysia · Attack`, `Thailand · Rally Control`) localized in all 4 languages. | LOW | Directly reinforces ShuttleCoach SEA's unique SEA champion heritage (Ginting, Lee Zii Jia, Kunlavut, Ratchanok) while remaining immediately understandable to beginners. |
| **Real-Device Grassroots Validation Protocol** | A structured, repeatable real-phone QA checklist covering budget Android Chrome, iOS Safari standalone PWA, airplane-mode offline cold start, portrait/safe-area checks, and live camera + TTS unlock. | LOW | Ensures automated Playwright checks are backed by real touch, camera, and speech-synthesis verification on physical hardware. |

---

### Anti-Features (Commonly Requested, Often Problematic)

Features that sound appealing on paper but hurt mobile usability, offline performance, or rural accessibility.

| Feature | Why Requested | Why Problematic | Alternative |
|---------|---------------|-----------------|-------------|
| **3D / Perspective-Tilted Court Canvas** | Looks flashy in screenshots and mimics TV broadcast angles. | Distorts touch hit-testing accuracy on 360px screens, makes far-court zones tiny and un-tappable, increases GPU/battery drain on budget Android phones, and breaks 1:1 metric alignment with `svgToMeters`. | Keep a crisp top-down 2D BWF Tournament Court with rich tournament mat styling, subtle depth cues (net shadow, crisp lines), and exact 1:1 touch precision. |
| **Free-Floating Draggable Picture-in-Picture (PiP) Window** | Users think dragging a floating video box anywhere on screen is flexible. | On 360–428px phones, a floating PiP box constantly blocks either the opponent puck, player puck, or return arrows, and its drag gesture conflicts with `useCourtPointers` multi-touch puck dragging (`touchAction: 'none'`). | Use a **structured collapsible top dock** with 2 clean states (Compact Mini-Bar ~56–64px vs. Split-View ~32–38% height) that resizes the flex container cleanly above the court with zero overlap. |
| **Verbose Paragraph Explanations Inside Court Overlays** | Desire to explain *why* `#1` beats `#2` directly on the court SVG. | Crowds the court with unreadable micro-text, collides with pucks/arrows, and breaks when translated into longer Bahasa Indonesia/Malay or Thai scripts. | Keep court SVG badges strictly minimal (`#1 68%` + target reticle); place the plain-language 1-sentence tactical cue in `CoachingPeekBar` and expandable Top-3 cards. |
| **Exposing Raw ML Diagnostics & Dev Staging Controls in Main Settings** | Engineers want quick access to `Test v2 Staging Handshake`, `reprojection error: 0.0012 m`, `PII batches`, and `ms` latency. | Confuses school coaches and students, bloats `SettingsDrawer` (currently 640 LOC of dense cards), and creates support friction. | Remove `"Test v2 Staging Handshake"` (`SettingsDrawer.tsx:547-556`) from end-user UI (keep in dev/tests); translate status badges to plain language (`Ready Offline`, `Calibrated`) and tuck optional diagnostics behind an unobtrusive collapsible "About / Diagnostics" footer if needed. |
| **Heavy External i18n Framework (`i18next` + HTTP backend)** | Standard enterprise React localization pattern. | Adds 25–40 KB gzipped bundle overhead, async JSON fetch race conditions in offline airplane mode, and overkill for a closed set of ~100–150 UI strings. | Use a zero-dependency typed TypeScript dictionary (`frontend/src/i18n/uiCopy.ts`) bundled directly into the PWA shell (< 4 KB gzipped), guaranteed 100% synchronous and offline-ready. |

---

## Concrete Audit: Cryptic Acronyms, Jargon & Existing Bugs in `frontend/src/`

Direct code inspection surfaced the following exact strings and conflicts that v2.1 must eliminate:

### 1. Cryptic Acronyms & Developer Jargon to Replace

| File & Line | Current UI Copy | Problem | Plain-Language Replacement (EN baseline; localize to ID/MS/TH) |
|-------------|-----------------|---------|----------------------------------------------------------------|
| `TopCornerControls.tsx:15,48` | `Neutral`, `INA`, `MAS`, `THA` | Raw IOC codes with no label explaining they control playing style | `Balanced`, `Indonesia`, `Malaysia`, `Thailand` (with short pill/flag or compact label on 360px) |
| `mockPredictor.ts:30-32` | `+15% Net Shot under INA`, `+15% Smash under MAS`, `+12% Clear & Lob under THA` | Raw multiplier math + country acronym | `Indonesia Style: Net Play Focus`, `Malaysia Style: Attack Focus`, `Thailand Style: Rally Control` |
| `CourtCanvas.tsx:297,331` | `Opp`, `Me` | `Opp` is English slang/abbreviation; unlocalized | `You` / `Rival` (or localized `Kamu` / `Lawan`, `Anda` / `Lawan`, `คุณ` / `คู่แข่ง`) |
| `CoachingPeekBar.tsx:108,193` | `Zone 1` .. `Zone 9` | Abstract numbers with no spatial meaning | Spatial name + number: e.g., `Front-Left (1)`, `Mid-Center (5)`, `Back-Right (9)` |
| `CoachingPeekBar.tsx:157` | `Recover to T-Point` | `T-Point` is insider coaching jargon | `Return to Center` |
| `CoachingPeekBar.tsx:197,202` | `Shot 42%` · `Win 68%` | `Shot 42%` is ambiguous (`classifier_prob` vs win rate) | `Pro Pick 42%` · `Win Chance 68%` (or show primary `68% Win` clearly) |
| `SettingsDrawer.tsx:54-57` | `EN`, `ID`, `MS`, `TH` | Bare ISO codes | `English`, `Indonesia`, `Melayu`, `ไทย` |
| `SettingsDrawer.tsx:196` | `Acting Score` | Raw ShuttleSet dataset column name | `Your Score` |
| `SettingsDrawer.tsx:257` | `Ball Round` | Raw ShuttleSet dataset column name | `Rally Shot #` |
| `SettingsDrawer.tsx:302` | `Incoming Stroke (Accessible Selector)` | Exposes internal accessibility spec label | `Opponent's Last Shot` |
| `SettingsDrawer.tsx:387` | `Incoming Shuttle Drag: Independent / Synced` | Technical state terminology | `Move Shuttle Separately: On / Off` |
| `SettingsDrawer.tsx:394` & `LiveCameraModal.tsx:319` | `Voice Coaching (TTS)`, `TTS Ready` | `TTS` acronym | `Voice Coaching`, `Voice Ready` |
| `SettingsDrawer.tsx:437-448` | `Anonymous Telemetry (Opt-In)`, `Tier-2 v...`, `Zero PII or device IDs. Batches (<= 50 rally events) flush silently on page hide...` | Developer/privacy-engineering jargon (`PII`, `Tier-2`, `Batches`, `page hide`) | `Help Improve Coach (Optional)` — `"Share anonymous shot stats only. No name or device info is collected."` |
| `SettingsDrawer.tsx:467-497` | `Live Camera & Calibration (v2)`, `compute an offline 3×3 DLT homography matrix`, `Launch Live Camera (v2)` | `DLT`, `3×3 homography matrix`, `(v2)` release tag | `Live Camera & Court Setup` — `"Tap the 4 court corners so the camera tracks player positions accurately."` / `Open Live Camera` |
| `SettingsDrawer.tsx:506,534,545,555` | `Personalized Drills (v2)`, `Video Analysis (v2 Preview)`, `Upload & Analyze Clip (v2)`, `Test v2 Staging Handshake` | Internal version tags & QA staging button | `Practice Drills`, `Analyze Match Video`, `Analyze Video Clip`; **remove** `Test v2 Staging Handshake` from user UI |
| `SettingsDrawer.tsx:126` & `VideoAnalysisModal.tsx:309` | `Tier-2 server offline or unconfigured` | Internal architecture tier name | `Video server is offline — try the built-in sample rally below.` |
| `LiveCameraModal.tsx:140,259,363` | `Live Camera Perception`, `Synthetic Rally Demo`, `2D radar`, `fps` | Robotics/CV engineering jargon | `Live Camera Coach`, `Try Demo Rally`, `Live Court View` |
| `VideoAnalysisModal.tsx:280,426` | `Video Clip Analysis (v2)`, `88% conf` | `(v2)` tag, `conf` abbreviation | `Match Video Analysis`, `88% match` |
| `CourtCalibrationModal.tsx:170,174,256` | `4-Point Court Calibration (v2)`, `BWF meters (5.18 m × 13.40 m)`, `Max reprojection error: 0.0012 m` | CV math jargon | `4-Corner Court Setup`, `Alignment accuracy: High` (keep meters optional/secondary) |
| `DrillPlanModal.tsx:104,170` | `(BWF Default)`, `AUDIO-01: "..."` | Literally renders internal GSD requirement ID `AUDIO-01`! | `(Recommended)`, `Voice Cue: "..."` |

### 2. Concrete UI & State Bugs Discovered During Audit

1. **Stroke-Code Mismatch Bug in `drillGenerator.ts:60-121`:** `policy_config.json` defines `0=smash, 1=drop, 2=clear, 3=drive, 4=net shot`, whereas `drillGenerator.ts` `AUDIO_CALLOUTS_BY_STROKE` maps `0="Tight net shot"`, `3="Explosive smash"`, `4="Flat drive rally"`. Must be fixed during the v2.1 audit phase.
2. **Duplicate `"Change Shot"` Control (`App.tsx:107-115` vs. `CourtCanvas.tsx:336-379`):** Two separate `"Change Shot"` buttons render simultaneously on the main screen, wasting viewport space and colliding on narrow phones. Consolidate into a single cleanly placed control.
3. **Guaranteed 360px Clipping in `RadialStrokeWheel.tsx:48,91`:** `wheelSize = 328` + `p-4` outer + `p-4` inner = `392px` width, overflowing `360px` viewports horizontally.
4. **Missing Safe-Area Insets (`TopCornerControls.tsx:26`, `CoachingPeekBar.tsx:85`, `AudioCueBanner.tsx:21`):** `index.html:7` opts into `viewport-fit=cover`, so fixed elements without `env(safe-area-inset-top/bottom)` collide with iOS notch/Dynamic Island and home indicator.
5. **Unreserved Top Clearance (`App.tsx:85`):** Main court container has `pb-16` for the bottom peek bar, but zero top padding for `TopCornerControls`, letting the far baseline slip behind floating pills on short screens.
6. **Destructive Modal Teardown (`App.tsx:210-259`, `LiveCameraModal.tsx:96`, `VideoAnalysisModal.tsx:433`):** Conditional mounting `{isLiveCameraOpen && ...}` and `{isVideoAnalysisOpen && ...}` tears down camera streams and wipes extracted video timelines whenever the user closes the modal to see the court.

---

## Feature Dependencies

```
[Codebase Audit & Bug Fixes] (drillGenerator map, duplicate controls, state leaks)
    └──enables──> [Zero-Clipping Mobile Shell & Safe-Area Layout]
                      ├──enables──> [BWF Tournament Court & 9-Zone Redesign]
                      │                 └──enables──> [Incoming Arrow + #1/#2/#3 & % Return Arrows]
                      ├──enables──> [Collapsible Split / Mini-Player Dock (Camera + Video)]
                      └──enables──> [Automated Multi-Viewport Playwright & Real-Device Validation]

[Plain-Language i18n Dictionary (EN/ID/MS/TH)]
    ├──enhances──> [BWF Tournament Court & 9-Zone Redesign] (localized zone & puck labels)
    ├──enhances──> [Incoming Arrow + #1/#2/#3 & % Return Arrows] (localized shot names & Win %)
    └──enhances──> [Collapsible Split / Mini-Player Dock] (plain-language camera/video chrome)
```

### Dependency Notes

- **Zero-Clipping Mobile Shell requires Codebase Audit first:** Fixing duplicate `"Change Shot"` triggers and lifting Live Camera / Video Analysis state out of conditional modals prevents building responsive layout rules around broken DOM structures.
- **Incoming + Numbered Return Arrows require BWF Tournament Court & 9-Zone Redesign:** Arrow contrast, stroke colors, and `#1`/`#2`/`#3` badge legibility depend on the final tournament mat color palette and 9-zone divider opacity.
- **Collapsible Dock requires lifting perception & video session state:** `useLivePerception` and video timeline state must live above the dock/modal view layer (e.g., in a dedicated hook or context in `App.tsx`) so toggling between `expanded`, `mini-dock`, and `hidden` never stops the camera stream or discards extracted timeline events.
- **Playwright Multi-Viewport Validation runs last (and continuously):** Should validate the final v2.1 layout, localized string lengths (especially longer Indonesian/Thai strings), and dock transitions across 360px–428px viewports.

---

## v2.1 Scope Definition

### Must Ship in v2.1 (Core Milestone)

- [ ] **Codebase Audit & Conflict Fixes** — Fix `drillGenerator.ts` stroke-code mismatch, remove duplicate `"Change Shot"` trigger, remove dev `"Test v2 Staging Handshake"` button, fix `AUDIO-01` leaked ID.
- [ ] **Zero-Clipping Mobile Layout (360px–428px+)** — Safe-area inset support (`env(safe-area-inset-*)`), responsive `RadialStrokeWheel` scaling (`min(300px, calc(100vw - 48px))`), proper top/bottom court flex clearance, non-overlapping action controls.
- [ ] **BWF Tournament Court & 9-Zone Visual Redesign** — Authentic tournament green/teal mat, crisp regulation white lines, subtle doubles alley dimming, clearly divided & labeled 9 tactical zones, refined coaching chrome.
- [ ] **Incoming Shot + Numbered/Percentage Return Arrows** — Distinct Opponent→Shuttle incoming shot arrow + Top-3 return arrows with `#1`/`#2`/`#3` badges, arrowheads on all 3, and Win % pills directly on court.
- [ ] **Plain-Language Localized UI (`EN`/`ID`/`MS`/`TH`)** — Zero-dependency `uiCopy` dictionary eliminating all cryptic acronyms (`DLT`, `TTS`, `PII`, `Tier-2`, `Acting Score`, `INA/MAS/THA` raw codes) across all screens and modals.
- [ ] **Collapsible Split / Mini-Player Dock for Live Camera & Video** — Persistent dockable top bar / split view keeping Live Camera perception and Video Analysis timeline playback active and synced with the court without blocking it.
- [ ] **Automated Multi-Viewport + Real-Device Validation** — Playwright overflow/overlap/E2E dock suite across 360px–428px viewports + structured real-phone QA protocol.

### Defer Beyond v2.1 (v2.2+)

- [ ] **Doubles 4-Player Tactical Modeling (`DOUBLES-01`)** — Explicitly out of scope for v2.1; requires retraining ONNX models on doubles ShuttleSet data.
- [ ] **Full-Screen Landscape Split Mode for Tablets** — Nice-to-have for school coaches on iPads, but grassroots target is portrait smartphones (360–428px).
- [ ] **Animated Shuttle Flight Replay Scrubbing** — Smooth physics animation between video frames can follow once the stepped dock-to-court timeline is validated.

---

## Feature Prioritization Matrix

| Feature | User Value | Implementation Cost | Priority |
|---------|------------|---------------------|----------|
| Zero-clipping mobile viewport & safe-area fixes | HIGH | MEDIUM | P1 |
| Codebase bug audit (`drillGenerator`, duplicate buttons, teardown) | HIGH | LOW | P1 |
| Incoming arrow + `#1`/`#2`/`#3` & Win % return arrows | HIGH | MEDIUM | P1 |
| BWF Tournament Court & 9-zone visual redesign | HIGH | MEDIUM | P1 |
| Plain-language copy & 4-language UI dictionary | HIGH | MEDIUM | P1 |
| Collapsible split/mini-player dock (Live Camera + Video) | HIGH | HIGH | P1 |
| Playwright multi-viewport clipping & E2E dock suite | HIGH | MEDIUM | P1 |
| Real-device validation protocol & sign-off guide | MEDIUM | LOW | P2 |

---

## Competitor Feature Analysis

| Feature | BWF / Badminton Tactical Board Apps (e.g., Coach's Eye, TacticalPad) | Generic AI Sports Coaching Apps | Our Approach (ShuttleCoach SEA v2.1) |
|---------|----------------------------------------------------------------------|---------------------------------|--------------------------------------|
| **Court Visuals** | Authentic green tournament court with clear white lines, but manual drawing only (no AI) | Generic dark-mode neon grids with low outdoor readability | Authentic BWF Tournament Green/Teal mat + crisp 9-zone tactical overlay + high-glare outdoor legibility |
| **Shot Visualization** | Static hand-drawn arrows with no win probabilities | Single generic arrow or text-only card | Distinct incoming-shot arrow + Top-3 numbered (`#1`/`#2`/`#3`) return arrows with on-court Win % badges |
| **Language & Jargon** | English-only coaching terminology | Heavy ML/analytics jargon ("xG", "confidence score", "homography") | Plain-language grassroots coaching copy fully localized in `EN` / `ID` / `MS` / `TH` |
| **Camera / Video Sync** | Full-screen video player disconnected from tactical whiteboard | Cloud-only post-match video upload | Collapsible top split/mini-player dock syncing live camera or video timeline shots directly onto the interactive 2D court |
| **Offline & Budget Phone Support** | Paid native iOS/Android apps (50–200 MB downloads) | Cloud-dependent, requires 4G/5G | 100% offline PWA (< 200 KB main shell), zero-clipping on 360px budget Android & iOS Safari |

---

## Sources

- Direct codebase inspection of `/Users/baizid_alhamid/Downloads/GSE Project/frontend/src/` (`App.tsx`, `CourtCanvas.tsx`, `CourtOverlay.tsx`, `CoachingPeekBar.tsx`, `TopCornerControls.tsx`, `SettingsDrawer.tsx`, `LiveCameraModal.tsx`, `VideoAnalysisModal.tsx`, `CourtCalibrationModal.tsx`, `DrillPlanModal.tsx`, `RadialStrokeWheel.tsx`, `AudioCueBanner.tsx`, `useTacticalBoard.ts`, `useOfflineStatus.ts`, `drillGenerator.ts`, `voiceCoach.ts`, `mockPredictor.ts`, `courtGeometry.ts`, `bezierPath.ts`, `index.css`, `index.html`).
- Direct inspection of `/Users/baizid_alhamid/Downloads/GSE Project/models/onnx/policy_config.json` and `/Users/baizid_alhamid/Downloads/GSE Project/.planning/PROJECT.md`.
- BWF Laws of Badminton court specification (5.18m × 13.40m singles / 6.10m × 13.40m doubles) and WCAG 2.1 / Apple HIG / Material 3 mobile touch target (44–48px) & safe-area inset standards.

---
*Feature research for: ShuttleCoach SEA v2.1 Mobile UX Overhaul, Visual Redesign & Reliability*
*Researched: 2026-11-20*
