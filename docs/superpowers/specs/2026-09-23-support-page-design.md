# Support Page & Serverless Form Ingestion Specification

**Date:** 2026-09-23  
**Status:** Approved  
**Route:** `capsidian.com/support` (`/support.html`)  
**Firebase Project:** `keepsidian`

---

## 1. Overview & Goals

This specification details the architecture, UI layout, security rules, and data flow for the new Capsidian Support portal at `capsidian.com/support`.

### Core Goals
- Allow users to submit support inquiries, bug reports, and feedback through a dedicated, branded web form.
- Ingest form submissions directly into Google Cloud Firestore (`support_tickets` collection) using the Firebase Web SDK.
- Zero dependencies on third-party form SaaS or external email transactional services.
- Zero Cloud Functions requirement: submissions are reviewed directly in the Firebase Console.
- Maintain Capsidian's high-end obsidian dark-mode design system.

---

## 2. Page Architecture & User Interface

### 2.1 Routing & Multi-Page Bundling
- **File:** `support.html` (root) + `src/support.js` (script entry) + `src/style.css`.
- **Vite Config:** Bundled via `rollupOptions.input.support = resolve(__dirname, 'support.html')`.
- **Firebase Hosting Rewrite:** `/support` -> `/support.html` with clean URLs enabled.

### 2.2 Layout Structure
- **Navigation Bar**: Reuses the obsidian glassmorphism navbar from the main landing page, with Capsidian branding and a "← Back to Home" button.
- **Content Grid (2-Column Desktop / Stacked Mobile)**:
  - **Left Column (Self-Serve & Help Guidelines)**:
    - Title: *"How can we help?"*
    - Subtitle: *"Have questions about Capsidian, syncing issues, or widget configuration? Check our quick links or leave us a message."*
    - Troubleshooting quick tips (Vault Syncing, iOS/Android Widget setup, FAQ anchor).
    - SLA / Expected response time badge: *"Typical response time: within 24–48 hours"*.
  - **Right Column (Interactive Form Card)**:
    - Dark obsidian glass card (`background: rgba(18, 18, 22, 0.75)`, subtle glowing border).
    - Form inputs with clear validation indicators:
      - **Full Name** (text, optional).
      - **Email Address** (email, required, regex validation).
      - **Category** (select, required):
        - `Bug Report`
        - `Obsidian Sync Issue`
        - `Widget Issue`
        - `Feature Request`
        - `Account / Billing`
        - `Other Inquiry`
      - **Platform / OS** (select, required):
        - `iOS`
        - `macOS`
        - `Android`
        - `Windows`
        - `Web / General`
      - **Subject** (text, required, 5–200 characters).
      - **Description / Details** (textarea, required, 10–5000 characters).
      - **Honeypot Trap** (hidden field `website_url`, invisible to humans, trap for bots).
    - Submit Button: *"Send Message"*, dynamic spinner state (*"Submitting request..."*).

### 2.3 Post-Submission Confirmation State
When submission succeeds:
- Smooth in-place transition replacing form contents with an obsidian confirmation card.
- Visual checkmark accent badge.
- **Ticket Reference Code**: `#CAP-<ALPHANUMERIC>` (derived from Firestore document ID).
- Descriptive confirmation text: *"We've received your ticket. A member of our team will review your report and respond to [user's email] shortly."*
- Action buttons:
  - *"Back to Capsidian"* (links to `/`).
  - *"Submit Another Request"* (resets form and re-enables inputs).

---

## 3. Data Schema & Ingestion Pipeline

### 3.1 Firestore Document Structure
Documents are written to collection `/support_tickets`:

| Field | Type | Description |
|---|---|---|
| `ticketId` | `string` | Human-readable reference ID (e.g. `CAP-7B29F1`) |
| `name` | `string` | Submitter name (empty string if omitted) |
| `email` | `string` | Submitter email address (validated) |
| `category` | `string` | Selected issue category |
| `platform` | `string` | Selected device/OS platform |
| `subject` | `string` | Brief summary of issue |
| `description` | `string` | Full detail of issue |
| `status` | `string` | Initial status: `"new"` (filterable in Firebase Console) |
| `createdAt` | `timestamp` | Server timestamp (`serverTimestamp()`) |
| `userAgent` | `string` | Browser `navigator.userAgent` for diagnostic context |
| `source` | `string` | Constant `"web_support_form"` |

### 3.2 Abuse Mitigation & Guardrails
- **Honeypot Field**: If the hidden `website_url` input is populated, client immediately fakes success without making any Firestore call.
- **Client Cooldown**: Stores `capsidian_last_support_submission` timestamp in `localStorage`. Disallows repeat submissions within 60 seconds.
- **Button Disable**: Prevents rapid multi-clicks while the request is in-flight.

---

## 4. Firestore Security Rules

A new `firestore.rules` file enforces a strict write-only drop-box pattern:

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

---

## 5. Configuration & Integration Points

1. **`firebase.json`**:
   - Add `"firestore": { "rules": "firestore.rules" }`.
   - Add Hosting rewrite:
     ```json
     {
       "source": "/support",
       "destination": "/support.html"
     }
     ```
2. **`vite.config.js`**:
   - Add `support: resolve(__dirname, 'support.html')` to `rollupOptions.input`.
3. **Footer Navigation**:
   - Add `"Support"` link pointing to `/support` across `index.html`, `privacy.html`, and `terms.html`.

---

## 6. Verification & Testing Strategy

- **Build Verification**: Run `npm run build` to verify Vite bundles `support.html` and chunks without errors.
- **Validation Testing**:
  - Test required field checks (invalid email, short subject, empty description).
  - Test honeypot silent trap.
  - Test 60s submission cooldown.
- **Integration Test**:
  - Submit test ticket and verify document creation in Firestore collection `support_tickets`.
  - Verify security rules block unauthorized reads.
