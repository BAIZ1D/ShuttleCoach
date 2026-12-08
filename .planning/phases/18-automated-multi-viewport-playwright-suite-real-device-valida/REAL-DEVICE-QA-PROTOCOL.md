# ShuttleCoach SEA — Real-Device Grassroots QA Protocol

**Phase:** 18 — Automated Multi-Viewport Playwright Suite & Real-Device Validation (`QA-03`)  
**Scope:** Repeatable physical smartphone QA sign-off for rural Southeast Asian grassroots badminton environments (budget Android Chrome devices, notched/Dynamic Island iOS Safari devices, zero-connectivity airplane-mode courts, and bright outdoor/gym lighting).  
**Companion Automated Suite:** `cd frontend && npm run test:e2e:full && npm test` (Playwright Chromium Full Cartesian layout/dock/jargon suite + 197 Vitest unit tests + `postbuild` bundle-budget guardrail).

---

## Section 1 — LAN & HTTPS Setup on macOS + Mobile Wi-Fi (Zero-Dependency)

This workflow serves the production `frontend/dist/` PWA bundle directly from your macOS development machine to physical iOS and Android phones on the same Wi-Fi network without adding any Vite SSL plugins or runtime dependencies.

> **Security Notice (T-18-03):**
> - Run `npm run preview:lan` (`0.0.0.0:4173`) and any HTTPS tunnel (`cloudflared` / `ngrok`) **ONLY on trusted private Wi-Fi networks** (home, office, or private mobile hotspot).
> - **NEVER** expose `preview:lan` or a public tunnel on public, café, airport, or untrusted shared Wi-Fi networks.
> - Terminate both `vite preview` and any tunnel immediately with **`Ctrl+C`** as soon as your QA session finishes.

### Step 1.1 — Build Production PWA & Check Bundle Budget

```bash
cd frontend
npm run build
```

- `prebuild` automatically syncs ONNX models and ORT WASM assets into `frontend/public/`.
- `postbuild` automatically runs `scripts/check-bundle-budget.mjs` (advisory, non-blocking) and prints the gzipped **Entry JS + Entry CSS** total against the `200 KB` target (baseline: ~`110.55 KB` gz) along with `[ISOLATED]` lazy-chunk verification for `PersistentMediaDockHost-*.js` and `vision_bundle-*.js`.
- Optional strict check before a release candidate:
  ```bash
  npm run check:budget -- --strict
  ```

### Step 1.2 — Launch Zero-Dependency LAN Preview & Find Mac IP

In terminal 1, start the LAN preview server on port `4173`:

```bash
cd frontend
npm run preview:lan
```

(`npm run preview:lan` executes `vite preview --host 0.0.0.0` on port `4173`.)

In terminal 2, look up your Mac's local Wi-Fi IP address:

```bash
ipconfig getifaddr en0
```

*(If `en0` returns empty on your Mac, try `ipconfig getifaddr en1`.)*

You can open `http://<MAC_LAN_IP>:4173` on your phone for quick layout checks, **but note the Secure Context requirement below**.

### Step 1.3 — Why HTTPS (Secure Context) Is Required on Mobile Phones

Mobile browsers (iOS Safari and Android Chrome) treat `http://localhost:4173` as a secure context on the host machine, **but treat `http://<MAC_LAN_IP>:4173` on another device as an insecure origin**. Without HTTPS:
- `navigator.mediaDevices.getUserMedia` (**Live Camera** dock) is blocked or `undefined`.
- **Service Worker registration** (`vite-plugin-pwa` / Workbox precaching) and **PWA Install / Offline Airplane Mode** will not activate.

Choose **one** of the two zero-plugin HTTPS workflows below:

#### Option A — Quick HTTPS Tunnel (`cloudflared` or `ngrok`) *(Recommended when internet is available)*

Gives an instant, browser-trusted `https://*.trycloudflare.com` (or `ngrok`) URL that works immediately on both iOS Safari and Android Chrome with zero certificate setup on the phone.

1. Keep `npm run preview:lan` running in terminal 1 (`http://127.0.0.1:4173`).
2. In terminal 2, launch a quick tunnel:
   - **Cloudflare Quick Tunnel (free, no account needed):**
     ```bash
     brew install cloudflared
     cloudflared tunnel --url http://127.0.0.1:4173
     ```
   - **Or ngrok:**
     ```bash
     brew install ngrok
     ngrok http 4173
     ```
3. Open the printed `https://...` URL on your iPhone and Android phone.
4. **Stop immediately with `Ctrl+C` in both terminals when QA ends** (per Security Notice T-18-03).

#### Option B — Local Trusted LAN Certificate (`mkcert`) *(Offline / Intranet Wi-Fi without public internet)*

Use `mkcert` when testing on an isolated private Wi-Fi router without public internet access.

1. Install `mkcert` and create a local Certificate Authority on macOS:
   ```bash
   brew install mkcert
   mkcert -install
   ```
