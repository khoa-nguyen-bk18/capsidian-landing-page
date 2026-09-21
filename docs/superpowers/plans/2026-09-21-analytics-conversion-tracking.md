# Firebase Analytics & Web-to-Install Conversion Tracking Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Integrate Firebase Analytics and dynamic Google Play Store install attribution into the Capsidian landing page to measure user KPIs, engagement events, and landing-page-to-install conversion rates.

**Architecture:** A dedicated `src/analytics.js` module encapsulates Firebase JS SDK initialization (`firebase/app`, `firebase/analytics`), inbound UTM parsing/caching, Play Store link referrer enrichment, and event logging functions. `src/main.js` connects UI interactions (CTA clicks, simulator tab changes, FAQ toggles, scroll depth milestones) to `src/analytics.js`.

**Tech Stack:** Firebase JS SDK v11+, Vite 8, Vanilla JavaScript (ESM).

**Spec:** `docs/superpowers/specs/2026-09-21-analytics-conversion-tracking-design.md`

## Global Constraints

- Firebase Project ID: `keepsidian`
- Web App ID: `1:930753968628:web:3b239d69a0198964e461a1`
- Measurement ID: `G-0H1YXBPJ8L`
- Target App Package: `com.devindie.keepsidian`
- Fail-safe & ad-blocker resilience: No analytics error may throw or interrupt user interaction or navigation.
- Preserves inbound UTMs (`utm_source`, `utm_medium`, `utm_campaign`, `utm_content`, `utm_term`) and forwards into Google Play `&referrer=...` query parameter.

---

### Task 1: Install Firebase Dependency & Create Analytics Core Module

**Files:**
- Modify: `package.json`
- Create: `src/analytics.js`
- Test: `test/analytics.test.js` (or node test script)

**Interfaces:**
- Produces:
  - `initAnalytics(): Promise<void>`
  - `getUtmParams(): Record<string, string>`
  - `enrichPlayStoreLinks(): void`
  - `formatPlayStoreReferrer(ctaLocation: string): string`

- [ ] **Step 1: Install `firebase` package**
Run: `npm install firebase`

- [ ] **Step 2: Create unit test for UTM extraction and Play Store referrer enrichment**
Create `tests/analytics-attribution.test.js` with node test runner asserting that:
1. `parseUtmParams("?utm_source=reddit&utm_medium=social&utm_campaign=launch")` extracts correct object.
2. `formatPlayStoreReferrer("hero", utmParams)` generates properly URL-encoded referrer string (`referrer=utm_source%3Dreddit...`).
3. Defaults are applied when parameters are missing (`utm_source=capsidian_landing_page&utm_medium=web&utm_campaign=direct&utm_content=hero`).

- [ ] **Step 3: Run test to verify failure**
Run: `node --test tests/analytics-attribution.test.js`
Expected: FAIL (module not found)

- [ ] **Step 4: Implement `src/analytics.js` core**
Implement:
- Firebase config & safe initialization (`initializeApp`, `getAnalytics`, `isSupported`).
- Inbound UTM parsing from `window.location.search`, storage in `sessionStorage`.
- `formatPlayStoreReferrer(ctaLocation, customParams)`
- `enrichPlayStoreLinks()`: scans DOM for Play Store anchors and sets `href` with encoded referrer.

- [ ] **Step 5: Run test to verify it passes**
Run: `node --test tests/analytics-attribution.test.js`
Expected: PASS

- [ ] **Step 6: Commit**
Run:
```bash
git add package.json package-lock.json src/analytics.js tests/analytics-attribution.test.js
git commit -m "feat: implement analytics core module and Play Store referrer enrichment"
```

---

### Task 2: Implement Event Logging Functions in `src/analytics.js`

**Files:**
- Modify: `src/analytics.js`
- Modify: `tests/analytics-attribution.test.js`

**Interfaces:**
- Consumes: Firebase `logEvent` from `firebase/analytics`
- Produces:
  - `trackPageView(): void`
  - `trackClickInstall(ctaLocation: string, destUrl: string): void`
  - `trackScrollMilestone(percentage: number): void`
  - `trackSimulatorFeature(featureId: string): void`
  - `trackSimulatorStep(featureId: string, stepIndex: number): void`
  - `trackFaqToggle(question: string, action: 'expand' | 'collapse'): void`
  - `trackOutboundClick(url: string, label: string): void`

