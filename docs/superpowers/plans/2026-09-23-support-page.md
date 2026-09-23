# Support Page & Serverless Form Ingestion Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a dedicated `/support` page on `capsidian.com` that ingests user support inquiries directly into Google Cloud Firestore (`support_tickets` collection) with zero third-party services and zero Cloud Functions.

**Architecture:** Vite multi-page entry (`support.html` + `src/support.js`) styled with the existing obsidian design system (`src/style.css`). Uses modular Firebase Web SDK (`firebase/firestore/lite` or `firebase/firestore`) to write write-only tickets. Security is enforced via `firestore.rules` and client-side honeypot/rate-limiting.

**Tech Stack:** Vanilla JavaScript (ES modules), Vite 8, Firebase JS SDK v12, Cloud Firestore, HTML5/CSS3.

**Spec:** [docs/superpowers/specs/2026-09-23-support-page-design.md](file:///Users/khoa/PROJECTS/Capsidian-landing-page/docs/superpowers/specs/2026-09-23-support-page-design.md)

## Global Constraints

- **Route:** `capsidian.com/support` (served via `support.html` rewrite in `firebase.json` with `cleanUrls: true`).
- **No Third-Party Services:** No SendGrid, Resend, Formspree, or external email APIs.
- **No Cloud Functions:** Client writes directly to Firestore; tickets are viewed in Firebase Console.
- **Firebase Project:** `keepsidian` (App ID: `1:930753968628:web:3b239d69a0198964e461a1`).
- **Security:** Write-only drop-box pattern in `firestore.rules` (`allow read, update, delete: if false`).

---

### Task 1: Vite & Firebase Hosting Configuration

**Files:**
- Modify: `vite.config.js:13-21`
- Modify: `firebase.json:5-18`
- Modify: `package.json:13-16`

**Interfaces:**
- Consumes: Existing Vite multi-page configuration for `main`, `privacy`, and `terms`.
- Produces: Build entry `support` pointing to `support.html`, rewrite rule for `/support` to `/support.html`, and `firebase` dependency in `package.json`.

- [ ] **Step 1: Update package.json to include `firebase` dependency**

Ensure `firebase` is listed in `dependencies` in `package.json`:
```json
{
  "name": "capsidian-landing-page",
  "version": "0.0.0",
  "private": true,
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "vite build",
    "preview": "vite preview",
    "deploy": "npm run build && firebase deploy --only hosting",
    "tunnel": "ngrok http 5173"
  },
  "dependencies": {
    "firebase": "^12.19.0"
  },
  "devDependencies": {
    "vite": "^8.0.4"
  }
}
```

- [ ] **Step 2: Update `vite.config.js` to bundle `support.html`**

In `vite.config.js`, add `support` to `rollupOptions.input`:
```javascript
import { resolve } from 'path'
import { defineConfig } from 'vite'

const ngrokHosts = ['.ngrok-free.app', '.ngrok.app', '.ngrok.io','happy-kebab-swung.ngrok-free.dev']

export default defineConfig({
  server: {
    allowedHosts: ngrokHosts,
  },
  preview: {
    allowedHosts: ngrokHosts,
  },
  build: {
    rollupOptions: {
      input: {
        main: resolve(__dirname, 'index.html'),
        privacy: resolve(__dirname, 'privacy.html'),
        terms: resolve(__dirname, 'terms.html'),
        support: resolve(__dirname, 'support.html'),
      },
    },
  },
})
```

- [ ] **Step 3: Update `firebase.json` for `/support` rewrite and Firestore rules**

Add rewrite for `/support` and top-level `"firestore"` key:
```json
{
  "firestore": {
    "rules": "firestore.rules"
  },
  "hosting": {
    "public": "dist",
    "cleanUrls": true,
    "rewrites": [
      {
        "source": "/support",
        "destination": "/support.html"
      },
      {
        "source": "/privacy",
        "destination": "/privacy.html"
      },
      {
        "source": "/terms",
        "destination": "/terms.html"
      },
      {
        "source": "/legal",
        "destination": "/terms.html"
      }
    ],
...
```

- [ ] **Step 4: Commit build configuration**

```bash
git add package.json vite.config.js firebase.json
git commit -m "build: configure support page entry point and firebase rewrite"
```

---

### Task 2: Firestore Security Rules (`firestore.rules`)

**Files:**
- Create: `firestore.rules`

**Interfaces:**
- Consumes: Document schema defined in spec Section 4.
- Produces: Deployed security rules guarding the `support_tickets` collection.

- [ ] **Step 1: Write `firestore.rules`**

Create `firestore.rules` with strict schema validation:
```javascript
rules_version = '2';

service cloud.firestore {
  match /databases/{database}/documents {
    match /support_tickets/{ticketId} {
      // Public visitors can only create a ticket with valid fields and character bounds
      allow create: if request.resource.data.keys().hasAll([
                        'email', 'subject', 'description', 'category', 'platform', 'createdAt', 'status'
                      ])
                    && request.resource.data.email is string
                    && request.resource.data.email.size() >= 5
                    && request.resource.data.email.size() <= 120
                    && request.resource.data.subject is string
                    && request.resource.data.subject.size() >= 3
                    && request.resource.data.subject.size() <= 200
                    && request.resource.data.description is string
                    && request.resource.data.description.size() >= 10
                    && request.resource.data.description.size() <= 5000
                    && request.resource.data.status == 'new';

      // Disallow all public read, update, and delete operations
      allow read, update, delete: if false;
    }
  }
}
```

- [ ] **Step 2: Commit firestore rules**

```bash
git add firestore.rules
git commit -m "security: add write-only drop-box firestore security rules"
```

---

### Task 3: Firebase Client Module (`src/firebase.js`)

**Files:**
- Create: `src/firebase.js`

**Interfaces:**
- Consumes: Firebase Web SDK (`firebase/app`, `firebase/firestore`).
- Produces: Initialized `db` Firestore instance and helper `collection`, `addDoc`, `serverTimestamp`.

- [ ] **Step 1: Create `src/firebase.js`**

```javascript
import { initializeApp } from 'firebase/app';
import { getFirestore } from 'firebase/firestore';

const firebaseConfig = {
  projectId: "keepsidian",
  appId: "1:930753968628:web:3b239d69a0198964e461a1",
  storageBucket: "keepsidian.firebasestorage.app",
  apiKey: "AIzaSyANQw6RbbOeg3uN72xzNv6nY0vj5c9Guy8",
  authDomain: "keepsidian.firebaseapp.com",
  messagingSenderId: "930753968628",
  measurementId: "G-0H1YXBPJ8L"
};

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
```

- [ ] **Step 2: Commit Firebase client setup**

```bash
git add src/firebase.js
git commit -m "feat: configure modular Firebase client SDK for Firestore"
```

---

### Task 4: Support Page Markup (`support.html`)

**Files:**
- Create: `support.html`

**Interfaces:**
- Consumes: `src/style.css`, `public/favicon.svg`, `public/icons.svg`.
- Produces: Semantic HTML page for `/support` with navigation, two-column responsive layout, support form, and confirmation state container.

- [ ] **Step 1: Create `support.html`**

```html
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Support & Help Center — Capsidian</title>
  <meta name="description" content="Get help with Capsidian, report bugs, ask questions about Obsidian vault sync, or request new features.">
  <link rel="icon" type="image/svg+xml" href="/favicon.svg">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=JetBrains+Mono:wght@400;500&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="/src/style.css">
</head>
<body class="legal-page support-page">
  <!-- Navbar -->
  <header class="navbar" id="navbar">
    <div class="nav-container">
      <a href="/" class="nav-logo" aria-label="Capsidian Home">
        <svg class="logo-icon" viewBox="0 0 32 32" width="28" height="28" fill="none">
          <rect width="32" height="32" rx="8" fill="#7C3AED" fill-opacity="0.15"/>
          <path d="M16 6L26 12V20L16 26L6 20V12L16 6Z" stroke="#A78BFA" stroke-width="2" stroke-linejoin="round"/>
          <circle cx="16" cy="16" r="3" fill="#A78BFA"/>
        </svg>
        <span class="logo-text">Capsidian</span>
      </a>
      <div class="nav-actions">
        <a href="/" class="btn btn-secondary btn-sm">← Back to Home</a>
      </div>
    </div>
  </header>

  <!-- Support Container -->
  <main class="support-main-content">
    <div class="container support-grid-container">
      
      <!-- Left Column: Quick Help & Context -->
      <section class="support-sidebar-panel">
        <div class="support-header-badge">Help & Support</div>
        <h1 class="support-title">How can we help?</h1>
        <p class="support-subtitle">
          Have questions about Capsidian, need help setting up your Obsidian vault sync, or encountering an issue? Let us know and we'll get back to you shortly.
        </p>

        <div class="support-info-cards">
          <div class="support-info-card">
            <div class="info-card-icon">⚡</div>
            <div class="info-card-body">
              <h4>Average Response Time</h4>
              <p>We typically review and reply to inquiries within <strong>24 to 48 hours</strong>.</p>
            </div>
          </div>

          <div class="support-info-card">
            <div class="info-card-icon">🔒</div>
            <div class="info-card-body">
              <h4>Local-First & Private</h4>
              <p>Your notes stay on your device or your personal Obsidian sync vault. Capsidian never reads or stores your note content.</p>
            </div>
          </div>

          <div class="support-info-card">
            <div class="info-card-icon">💡</div>
            <div class="info-card-body">
              <h4>Common Quick Fixes</h4>
              <ul class="quick-fix-list">
                <li>Check that Capsidian has permission to access your Obsidian folder.</li>
                <li>Ensure you are on the latest app version from the App Store.</li>
                <li>For widget refresh delays, verify background app refresh is enabled.</li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      <!-- Right Column: Interactive Form & Confirmation View -->
      <section class="support-form-panel">
        <div class="support-form-card" id="support-card">
          
          <!-- Active Form View -->
          <form id="support-form" novalidate>
            <div class="form-header">
              <h2>Send us a message</h2>
              <p>Fill out the form below and our team will get back to you via email.</p>
            </div>

            <!-- Error Banner -->
            <div class="form-alert form-alert-error" id="form-error-alert" style="display: none;" role="alert"></div>

            <!-- Honeypot anti-spam trap (invisible to human users) -->
            <div class="hp-field" style="display: none !important;" aria-hidden="true">
              <label for="website_url">Leave this empty</label>
              <input type="text" id="website_url" name="website_url" tabindex="-1" autocomplete="off">
            </div>

            <!-- Name Field -->
            <div class="form-group">
              <label for="user_name" class="form-label">Name <span class="label-optional">(Optional)</span></label>
              <input type="text" id="user_name" name="name" class="form-control" placeholder="e.g. Alex" maxlength="80">
            </div>

            <!-- Email Field -->
            <div class="form-group">
              <label for="user_email" class="form-label">Email Address <span class="label-required">*</span></label>
              <input type="email" id="user_email" name="email" class="form-control" placeholder="alex@example.com" required maxlength="120">
              <div class="field-error" id="email-error"></div>
            </div>

            <!-- Category & Platform Row -->
            <div class="form-row">
              <div class="form-group col-half">
                <label for="issue_category" class="form-label">Category <span class="label-required">*</span></label>
                <select id="issue_category" name="category" class="form-control form-select" required>
                  <option value="" disabled selected>Select category...</option>
                  <option value="Bug Report">Bug Report</option>
                  <option value="Obsidian Sync Issue">Obsidian Sync Issue</option>
                  <option value="Widget Issue">Widget Issue</option>
                  <option value="Feature Request">Feature Request</option>
                  <option value="Account / Billing">Account / Billing</option>
                  <option value="Other Inquiry">Other Inquiry</option>
                </select>
                <div class="field-error" id="category-error"></div>
              </div>

              <div class="form-group col-half">
                <label for="platform" class="form-label">Platform / OS <span class="label-required">*</span></label>
                <select id="platform" name="platform" class="form-control form-select" required>
                  <option value="iOS" selected>iOS (iPhone / iPad)</option>
                  <option value="macOS">macOS</option>
                  <option value="Android">Android</option>
                  <option value="Windows">Windows</option>
                  <option value="General">General / Web</option>
                </select>
              </div>
            </div>

            <!-- Subject Field -->
            <div class="form-group">
              <label for="subject" class="form-label">Subject <span class="label-required">*</span></label>
              <input type="text" id="subject" name="subject" class="form-control" placeholder="Brief summary of your inquiry" required minlength="3" maxlength="200">
              <div class="field-error" id="subject-error"></div>
            </div>

            <!-- Description Field -->
            <div class="form-group">
              <label for="description" class="form-label">Description <span class="label-required">*</span></label>
              <textarea id="description" name="description" class="form-control form-textarea" rows="5" placeholder="Please describe the issue or question in detail (min. 10 characters)..." required minlength="10" maxlength="5000"></textarea>
              <div class="textarea-footer">
                <span class="field-error" id="description-error"></span>
                <span class="char-count" id="char-count">0 / 5000</span>
              </div>
            </div>

            <!-- Submit Button -->
            <div class="form-actions">
              <button type="submit" id="submit-btn" class="btn btn-primary btn-block">
                <span class="btn-text">Submit Request</span>
                <span class="btn-spinner" style="display: none;">
                  <svg class="spinner-icon" viewBox="0 0 24 24" width="18" height="18" fill="none">
                    <circle cx="12" cy="12" r="10" stroke="currentColor" stroke-width="3" stroke-dasharray="32" stroke-linecap="round"/>
                  </svg>
                  Submitting...
                </span>
              </button>
            </div>
            <p class="form-privacy-note">
              By submitting this form, you agree that we may contact you via email regarding this inquiry. See our <a href="/privacy" class="link-inline">Privacy Policy</a>.
            </p>
          </form>

          <!-- Success / Confirmation State (Hidden initially) -->
          <div id="support-success-view" class="support-success-card" style="display: none;">
            <div class="success-icon-badge">
              <svg viewBox="0 0 24 24" width="32" height="32" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                <polyline points="20 6 9 17 4 12"></polyline>
              </svg>
            </div>
            <h2>Request Received!</h2>
            <p class="success-intro">
              Thank you for reaching out. We've logged your request and our support team will get back to you shortly.
            </p>

            <div class="ticket-ref-box">
              <span class="ticket-ref-label">TICKET REFERENCE</span>
              <span class="ticket-ref-code" id="ticket-ref-code">#CAP-000000</span>
            </div>

            <p class="success-email-info">
              A reply will be sent to: <strong id="confirmation-email"></strong>
            </p>

            <div class="success-actions">
              <a href="/" class="btn btn-primary">Back to Capsidian</a>
              <button type="button" id="reset-form-btn" class="btn btn-secondary">Submit Another Request</button>
            </div>
          </div>

        </div>
      </section>

    </div>
  </main>

  <!-- Footer -->
  <footer class="footer">
    <div class="container footer-content">
      <div class="footer-brand">
        <a href="/" class="nav-logo">
          <svg class="logo-icon" viewBox="0 0 32 32" width="24" height="24" fill="none">
            <rect width="32" height="32" rx="8" fill="#7C3AED" fill-opacity="0.15"/>
            <path d="M16 6L26 12V20L16 26L6 20V12L16 6Z" stroke="#A78BFA" stroke-width="2" stroke-linejoin="round"/>
            <circle cx="16" cy="16" r="3" fill="#A78BFA"/>
          </svg>
          <span class="logo-text">Capsidian</span>
        </a>
        <p class="footer-tagline">Capture anything in seconds. Syncs seamlessly with Obsidian.</p>
      </div>
      <div class="footer-links">
        <div class="footer-col">
          <h4>Navigation</h4>
          <a href="/#features">Features</a>
          <a href="/#pricing">Pricing</a>
          <a href="/#faq">FAQ</a>
        </div>
        <div class="footer-col">
          <h4>Support & Legal</h4>
          <a href="/support">Support</a>
          <a href="/privacy">Privacy Policy</a>
          <a href="/terms">Terms of Service</a>
        </div>
      </div>
    </div>
    <div class="container footer-bottom">
      <p>&copy; 2026 Capsidian. All rights reserved.</p>
    </div>
  </footer>

  <script type="module" src="/src/support.js"></script>
</body>
</html>
```

- [ ] **Step 2: Commit `support.html`**

```bash
git add support.html
git commit -m "feat: add support page HTML markup and layout"
```

---

### Task 5: CSS Styles for Support Page (`src/style.css`)

**Files:**
- Modify: `src/style.css`

**Interfaces:**
- Consumes: Existing color tokens (`--bg-primary`, `--accent-primary`, glass card styles).
- Produces: Polished responsive styling for `.support-main-content`, `.support-grid-container`, `.support-form-card`, inputs, alerts, and `.support-success-card`.

- [ ] **Step 1: Add Support Page CSS to `src/style.css`**

Append dedicated support portal styles to `src/style.css`:
```css
/* ═══════════════════════════════════════════
   Support Page Styles
   ═══════════════════════════════════════════ */

.support-main-content {
  padding: 120px 0 80px;
  min-height: calc(100vh - 120px);
  position: relative;
  overflow: hidden;
}

.support-grid-container {
  display: grid;
  grid-template-columns: 1fr 1.2fr;
  gap: 48px;
  align-items: start;
}

@media (max-width: 960px) {
  .support-grid-container {
    grid-template-columns: 1fr;
    gap: 36px;
  }
}

.support-header-badge {
  display: inline-block;
  padding: 6px 14px;
  border-radius: 999px;
  background: rgba(124, 58, 237, 0.12);
  border: 1px solid rgba(167, 139, 250, 0.25);
  color: #C4B5FD;
  font-size: 0.85rem;
  font-weight: 600;
  margin-bottom: 16px;
}

.support-title {
  font-size: clamp(2rem, 3.5vw, 2.75rem);
  font-weight: 800;
  letter-spacing: -0.03em;
  margin-bottom: 14px;
  color: #FFFFFF;
}

.support-subtitle {
  font-size: 1.05rem;
  line-height: 1.6;
  color: var(--text-secondary, #94A3B8);
  margin-bottom: 32px;
}

.support-info-cards {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.support-info-card {
  display: flex;
  gap: 16px;
  padding: 20px;
  background: rgba(255, 255, 255, 0.02);
  border: 1px solid rgba(255, 255, 255, 0.06);
  border-radius: 14px;
  backdrop-filter: blur(12px);
  transition: border-color 0.2s ease, transform 0.2s ease;
}

.support-info-card:hover {
  border-color: rgba(167, 139, 250, 0.25);
  transform: translateY(-2px);
}

.info-card-icon {
  font-size: 1.5rem;
  line-height: 1;
}

.info-card-body h4 {
  font-size: 1rem;
  font-weight: 600;
  margin-bottom: 6px;
  color: #F8FAFC;
}

.info-card-body p {
  font-size: 0.9rem;
  line-height: 1.5;
  color: #94A3B8;
  margin: 0;
}

.quick-fix-list {
  margin: 8px 0 0 18px;
  padding: 0;
  font-size: 0.85rem;
  color: #94A3B8;
  line-height: 1.6;
}

/* Support Form Card */
.support-form-card {
  background: rgba(18, 18, 24, 0.85);
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 20px;
  padding: 36px;
  box-shadow: 0 20px 50px rgba(0, 0, 0, 0.4), 0 0 30px rgba(124, 58, 237, 0.08);
  backdrop-filter: blur(20px);
}

@media (max-width: 640px) {
  .support-form-card {
    padding: 24px;
  }
}

.form-header h2 {
  font-size: 1.5rem;
  font-weight: 700;
  color: #FFFFFF;
  margin-bottom: 6px;
}

.form-header p {
  font-size: 0.92rem;
  color: #94A3B8;
  margin-bottom: 24px;
}

.form-group {
  margin-bottom: 20px;
}

.form-row {
  display: flex;
  gap: 16px;
}

.col-half {
  flex: 1;
}

@media (max-width: 640px) {
  .form-row {
    flex-direction: column;
    gap: 0;
  }
}

.form-label {
  display: block;
  font-size: 0.88rem;
  font-weight: 600;
  color: #E2E8F0;
  margin-bottom: 8px;
}

.label-required {
  color: #F43F5E;
}

.label-optional {
  color: #64748B;
  font-weight: 400;
  font-size: 0.8rem;
}

.form-control {
  width: 100%;
  padding: 12px 16px;
  background: rgba(255, 255, 255, 0.04);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 10px;
  color: #FFFFFF;
  font-size: 0.95rem;
  font-family: inherit;
  transition: all 0.2s ease;
  box-sizing: border-box;
}

.form-control:focus {
  outline: none;
  border-color: #8B5CF6;
  background: rgba(139, 92, 246, 0.06);
  box-shadow: 0 0 0 3px rgba(139, 92, 246, 0.2);
}

.form-control.is-invalid {
  border-color: #F43F5E;
  background: rgba(244, 63, 94, 0.05);
}

.form-select {
  appearance: none;
  background-image: url("data:image/svg+xml;charset=UTF-8,%3csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%2394A3B8' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3e%3cpolyline points='6 9 12 15 18 9'%3e%3c/polyline%3e%3c/svg%3e");
  background-repeat: no-repeat;
  background-position: right 14px center;
  background-size: 16px;
  padding-right: 40px;
  cursor: pointer;
}

.form-select option {
  background: #181820;
  color: #FFFFFF;
}

.form-textarea {
  resize: vertical;
  min-height: 120px;
}

.textarea-footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-top: 6px;
}

.char-count {
  font-size: 0.78rem;
  color: #64748B;
  margin-left: auto;
}

.field-error {
  font-size: 0.8rem;
  color: #FB7185;
  margin-top: 5px;
}

.form-alert {
  padding: 12px 16px;
  border-radius: 10px;
  font-size: 0.9rem;
  margin-bottom: 20px;
  line-height: 1.4;
}

.form-alert-error {
  background: rgba(244, 63, 94, 0.12);
  border: 1px solid rgba(244, 63, 94, 0.3);
  color: #FECDD3;
}

.form-actions {
  margin-top: 24px;
}

.btn-block {
  width: 100%;
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 10px;
}

.form-privacy-note {
  font-size: 0.8rem;
  color: #64748B;
  margin-top: 16px;
  text-align: center;
  line-height: 1.5;
}

.form-privacy-note a {
  color: #A78BFA;
  text-decoration: underline;
}

/* Spinner */
.spinner-icon {
  animation: spin 0.9s linear infinite;
}

@keyframes spin {
  from { transform: rotate(0deg); }
  to { transform: rotate(360deg); }
}

/* Success Card */
.support-success-card {
  text-align: center;
  padding: 24px 12px;
  animation: fadeIn 0.3s ease-out;
}

@keyframes fadeIn {
  from { opacity: 0; transform: scale(0.98); }
  to { opacity: 1; transform: scale(1); }
}

.success-icon-badge {
  width: 68px;
  height: 68px;
  border-radius: 50%;
  background: rgba(16, 185, 129, 0.12);
  border: 2px solid rgba(16, 185, 129, 0.4);
  color: #34D399;
  display: flex;
  align-items: center;
  justify-content: center;
  margin: 0 auto 20px;
}

.support-success-card h2 {
  font-size: 1.75rem;
  font-weight: 700;
  color: #FFFFFF;
  margin-bottom: 12px;
}

.success-intro {
  font-size: 0.98rem;
  color: #94A3B8;
  max-width: 440px;
  margin: 0 auto 24px;
  line-height: 1.6;
}

.ticket-ref-box {
  background: rgba(255, 255, 255, 0.03);
  border: 1px dashed rgba(167, 139, 250, 0.35);
  border-radius: 12px;
  padding: 16px 24px;
  display: inline-flex;
  flex-direction: column;
  gap: 6px;
  margin-bottom: 20px;
}

.ticket-ref-label {
  font-size: 0.72rem;
  letter-spacing: 0.1em;
  font-weight: 700;
  color: #A78BFA;
}

.ticket-ref-code {
  font-family: 'JetBrains Mono', monospace;
  font-size: 1.4rem;
  font-weight: 700;
  color: #FFFFFF;
}

.success-email-info {
  font-size: 0.9rem;
  color: #CBD5E1;
  margin-bottom: 32px;
}

.success-actions {
  display: flex;
  gap: 14px;
  justify-content: center;
}

@media (max-width: 480px) {
  .success-actions {
    flex-direction: column;
  }
}
```

- [ ] **Step 2: Commit CSS updates**

```bash
git add src/style.css
git commit -m "style: add responsive styles for support page and confirmation screen"
```

---

### Task 6: Client Ingestion Logic (`src/support.js`)

**Files:**
- Create: `src/support.js`

**Interfaces:**
- Consumes: `src/firebase.js` (`db`), `collection`, `addDoc`, `serverTimestamp`.
- Produces: Form validation, honeypot filter, local storage 60s cooldown, Firestore write, error reporting, ticket code generator, and in-place state transitions.

- [ ] **Step 1: Create `src/support.js`**

```javascript
import './style.css';
import { db } from './firebase.js';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';

document.addEventListener('DOMContentLoaded', () => {
  const form = document.getElementById('support-form');
  const successView = document.getElementById('support-success-view');
  const submitBtn = document.getElementById('submit-btn');
  const btnText = submitBtn.querySelector('.btn-text');
  const btnSpinner = submitBtn.querySelector('.btn-spinner');
  const errorAlert = document.getElementById('form-error-alert');
  const resetBtn = document.getElementById('reset-form-btn');
  const ticketRefCode = document.getElementById('ticket-ref-code');
  const confirmationEmail = document.getElementById('confirmation-email');

  const descTextarea = document.getElementById('description');
  const charCount = document.getElementById('char-count');

  const COOLDOWN_KEY = 'capsidian_last_support_submission';
  const COOLDOWN_SECONDS = 60;

  // Character counter
  if (descTextarea && charCount) {
    descTextarea.addEventListener('input', () => {
      const len = descTextarea.value.length;
      charCount.textContent = `${len} / 5000`;
    });
  }

  // Clear errors on field focus
  form.querySelectorAll('.form-control').forEach(input => {
    input.addEventListener('input', () => {
      input.classList.remove('is-invalid');
      const errorDiv = document.getElementById(`${input.id.replace('user_', '')}-error`);
      if (errorDiv) errorDiv.textContent = '';
      hideGlobalError();
    });
  });

  const showGlobalError = (msg) => {
    errorAlert.textContent = msg;
    errorAlert.style.display = 'block';
    errorAlert.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  };

  const hideGlobalError = () => {
    errorAlert.style.display = 'none';
    errorAlert.textContent = '';
  };

  const setFieldError = (fieldId, msg) => {
    const field = document.getElementById(fieldId);
    if (field) field.classList.add('is-invalid');
    const errEl = document.getElementById(`${fieldId.replace('user_', '')}-error`);
    if (errEl) errEl.textContent = msg;
  };

  const validateForm = (data) => {
    let isValid = true;
    hideGlobalError();

    // Email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!data.email || !emailRegex.test(data.email)) {
      setFieldError('user_email', 'Please provide a valid email address.');
      isValid = false;
    } else if (data.email.length > 120) {
      setFieldError('user_email', 'Email must be under 120 characters.');
      isValid = false;
    }

    // Category validation
    if (!data.category) {
      setFieldError('issue_category', 'Please select an issue category.');
      isValid = false;
    }

    // Subject validation
    if (!data.subject || data.subject.trim().length < 3) {
      setFieldError('subject', 'Subject must be at least 3 characters.');
      isValid = false;
    } else if (data.subject.length > 200) {
      setFieldError('subject', 'Subject must be under 200 characters.');
      isValid = false;
    }

    // Description validation
    if (!data.description || data.description.trim().length < 10) {
      setFieldError('description', 'Description must be at least 10 characters.');
      isValid = false;
    } else if (data.description.length > 5000) {
      setFieldError('description', 'Description must be under 5000 characters.');
      isValid = false;
    }

    return isValid;
  };

  const generateTicketCode = (docId) => {
    if (docId && docId.length >= 6) {
      return `#CAP-${docId.slice(0, 6).toUpperCase()}`;
    }
    const rand = Math.random().toString(36).substring(2, 8).toUpperCase();
    return `#CAP-${rand}`;
  };

  const displaySuccess = (ticketId, email) => {
    ticketRefCode.textContent = ticketId;
    confirmationEmail.textContent = email;
    form.style.display = 'none';
    successView.style.display = 'block';
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Form Submission
  form.addEventListener('submit', async (e) => {
    e.preventDefault();

    // Honeypot check: silently drop bots
    const honeypot = document.getElementById('website_url');
    if (honeypot && honeypot.value.trim() !== '') {
      console.warn('Bot submission blocked.');
      displaySuccess('#CAP-BOT001', 'support@capsidian.com');
      return;
    }

    // Cooldown check
    const lastSubmit = localStorage.getItem(COOLDOWN_KEY);
    const now = Date.now();
    if (lastSubmit && (now - parseInt(lastSubmit, 10)) < COOLDOWN_SECONDS * 1000) {
      const waitSec = Math.ceil((COOLDOWN_SECONDS * 1000 - (now - parseInt(lastSubmit, 10))) / 1000);
      showGlobalError(`Please wait ${waitSec} seconds before submitting another support inquiry.`);
      return;
    }

    const formData = new FormData(form);
    const payload = {
      name: (formData.get('name') || '').toString().trim(),
      email: (formData.get('email') || '').toString().trim(),
      category: (formData.get('category') || '').toString().trim(),
      platform: (formData.get('platform') || '').toString().trim(),
      subject: (formData.get('subject') || '').toString().trim(),
      description: (formData.get('description') || '').toString().trim(),
    };

    if (!validateForm(payload)) {
      return;
    }

    // Loading UI state
    submitBtn.disabled = true;
    btnText.style.display = 'none';
    btnSpinner.style.display = 'inline-flex';

    try {
      const ticketRef = await addDoc(collection(db, 'support_tickets'), {
        name: payload.name,
        email: payload.email,
        category: payload.category,
        platform: payload.platform,
        subject: payload.subject,
        description: payload.description,
        status: 'new',
        createdAt: serverTimestamp(),
        userAgent: navigator.userAgent || 'Unknown',
        source: 'web_support_form'
      });

      localStorage.setItem(COOLDOWN_KEY, Date.now().toString());
      const ticketId = generateTicketCode(ticketRef.id);
      displaySuccess(ticketId, payload.email);

    } catch (err) {
      console.error('Support ticket submission error:', err);
      showGlobalError('Could not send your message. Please check your internet connection or try again.');
    } finally {
      submitBtn.disabled = false;
      btnText.style.display = 'inline';
      btnSpinner.style.display = 'none';
    }
  });

  // Reset form handler
  if (resetBtn) {
    resetBtn.addEventListener('click', () => {
      form.reset();
      if (charCount) charCount.textContent = '0 / 5000';
      hideGlobalError();
      form.querySelectorAll('.is-invalid').forEach(el => el.classList.remove('is-invalid'));
      successView.style.display = 'none';
      form.style.display = 'block';
    });
  }
});
```

- [ ] **Step 2: Commit `src/support.js`**

```bash
git add src/support.js
git commit -m "feat: implement client-side support form validation and Firestore ingestion"
```

---

### Task 7: Update Site Navigation & Footers

**Files:**
- Modify: `index.html` (footer links)
- Modify: `privacy.html` (footer links)
- Modify: `terms.html` (footer links)

**Interfaces:**
- Consumes: `/support` URL.
- Produces: Integrated footer links so visitors on all pages can reach the Support portal.

- [ ] **Step 1: Add Support link to `index.html` footer**

Ensure the Support & Legal footer column in `index.html` includes:
```html
<a href="/support">Support</a>
<a href="/privacy">Privacy Policy</a>
<a href="/terms">Terms of Service</a>
```

- [ ] **Step 2: Add Support link to `privacy.html` footer**

Ensure the footer in `privacy.html` contains the link to `/support`.

- [ ] **Step 3: Add Support link to `terms.html` footer**

Ensure the footer in `terms.html` contains the link to `/support`.

- [ ] **Step 4: Commit footer updates**

```bash
git add index.html privacy.html terms.html
git commit -m "feat: link to /support in site footers across index, privacy, and terms"
```

---

### Task 8: Verification & Build Check

**Files:**
- Test target: `dist/` production bundle

- [ ] **Step 1: Run production Vite build**

Run: `npm run build`
Expected: Successfully generates `dist/index.html`, `dist/support.html`, `dist/privacy.html`, `dist/terms.html`, and bundled JS/CSS assets without warnings or errors.

- [ ] **Step 2: Verify `dist/support.html` and assets**

Check that `dist/support.html` exists and references bundled CSS and JS.

- [ ] **Step 3: Test local dev server / preview**

Run: `npm run preview` (or check build output) to verify routing and form rendering.
