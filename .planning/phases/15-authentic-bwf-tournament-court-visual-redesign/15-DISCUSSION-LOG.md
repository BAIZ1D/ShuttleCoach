# Phase 15: Authentic BWF Tournament Court & Visual Redesign - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md — this log preserves the alternatives considered.

**Date:** 2026-12-04
**Phase:** 15-authentic-bwf-tournament-court-visual-redesign
**Areas discussed:** BWF Court Mat & Net Styling, 9-Zone Grid & Plain-Language Labels, Player & Shuttle Puck Styling, Coaching Chrome & Theme Cohesion

---

## BWF Court Mat & Net Styling

### Q1: Green theme court mat & arena surround
| Option | Description | Selected |
|--------|-------------|----------|
| BWF Broadcast Arena | Deep slate/charcoal arena surround with a rich emerald-teal court mat (like BWF Super 1000 / Yonex mats) and subtly darkened doubles alleys. | ✓ |
| Classic All-Green Club | Deep forest-green surround around a lighter emerald court mat, with muted green doubles alleys. | |
| High-Contrast Outdoor | Charcoal surround with a brighter, higher-luminance emerald mat tuned specifically for outdoor daylight glare. | |
| You decide | Pick the most authentic, outdoor-legible BWF palette. | |

**User's choice:** BWF Broadcast Arena

### Q2: Dark theme court mat
| Option | Description | Selected |
|--------|-------------|----------|
| Night-Arena Deep Emerald | Deep obsidian surround with a darker, low-glare muted emerald-teal court mat so it still feels like a real badminton court at night. | ✓ |
| Broadcast Slate Monochrome | Deep obsidian surround with a refined dark slate court surface and crisp soft-white lines. | |
| You decide | Match the BWF Broadcast Arena identity cleanly in dark mode. | |

**User's choice:** Night-Arena Deep Emerald

### Q3: Singles boundaries vs. doubles alleys
| Option | Description | Selected |
|--------|-------------|----------|
| Authentic solid lines + dimmed alleys | Draw all regulation white court lines solid (like a real BWF mat), with a subtle dark/translucent shade over the 0.46m doubles side alleys so singles boundaries pop immediately. | ✓ |
| Solid singles lines + faint dashed doubles lines | Keep the current dashed doubles tramlines, just add subtle alley dimming behind them. | |
| You decide | Maximize authentic BWF look while keeping singles boundaries unmistakable. | |

**User's choice:** Authentic solid lines + dimmed alleys

### Q4: Center net band detail
| Option | Description | Selected |
|--------|-------------|----------|
| Broadcast Net Band | Crisp white top tape, subtle dark mesh band/shadow beneath, and compact metallic net posts outside the doubles sidelines. | ✓ |
| Minimal Tape + Shadow | Clean white net tape with a subtle soft drop shadow on the mat and simple circular posts. | |
| You decide | Clean, realistic SVG net that doesn't obstruct near-net pucks. | |

**User's choice:** Broadcast Net Band

---

## 9-Zone Grid & Plain-Language Labels

### Q1: Court half coverage
| Option | Description | Selected |
|--------|-------------|----------|
| Far target court only | Show the 9 tactical zones on the opponent's half (matching Zones 1–9 from the ML model), keeping your near half uncluttered for dragging Me & Shuttle. | ✓ |
| Both halves of the court | Show the 9-zone grid on both your side and the opponent's side so footwork zones are also visible on your half. | |
| You decide | Choose whichever gives the cleanest tactical readability on 360px screens. | |

**User's choice:** Far target court only

### Q2: Zone label format
| Option | Description | Selected |
|--------|-------------|----------|
| Two-line plain labels | "Front / Left", "Mid / Center", "Back / Right" inside each zone (no raw numbers, immediately readable and ready for Phase 16 localization). | ✓ |
| Number + short label | "1 · Front L", "5 · Mid C", "9 · Back R" to bridge zone numbers with plain position names. | |
| Compact codes + edge guides | "FL", "MC", "BR" inside cells with Front/Mid/Back along the court edge. | |
| You decide | Pick the cleanest legible format for 360px mobile screens. | |

**User's choice:** Two-line plain labels

### Q3: Active recommended target zone highlight
| Option | Description | Selected |
|--------|-------------|----------|
| Subtle active-zone highlight | Keep all 9 cells clean and unobtrusive, with a soft translucent tint on the active recommended target zone so your eye locks onto it immediately. | ✓ |
| Uniform grid only | No cell tinting; let the target reticle and trajectory arrow in CourtOverlay provide all the emphasis. | |
| You decide | Balance clarity without distracting from player pucks or arrows. | |

**User's choice:** Subtle active-zone highlight