- [ ] **Step 1: Add event logger test cases**
Extend `tests/analytics-attribution.test.js` to assert that event payloads adhere strictly to the event taxonomy specification.

- [ ] **Step 2: Implement event logging functions in `src/analytics.js`**
Write functions wrapping `logEvent(analytics, eventName, params)` with:
- Error boundaries (try/catch logging warning in development only).
- Automatic injection of current campaign parameters into conversion events.

- [ ] **Step 3: Run tests to verify they pass**
Run: `node --test tests/analytics-attribution.test.js`
Expected: PASS

- [ ] **Step 4: Commit**
Run:
```bash
git add src/analytics.js tests/analytics-attribution.test.js
git commit -m "feat: add event taxonomy logging methods to analytics module"
```

---

### Task 3: Add Tracking Attributes to `index.html`

**Files:**
- Modify: `index.html`

**Interfaces:**
- Produces:
  - `data-track-cta="navbar"` on navbar CTA
  - `data-track-cta="hero"` on hero CTA
  - `data-track-cta="bottom_cta"` on bottom CTA
  - `data-track-outbound` on GitHub, Obsidian links

- [ ] **Step 1: Update CTA buttons and outbound links in `index.html`**
Add tracking data attributes:
- Line ~47: `data-track-cta="navbar"`
- Line ~75: `data-track-cta="hero"`
- Line ~519: `data-track-cta="bottom_cta"`
- External links: `data-track-outbound="obsidian"`, `data-track-outbound="github"`

- [ ] **Step 2: Validate HTML integrity**
Check that no HTML structure is broken.

- [ ] **Step 3: Commit**
Run:
```bash
git add index.html
git commit -m "feat: add tracking data attributes to landing page markup"
```

---

### Task 4: Connect Analytics Triggers in `src/main.js`

**Files:**
- Modify: `src/main.js`

**Interfaces:**
- Consumes: functions from `src/analytics.js`

- [ ] **Step 1: Initialize analytics & enrich links in `src/main.js`**
Import and call `initAnalytics()`, `enrichPlayStoreLinks()`, `trackPageView()`.

- [ ] **Step 2: Attach CTA click listeners**
Listen to clicks on `[data-track-cta]` and invoke `trackClickInstall(ctaLocation, href)`.

- [ ] **Step 3: Attach scroll milestone observer**
Add scroll depth tracking using 4 sentinel targets (25%, 50%, 75%, 90% of page height) observed via `IntersectionObserver`.

- [ ] **Step 4: Wire Simulator and FAQ interactions**
In simulator tab switching logic: invoke `trackSimulatorFeature(featureId)`.
In simulator step change logic: invoke `trackSimulatorStep(featureId, step)`.
In FAQ toggle logic: invoke `trackFaqToggle(question, action)`.
In outbound links: invoke `trackOutboundClick(url, label)`.

- [ ] **Step 5: Verify build**
Run: `npm run build`
Expected: Successful Vite build into `dist/`.

- [ ] **Step 6: Commit**
Run:
```bash
git add src/main.js
git commit -m "feat: wire UI interaction triggers and scroll milestones to analytics"
```

---

### Task 5: End-to-End Verification & Documentation

**Files:**
- Create: `tests/e2e-analytics.test.js` or preview verification script
- Modify: `README.md` (documenting analytics setup and test instructions)

- [ ] **Step 1: Write integration test script verifying DOM attributes and URLs**
Verify `dist/index.html` builds properly and scripts load cleanly.

- [ ] **Step 2: Run build and preview verification**
Run: `npm run build && npm run preview -- --port 4173` (test locally).

- [ ] **Step 3: Update documentation in `README.md`**
Add an "Analytics & Attribution" section explaining the measurement ID, event taxonomy, and campaign forwarding.

- [ ] **Step 4: Commit**
Run:
```bash
git add README.md tests/
git commit -m "docs: document analytics events, attribution setup, and verification"
```
