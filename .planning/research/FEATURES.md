# Features Research: ShuttleCoach SEA

**Domain:** AI Badminton Tactical Coaching PWA  
**Researched:** 2026-11-12  
**Confidence:** HIGH

## Feature Landscape

### Table Stakes (Must-Have for v1)

Features that grassroots players and physical education teachers expect in a digital tactical badminton coaching tool. Omitting any of these breaks usability or pedagogical trust:

| Feature | Complexity | Dependencies | Description |
|---------|------------|--------------|-------------|
| **Interactive 2D Badminton Court Board** | Medium | Canvas/SVG UI, Tailwind | Accurate proportional badminton singles court with standard line markings (service lines, doubles/singles sidelines, center line) and grid divisions (forecourt, midcourt, backcourt, left/right/center). |
| **Touch-Friendly State Input** | Low | Court Board Component | Fast, intuitive tap-to-set: user taps their position, taps opponent's position, selects incoming stroke type, and chooses landing area. |
| **18 BWF/ShuttleSet Stroke Catalog** | Low | Data schemas | Standard stroke taxonomy: Net Shot, Return Net, Cross-Court Net, Smash, Wrist Smash, Lob, Defensive Lob, Clear, Drive, Driven Flight, Back-court Drive, Defensive Drive, Drop, Passive Drop, Push, Rush, Short Service, Long Service. |
| **Tactical Recommendation Display** | Medium | ONNX Inference Engine | Visual display of Top 3 recommended shots with probability scores, target landing zone highlighted on the court, and tactical intent (e.g., "Attack opponent backhand", "Force defensive lift"). |
| **Rally Win Probability Evaluator** | Medium | Trained ML Model | Displays estimated rally win percentage given current court geometry and chosen response. |
| **100% Offline Capability (PWA)** | Medium | Service Worker, CacheStorage | Service Worker pre-caching all app assets and ONNX model file so rural players on courts with zero cellular signal can train without interruption. |
| **Regional Player Style Filter** | Low | Data pipeline, Model conditioning | Allows selecting baseline style: Indonesia (fast net control & wrist deception), Malaysia (power attacking smash & baseline clears), Thailand (patient placement & counter-attack), or Overall SEA. |

### Differentiators (Competitive & Pedagogical Advantage)

Features that make ShuttleCoach SEA significantly superior to static coaching books or generic sports apps:

| Feature | Complexity | Dependencies | Description |
|---------|------------|--------------|-------------|
| **Grassroots Tactical Explanations** | Low | Tactical Rule Engine | Generates plain-language, encouraging coaching tips for rural school kids (e.g., "Opponent is caught in front court: hit a deep attacking clear to corner 6 to regain center court control"). |
| **Shot Sequence Simulator (Mini-Rally)** | Medium | Court Board, Model | Allows chaining 2 to 4 consecutive shots to visualize how an opening shot sets up the kill on the next return. |
| **Dual-Tier Model Sync & Telemetry** | Low | FastAPI backend | When online, optionally checks for newer lightweight model weights or submits anonymous usage telemetry to improve model accuracy. |
| **Lightweight Video Upload Staging (v2 Hook)** | Medium | API contracts, Video UI | Clean user interface placeholder and architectural backend contract for uploading smartphone video clips for future cloud stroke analysis without burdening v1. |
| **Multilingual UI Support (ID, MS, TH, EN)** | Low | i18n dictionary | Localization in Indonesian, Malay, Thai, and English to ensure rural students and local PE teachers feel comfortable with terminology. |

### Anti-Features (Deliberately NOT Built in v1)

Deliberate exclusions to ensure high reliability, zero latency, and successful execution on MacBook M1 and budget smartphones:

| Anti-Feature | Why Excluded |
|--------------|--------------|
| **In-Browser Real-Time Computer Vision Tracking** | Running TrackNet (3D shuttle tracking) and YOLOv8-pose simultaneously inside a mobile browser causes extreme thermal throttling, memory crashes on 2GB/3GB RAM phones, and drains battery in minutes. |
| **Cloud-Dependent Mandatory Login & Paywalls** | Contradicts UN SDG 4/10; rural schools often have zero connectivity or shared student phones. The app must work out of the box with zero sign-up friction. |
| **Heavy Generative Video/3D Avatars (Three.js 3D)** | Excessive asset payload (>50MB) ruins download speeds on 3G rural mobile networks. A clean, crisp 2D SVG/Canvas board is faster, clearer, and more legible in bright gymnasium lighting. |
| **Complex Doubles Formations** | ShuttleSet singles dataset does not have doubles partner coordinates. Modeling doubles without data produces misleading tactical hallucinations. |

---
*Categorization informed by user requirements and rural deployment constraints.*