### Q4: Syncing CoachingPeekBar zone names
| Option | Description | Selected |
|--------|-------------|----------|
| Yes, sync plain-language zone names | Show "Front Left", "Mid Center", "Back Right" in CoachingPeekBar instead of "Zone 1"–"Zone 9" via one shared helper. | ✓ |
| Show both ("Front Left · Z1") | Display plain name with compact zone number in CoachingPeekBar. | |
| Defer CoachingPeekBar text to Phase 16 | Keep "Zone N" in the coaching bar until the 4-language dictionary lands in Phase 16. | |

**User's choice:** Yes, sync plain-language zone names

---

## Player & Shuttle Puck Styling

### Q1: Me and Opp player puck style
| Option | Description | Selected |
|--------|-------------|----------|
| Broadcast High-Contrast Tokens | Solid filled pucks (warm amber/gold for Me, distinct contrast fill for Opp) with crisp white outer ring and subtle drop shadow for outdoor sunlight legibility. | ✓ |
| Refined Dark-Center Pucks | Keep the dark #0F172A center with a crisp white outer halo + colored ring so they separate cleanly from the emerald mat. | |
| Minimal Icon + Label | Simple top-down player marker with a tiny Me / Opp badge below. | |
| You decide | Optimize for instant outdoor readability and 48px touch drag clarity. | |

**User's choice:** Broadcast High-Contrast Tokens

### Q2: Opponent puck accent color
| Option | Description | Selected |
|--------|-------------|----------|
| Crisp Cobalt / Sky Blue | High-contrast cool blue fill with white outer ring and white "Opp" text; stays distinct from emerald mat and green/amber/red tactical win-rate colors. | ✓ |
| Warm Coral / Crimson | Classic sports contrast (amber-gold vs coral-red) with white outer ring. | |
| Crisp White / Slate | Neutral white puck with dark charcoal ring and dark text so tactical arrows carry all the color. | |

**User's choice:** Crisp Cobalt / Sky Blue

### Q3: Shuttle marker design
| Option | Description | Selected |
|--------|-------------|----------|
| Crisp White Shuttlecock Silhouette | Recognizable white badminton birdie (feathered skirt + cork tip with crisp dark outline) so it reads unmistakably as the shuttle. | ✓ |
| Compact Shuttle Beacon | Minimal white circle with cork band and crisp dark outline. | |
| Keep Yellow Diamond | Keep the current diamond marker with refined contrast outline. | |

**User's choice:** Crisp White Shuttlecock Silhouette

---

## Coaching Chrome & Theme Cohesion

### Q1: Green vs. Dark chrome polarity
| Option | Description | Selected |
|--------|-------------|----------|
| Warm-Neutral Light Chrome in Green + Matte Slate in Dark | Crisp off-white/stone chrome with deep charcoal text in Green theme for outdoor sunlight legibility; refined matte broadcast slate in Dark theme. | ✓ |
| Matte Broadcast Slate on Both Themes | Refined dark charcoal/slate chrome (like BWF TV broadcast graphics) across both Green and Dark themes, removing neon borders/glows. | |
| You decide | Pick the highest outdoor contrast and cleanest broadcast cohesion. | |

**User's choice:** Warm-Neutral Light Chrome in Green + Matte Slate in Dark

### Q2: Primary chrome accent palette
| Option | Description | Selected |
|--------|-------------|----------|
| Tournament Emerald + Restrained Warm Gold | BWF emerald-teal for active selections (persona pill, selected card, focus rings) paired with muted warm gold for key coaching highlights, replacing neon yellow. | ✓ |
| Restrained Championship Gold | A single warm amber-gold accent across chrome without harsh neon borders. | |
| Broadcast Slate Minimal | Strictly monochrome charcoal/white chrome so only the court mat and win-probability badges carry vivid color. | |

**User's choice:** Tournament Emerald + Restrained Warm Gold

### Q3: Scope of theme refresh
| Option | Description | Selected |
|--------|-------------|----------|
| Main shell + primary sheets | Apply the Green (warm-neutral light) and Dark (matte slate) theme tokens across Header, Action Strip, CoachingPeekBar, Shot Selector, SettingsDrawer, and AudioCueBanner for a unified feel. | ✓ |
| Main shell only | Update only Header, Action Strip, and CoachingPeekBar; leave Shot Selector and SettingsDrawer dark for now. | |

**User's choice:** Main shell + primary sheets

---

## the agent's Discretion

- Exact hex/Tailwind token values within the chosen palettes (WCAG AA+ outdoor contrast across 360px–428px viewports).
- Lightweight SVG drop-shadow/net-mesh primitives and shared zone-label/theme-token helper structure.
- Keeping secondary modal shells coherent without refactoring Live Camera / Video Analysis dock internals (Phase 17).

## Deferred Ideas

- Separate Player vs. Coach role modes so players and coaches see tailored controls rather than everything in one place (future phase / v2.2 backlog).
- Audit of all modals for close/reopen state bugs and obstructive overlays, plus production-grade quality checks from every user perspective (tracked for Phase 17 persistent dock & Phase 18 Playwright + Real-Device QA).