2. Generate a certificate for your Mac's LAN IP (stored outside the repo, e.g., `/tmp/shuttlecoach-qa-certs`):
   ```bash
   LAN_IP="$(ipconfig getifaddr en0)"
   mkdir -p /tmp/shuttlecoach-qa-certs
   mkcert -cert-file /tmp/shuttlecoach-qa-certs/lan.pem \
          -key-file /tmp/shuttlecoach-qa-certs/lan-key.pem \
          "$LAN_IP" localhost 127.0.0.1
   ```
3. Locate the local root CA file (`$(mkcert -CAROOT)/rootCA.pem`) and trust it once on your test phone:
   - **iOS:** AirDrop `rootCA.pem` to the iPhone → **Settings → Profile Downloaded → Install** → **Settings → General → About → Certificate Trust Settings** → enable full trust for `mkcert`.
   - **Android:** Transfer `rootCA.pem` to the phone → **Settings → Security → Encryption & credentials → Install a certificate → CA certificate** → select `rootCA.pem`.
4. Proxy `https://<LAN_IP>:8443` to `http://127.0.0.1:4173` using a local TLS reverse proxy (no Vite config changes):
   ```bash
   # Example using Caddy (brew install caddy) or local-ssl-proxy
   npx --yes local-ssl-proxy \
     --source 8443 --target 4173 \
     --cert /tmp/shuttlecoach-qa-certs/lan.pem \
     --key /tmp/shuttlecoach-qa-certs/lan-key.pem
   ```
5. Open `https://<LAN_IP>:8443` on your phone, and stop all processes with **`Ctrl+C`** immediately after QA.

---

## Section 2 — iOS Safari Checklist (Notched / Dynamic Island iPhone: `390×844` / `428×926`)

Test in Safari first, then again in **Standalone PWA mode** (Add to Home Screen).

- [ ] **Safe-area clearance (Main Court):** Top header playstyle pills and Settings gear button clear the Dynamic Island / notch (`env(safe-area-inset-top)`), and the bottom `CoachingPeekBar` clears the Home Indicator (`env(safe-area-inset-bottom)`).
- [ ] **Safe-area clearance (Overlays & Modals):** Open and verify every overlay's close button and footer actions clear both the Dynamic Island and Home Indicator:
  - [ ] **Settings Drawer** (top close button and bottom controls)
  - [ ] **Court Calibration Modal** (header close button and bottom calibration footer buttons)
  - [ ] **Drill Plan Modal** (header close button and bottom drill controls)
  - [ ] **Shot Selector (`RadialStrokeWheel`)** (sheet header and stroke grid)
  - [ ] **Coaching Bar (Expanded Drawer)** (drawer header and scrollable content)
- [ ] **`16px` no-zoom on `<select>` controls:** Tap `incoming-stroke-select` (in Coaching Drawer / Shot controls) and `drill-feed-stroke-select` (in Drill Mode). Safari must open the native picker **without** auto-zooming or panning the viewport.
- [ ] **Add to Home Screen (Standalone PWA launch):** Tap Safari **Share → Add to Home Screen**, open ShuttleCoach SEA from the home screen icon, and verify it launches full-screen without Safari address bars and with intact safe-area insets.
- [ ] **Live Camera mini-player persistence & `playsInline`:** Open Settings → **Live Camera**, grant camera permission, and start the camera:
  - [ ] Camera feed renders inline (`playsInline`) and does **not** hijack iOS into native fullscreen video player mode.
  - [ ] Dock auto-minimizes to the compact top mini-player without dropping the live video stream.
  - [ ] Tap **Expand** → **Minimize** → **Stop**: video remains continuous across expand/minimize, and tapping **Stop** cleanly turns off the iOS green camera indicator dot.
- [ ] **`CoachingPeekBar` drag-handle-only swipe:** Swipe up/down on the drag handle to expand/collapse the coaching drawer, then scroll inside the expanded coaching content — vertical scrolling inside the drawer must **not** accidentally collapse or fight the drawer gesture.

---

## Section 3 — Android Chrome Checklist (Budget Smartphone: `360×640` / `375×667`)

Test on a compact/budget Android device (or `360px`-wide display) in Chrome.

