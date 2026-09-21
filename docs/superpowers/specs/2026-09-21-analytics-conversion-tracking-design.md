# Design Document: Firebase Analytics & Web-to-Install Conversion Tracking

- **Date**: 2026-09-21
- **Project**: Capsidian Landing Page (`capsidian.com`)
- **Status**: Approved
- **Target Platforms**: Web (Vite 8, Vanilla JS) -> Android (`com.devindie.keepsidian`)

---

## 1. Executive Summary

Integrate Firebase Analytics and Google Analytics 4 (GA4) into the Capsidian landing page to measure key visitor engagement KPIs, feature interaction metrics, and end-to-end conversion rates from landing page visits to Android app installation on Google Play.

The system dynamically preserves inbound campaign parameters (UTM tags from external campaigns such as Twitter/X, Reddit, Obsidian community, or ads) and forwards them into Google Play's standard Install Referrer API parameters. When visitors install and launch the Android application for the first time, the Firebase Android SDK automatically attributes the `first_open` to the original landing page traffic source and campaign.

---

## 2. Telemetry Architecture

### 2.1 Component Structure

```
src/
├── analytics.js   # New module: Firebase init, UTM parser, link referrer enrichment, event loggers
├── main.js        # Modified: Wire simulator, FAQ, outbound, and CTA events to analytics.js
└── style.css
index.html         # Modified: Add data attributes for CTA locations and outbound links
```

### 2.2 Firebase Configuration & Stream

The landing page connects to the registered Firebase Web App under the existing `keepsidian` Firebase project:
- **Project ID**: `keepsidian`
- **App ID**: `1:930753968628:web:3b239d69a0198964e461a1`
- **Measurement ID**: `G-0H1YXBPJ8L`
- **API Key**: `AIzaSyANQw6RbbOeg3uN72xzNv6nY0vj5c9Guy8`
- **Storage Bucket**: `keepsidian.firebasestorage.app`
- **Auth Domain**: `keepsidian.firebaseapp.com`

---

## 3. Dynamic Google Play Attribution & Referrer Engine

### 3.1 Inbound UTM Preservation
When a visitor accesses `https://capsidian.com/?utm_source=...&utm_medium=...&utm_campaign=...`:
1. `analytics.js` reads query parameters using `URLSearchParams`.
2. Any detected UTM tags are cached in `sessionStorage` (`capsidian_utm_data`) so that anchor navigation, section jumping, or page refreshes retain the attribution state.
3. If no inbound UTMs are present, default values are applied:
   - `utm_source`: `capsidian_landing_page`
   - `utm_medium`: `web`
   - `utm_campaign`: `direct`

### 3.2 Dynamic Play Store Link Enrichment
Every CTA leading to Google Play is tagged with a `data-track-cta="<location>"` attribute (e.g. `navbar`, `hero`, `bottom_cta`).
On DOM initialization, `analytics.js` scans all Google Play links (`href*="play.google.com"`) and enriches their `href` with:
```
&referrer=utm_source%3D<source>%26utm_medium%3D<medium>%26utm_campaign%3D<campaign>%26utm_content%3D<cta_location>
```

### 3.3 End-to-End Mobile Conversion
- The user clicks the CTA on the landing page (dispatching `click_install`).
- Google Play receives the `referrer` parameter and retains it through installation.
- On first launch, the Firebase Android SDK in `com.devindie.keepsidian` reads the Play Install Referrer API and attributes `first_open` to the campaign parameters.
- GA4 / Firebase Console links web visitors and app installs in the unified project dashboard.

---

## 4. Event Taxonomy & KPI Triggers

| Event Name | Category | Trigger | Parameters |
| :--- | :--- | :--- | :--- |
| `page_view` | Core Traffic | Window load | `page_title`, `page_location`, `utm_source`, `utm_medium`, `utm_campaign` |
| `click_install` | Conversion | Click on any "Download on Google Play" button | `cta_location` (`navbar`, `hero`, `bottom_cta`), `dest_url`, `utm_source`, `utm_campaign` |
| `scroll_milestone` | Engagement | Visitor reaches 25%, 50%, 75%, 90% scroll depth | `depth_percentage` (`25`, `50`, `75`, `90`) |
| `simulator_select_feature` | Engagement | Visitor clicks an interactive simulator tab | `feature_id` (`append`, `calendar`, `ocr_mutli_cap`, `share_feature`) |
| `simulator_step_navigate` | Engagement | Visitor steps through screenshots in simulator | `feature_id`, `step_index` |
| `faq_toggle` | Engagement | Visitor clicks an FAQ question accordion | `faq_question`, `action` (`expand` / `collapse`) |
| `outbound_click` | Secondary | Visitor clicks external links (GitHub, Obsidian, Privacy) | `link_url`, `link_text` |

---

## 5. Reliability, Performance & Privacy

1. **Ad-Blocker Resilience**:
   All Firebase SDK calls are wrapped in silent try/catch blocks. If an ad-blocker (uBlock Origin, Brave, etc.) blocks Firebase network requests, CTA clicks and page features continue uninterrupted with zero lag or console breakage.
2. **Zero Scroll Overhead**:
   Scroll milestones are measured using lightweight hidden sentinel elements observed via `IntersectionObserver`, ensuring zero main-thread scroll event listeners.
3. **Environment Isolation**:
   In local development (`localhost` or `dev` server), events are logged cleanly to the developer console (`[Analytics Dev] ...`) without polluting production GA4 data streams, unless explicit debug mode is enabled.

---

## 6. Verification Plan

1. **Unit / Integration Verification**:
   - Verify UTM parameter parsing and `sessionStorage` persistence with test URLs (`?utm_source=twitter&utm_medium=social&utm_campaign=test_launch`).
   - Verify that all Play Store CTAs dynamically receive properly encoded `&referrer=` parameters.
   - Verify event payload formatting for `click_install`, `scroll_milestone`, `simulator_select_feature`, `faq_toggle`, and `outbound_click`.
2. **Build Verification**:
   - Execute `npm run build` to ensure Vite bundles `firebase/app` and `firebase/analytics` cleanly without module resolution errors.
3. **Network & Payload Inspection**:
   - Run `npm run preview` and verify that requests to `https://www.google-analytics.com/g/collect` are properly dispatched with measurement ID `G-0H1YXBPJ8L`.
