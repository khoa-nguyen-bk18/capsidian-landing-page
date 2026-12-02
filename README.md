# Capsidian Landing Page

Marketing site for [Capsidian](https://capsidian.com/) — a local-first Android and iOS companion for [Obsidian](https://obsidian.md/) vaults. The page covers capture (OCR, YouTube metadata, voice-to-vault), home screen widgets, privacy, and FAQ.

Live: [capsidian.com](https://capsidian.com/) · Apps: [Google Play](https://play.google.com/store/apps/details?id=com.devindie.keepsidian) · [App Store](https://apps.apple.com/app/capsidian-quick-vault-notes/id6810911436)

## Stack

- [Vite](https://vite.dev/) 8
- Vanilla HTML, CSS, and JavaScript (no framework)

## Setup

Requires Node.js and npm.

```bash
npm install
npm run dev
```

The dev server prints a local URL (typically `http://localhost:5173`).

| Script | Command | Purpose |
| --- | --- | --- |
| `dev` | `npm run dev` | Start the Vite dev server |
| `build` | `npm run build` | Production build into `dist/` |
| `preview` | `npm run preview` | Serve the production build locally |
| `test` | `npm test` | Run unit and end-to-end test suites |
| `tunnel` | `npm run tunnel` | Expose `localhost:5173` via ngrok |

### Share localhost (ngrok)

Requires a free [ngrok](https://ngrok.com/) account and the agent (`brew install ngrok`).

1. Copy your authtoken from [the ngrok dashboard](https://dashboard.ngrok.com/get-started/your-authtoken) and save it once:

   ```bash
   ngrok config add-authtoken YOUR_TOKEN
   ```

2. Start the site, then the tunnel (two terminals):

   ```bash
   npm run dev
   npm run tunnel
   ```

3. Open the `Forwarding` HTTPS URL ngrok prints (typically `https://….ngrok-free.app`).

To share a production build instead: `npm run preview`, then `ngrok http 4173`.

## Analytics & Attribution

The landing page integrates with Firebase Analytics and Google Analytics 4 (GA4) under the `keepsidian` Firebase project to measure visitor engagement, feature exploration, and web-to-mobile conversion rates.

- **Firebase Project ID**: `keepsidian`
- **Measurement ID**: `G-0H1YXBPJ8L`
- **Target Android App Package**: `com.devindie.keepsidian`
- **Target iOS App Store ID**: `id6810911436`

### Dual-Platform Store Attribution (`enrichStoreLinks`)

To measure marketing return across both Android and iOS without compromising privacy, `enrichStoreLinks()` dynamically captures inbound campaign UTM tags and forwards them into each store's native campaign mechanism:

1. **Inbound UTM Preservation**: When visitors land via external campaigns (e.g. `https://capsidian.com/?utm_source=twitter&utm_medium=social&utm_campaign=launch`), query parameters are parsed and cached in `sessionStorage` (`capsidian_utm_data`). In-page navigation, section jumps, and reloads retain the campaign context.
2. **Google Play Install Referrer (`enrichPlayStoreLinks`)**: All Google Play download anchors (`a[href*="play.google.com"]`) are enriched with an encoded `&referrer=` query parameter containing the campaign UTM parameters and CTA location (`navbar`, `hero`, `bottom_cta`):
   ```
   https://play.google.com/store/apps/details?id=com.devindie.keepsidian&referrer=utm_source%3Dtwitter%26utm_medium%3Dsocial%26utm_campaign%3Dlaunch%26utm_content%3Dhero
   ```
3. **Apple App Store Connect Campaign Attribution (`enrichAppStoreLinks`)**: All Apple App Store anchors (`a[href*="apps.apple.com"]`) are enriched with `pt=129433154`, `ct` (30-char bounded `<source>_<campaign>_<cta_location>`), and `mt=8`:
   ```
   https://apps.apple.com/app/apple-store/id6810911436?pt=129433154&ct=twitter_launch_hero&mt=8
   ```
4. **Fail-Safe Fallbacks**: Direct visits without UTM parameters automatically receive default fallback attribution (`capsidian_landing_page` / `web` / `direct` for Play Store, and `web_direct_<cta_location>` for App Store).
5. **App First-Open Attribution**: When a visitor installs and opens Capsidian for the first time, the Android Firebase SDK reads Google Play's Install Referrer API and App Store Connect attributes installs via `pt`/`ct` campaign tokens.

### Supported Event Taxonomy

All landing page events adhere strictly to the following telemetry schema:

| Event Name | Category | Trigger | Key Parameters |
| :--- | :--- | :--- | :--- |
| `page_view` | Core Traffic | Window load / page entry | `page_title`, `page_location`, `utm_source`, `utm_medium`, `utm_campaign` |
| `click_install` | Primary conversion | User clicks "Get it on Google Play" or "Download on App Store" | `cta_location` (`navbar`, `hero`, `bottom_cta`), `platform` (`android`, `ios`), `dest_url`, `utm_source`, `utm_campaign`, `utm_medium`, `utm_content` |
| `scroll_milestone` | Engagement | Visitor reaches 25%, 50%, 75%, 90% vertical scroll depth | `depth_percentage` (`25`, `50`, `75`, `90`) |
| `simulator_select_feature` | Engagement | Visitor clicks an interactive simulator tab | `feature_id` (`append`, `calendar`, `ocr_multi_cap`, `share_feature`) |
| `simulator_step_navigate` | Engagement | Visitor advances through screenshot steps in simulator | `feature_id`, `step_index` |
| `faq_toggle` | Engagement | Visitor expands or collapses an FAQ accordion | `faq_question`, `action` (`expand` \| `collapse`) |
| `outbound_click` | Secondary | Visitor clicks external links (Obsidian, GitHub, Privacy) | `link_url`, `link_text` |

### Reliability, Ad-Blocker Resilience & Privacy

- **Ad-Blocker Resilience**: All Firebase SDK operations are shielded with silent try/catch blocks and safe event queueing. If an ad-blocker (such as uBlock Origin, Brave Shields, or Pi-hole) blocks Firebase network connections, all download buttons, animations, and interactions continue operating normally with zero console crashes or UI lag.
- **Event Queue Buffering**: Any events triggered during asynchronous initialization are buffered in memory and flushed in FIFO sequence once Firebase Analytics is ready.
- **Zero Scroll Overhead**: Scroll milestones are monitored using four passive `IntersectionObserver` sentinels (at 25%, 50%, 75%, and 90%), eliminating costly window scroll event listeners.
- **Privacy First**: Capsidian is a local-first application. The landing page collects standard aggregate marketing metrics only; it does not collect personal identities, vault file contents, or sensitive data.

### Local Testing & Diagnostics

1. **Development Console Diagnostics**:
   In local development (`localhost`, `127.0.0.1`), all tracked events are printed directly to the browser console with `[Analytics Dev] <eventName>` and their payload without transmitting unverified events to production streams.
2. **Simulating Campaign Attribution**:
   Open the dev server with sample campaign parameters:
   ```bash
   http://localhost:5173/?utm_source=twitter&utm_medium=social&utm_campaign=launch
   ```
   Inspect the "Get it on Google Play" buttons in DevTools to verify dynamic enrichment with:
   `&referrer=utm_source%3Dtwitter%26utm_medium%3Dsocial%26utm_campaign%3Dlaunch%26utm_content%3Dhero`
3. **Automated Test Suite**:
   Run all unit and end-to-end test suites:
   ```bash
   npm test
   ```
   This executes 49 test assertions across UTM parsing, Play Store referrer formatting, event schema validation, DOM markup attributes, build bundle verification, queue draining, and simulated conversion funnels.

## Layout

```
├── index.html          # Page markup and meta tags
├── public/             # Static assets copied as-is
├── tests/              # Node test runner unit and E2E test suites
│   ├── analytics-attribution.test.js
│   ├── e2e-analytics.test.js
│   └── main-triggers.test.js
└── src/
    ├── analytics.js    # Firebase Analytics, UTM parser & Play Store referrer engine
    ├── main.js         # UI interactions, event wiring, scroll sentinels
    ├── style.css       # Design tokens and styles
    └── assets/         # Images used by the page
```

## License

Private project. Capsidian is not affiliated with Obsidian.md.