- [ ] **Zero horizontal overflow & zero clipping at `360px` width:** Sweep Main Court, Coaching Drawer expanded, Shot Selector, Settings Drawer, Court Calibration Modal, Drill Plan Modal, Live Camera Dock, and Video Analysis Dock — no horizontal scrollbar, no right-edge clipped buttons, and no overlapping sibling controls.
- [ ] **Smooth 60Hz puck dragging:** Drag the **Player** puck, **Opponent** puck, and **Shuttle** puck rapidly across all 9 court zones; dragging stays fluid without stutter, scroll hijacking, or snapped/overwritten coordinates.
- [ ] **Android system back gesture / button handling:** Open Settings Drawer, Shot Selector, Court Calibration Modal, and Drill Plan Modal; test Android back gesture/button and confirm the app does not get stuck in a broken overlay state or lose the tactical court board.
- [ ] **Chrome PWA "Install app" & standalone launch:** Trigger Chrome's **Install app** prompt (or menu → **Add to Home screen / Install app**), launch the installed icon, and verify standalone display mode and court framing.
- [ ] **Video Analysis `"Try Sample Rally"` stepper:** Open Settings → **Match Video Analysis**, tap **`Try Sample Rally`**, and verify:
  - [ ] Shot 1/4 loads immediately and the dock auto-collapses into the compact stepper (`< Prev | Shot 1/4 | Next >`).
  - [ ] Tapping `Next >` advances to `Shot 2/4`, `3/4`, `4/4` and visibly updates player/shuttle pucks and incoming/return shot arrows on the court live.
  - [ ] Tapping `< Prev` steps backward accurately, expanding restores the 4-shot timeline, and closing (`×`) leaves the last selected court positions intact.

---

## Section 4 — Offline Airplane Mode & Local ONNX Inference Verification

Validates ShuttleCoach SEA's core grassroots promise: **100% offline tactical coaching under 50 ms locally**.

- [ ] **Initial online cache warm-up:** While connected to Wi-Fi over HTTPS, load ShuttleCoach SEA, wait ~5–10 seconds for the Workbox Service Worker to finish precaching the app shell + ONNX models (`stroke_classifier.onnx`, `landing_mlp.onnx`, `win_predictor.onnx`, `kinematic_classifier.onnx`) and `onnxruntime-web` WASM files, and perform 1–2 puck drags to confirm tactical predictions render.
- [ ] **Enable Airplane Mode & clean reload:** Turn **Airplane Mode ON** (both Wi-Fi and Cellular OFF). Close and reopen the installed PWA (or reload the browser tab) — the app must load completely offline with zero blank screen or network error page.
- [ ] **Offline local ONNX inference (`< 50 ms` perceived responsiveness):** While still in Airplane Mode, drag player/opponent/shuttle pucks to multiple zones and switch incoming shots and playstyles (`Balanced`, `Indonesia`, `Malaysia`, `Thailand`). Predicted `#1` / `#2` / `#3` return arrows, landing zones, and win-rate percentages must update instantaneously (`< 50 ms` perceived lag).
- [ ] **Offline Video Analysis graceful fallback:** While still in Airplane Mode, open Settings → **Match Video Analysis** and verify:
  - [ ] A clear, non-blocking offline notice is displayed for cloud video upload (no crash or unhandled promise rejection).
  - [ ] Tapping **`Try Sample Rally`** still loads all 4 sample shots and steps through the rally 100% offline.

---

## Section 5 — Outdoor Court Glare & Contrast Readability

Test outdoors in daylight or directly under bright overhead badminton hall lighting (typical rural school/community court conditions).

- [ ] **Green theme (BWF Tournament Mat) readability:** Under bright glare, verify the green court surface, crisp white regulation lines, and 9 court zone dividers remain clearly distinct.
- [ ] **Dark theme readability:** Switch to **Dark** theme in Settings Drawer and verify contrast remains legible without washed-out text or invisible court lines.
- [ ] **Tactical arrows, percentages & zone labels:** In both **Green** and **Dark** themes, verify the distinct **incoming shot arrow**, numbered **`#1` / `#2` / `#3` predicted return arrows**, **win/confidence percentage badges**, and all **9 court zone labels** are readable at arm's length.
- [ ] **4-language plain-language & zero-truncation spot-check:** Switch through all 4 languages in Settings Drawer and confirm plain grassroots coaching terminology with zero text truncation, overflow, or leaked engineering jargon (`DLT`, `homography`, `TTS`, `Tier-2`, `PII`, `Acting Score`, `Ball Round`, `AUDIO-01`, `v2 Preview`, raw `INA`/`MAS`/`THA` codes):
  - [ ] **`EN`** (English)
  - [ ] **`ID`** (Bahasa Indonesia)
  - [ ] **`MS`** (Bahasa Melayu)
  - [ ] **`TH`** (ภาษาไทย — verify Thai diacritics/tone marks are not clipped vertically)

---

## Section 6 — Device Sign-Off Log

Record every physical device validation pass below before tagging a release or field deployment.

| Date | Tester | Device Model | OS / Browser | Viewport | iOS/Android Checklist | Offline ONNX | Outdoor Glare | Overall (PASS/FAIL) | Notes / Follow-ups |
|------|--------|--------------|--------------|----------|-----------------------|--------------|---------------|---------------------|--------------------|
| | | | | | | | | | |
| | | | | | | | | | |

---

*Protocol Location: `.planning/phases/18-automated-multi-viewport-playwright-suite-real-device-valida/REAL-DEVICE-QA-PROTOCOL.md`*  
*Related Commands: `cd frontend && npm run build`, `cd frontend && npm run preview:lan`, `cd frontend && npm run check:budget -- --strict`, `cd frontend && npm run test:e2e:full`*
