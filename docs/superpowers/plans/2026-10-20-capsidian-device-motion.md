# Capsidian Interactive Device Motion Graphic Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Create a high-end 11-second 1920x1080 motion graphic in `videos/capsidian-device-motion/` promoting Capsidian's cross-platform zero-latency Obsidian capture using real Android & iOS interactive device mockups.

**Architecture:** Pure HTML5/CSS 3D dual-device chassis composition powered by a deterministic, paused GSAP master timeline (`window.__timelines["main"] = tl; tl.seek(0);`) adhering to the HyperFrames composition contract and `motion-graphics` workflow.

**Tech Stack:** HyperFrames, GSAP 3.14.2, Vanilla HTML5/CSS3 (3D transforms), WebP media assets.

**Spec:** [`docs/superpowers/specs/2026-10-20-capsidian-device-motion-design.md`](file:///Users/khoa/PROJECTS/Capsidian-landing-page/docs/superpowers/specs/2026-10-20-capsidian-device-motion-design.md)

## Global Constraints

- Canvas resolution: exactly `1920 × 1080px` (`16:9` aspect ratio)
- Composition duration: exactly `11.0` seconds
- Framework contract: Target `#root` container with `data-composition-id="main"`, `data-duration="11"`, `data-width="1920"`, `data-height="1080"`, paused GSAP timeline anchored to `window.__timelines["main"] = tl; tl.seek(0);`
- Determinism: 100% seek-safe, no `setInterval`, `setTimeout`, or asynchronous DOM updates during playback
- Local Assets: All media referenced relatively from `videos/capsidian-device-motion/assets/`

---

### Task 1: Project Initialization & Asset Staging

**Files:**
- Create: `videos/capsidian-device-motion/hyperframes.json`
- Create: `videos/capsidian-device-motion/shot-plan.json`
- Create: `videos/capsidian-device-motion/assets/android-home.webp`
- Create: `videos/capsidian-device-motion/assets/android-ocr-scan.webp`
- Create: `videos/capsidian-device-motion/assets/android-ocr-res.webp`
- Create: `videos/capsidian-device-motion/assets/ios-home.webp`
- Create: `videos/capsidian-device-motion/assets/ios-append.webp`

**Interfaces:**
- Consumes: `/public/material_android/`, `/public/material_ios/`
- Produces: Project-local assets directory and configuration files required by HyperFrames CLI and builder

- [ ] **Step 1: Create project directory and hyperframes.json**

```json
{
  "$schema": "https://hyperframes.heygen.com/schema/hyperframes.json",
  "registry": "https://raw.githubusercontent.com/heygen-com/hyperframes/main/registry",
  "paths": {
    "blocks": "compositions",
    "components": "compositions/components",
    "assets": "assets"
  },
  "media": {
    "autoProxy": true
  },
  "authoringSkill": "motion-graphics"
}
```

- [ ] **Step 2: Create shot-plan.json**

Create `videos/capsidian-device-motion/shot-plan.json` with envelope, chosen category `webpage` / `interactive-device`, asset mappings, and shot brief.

- [ ] **Step 3: Copy required screenshot assets into project-local assets folder**

Copy:
- `/public/material_android/entry_point.webp` -> `videos/capsidian-device-motion/assets/android-home.webp`
- `/public/material_android/ocr_mutli_cap/orc_multi_cap_1.webp` -> `videos/capsidian-device-motion/assets/android-ocr-scan.webp`
- `/public/material_android/ocr_mutli_cap/ocr_mutli_cap_result.webp` -> `videos/capsidian-device-motion/assets/android-ocr-res.webp`
- `/public/material_ios/entry_point.webp` -> `videos/capsidian-device-motion/assets/ios-home.webp`
- `/public/material_ios/append/append_step_1.webp` -> `videos/capsidian-device-motion/assets/ios-append.webp`

- [ ] **Step 4: Verify asset files exist and are non-empty**

Run: `ls -lh videos/capsidian-device-motion/assets/`
Expected: 5 `.webp` files, all non-zero bytes.

- [ ] **Step 5: Commit**

```bash
git add videos/capsidian-device-motion/
git commit -m "feat(video): initialize capsidian-device-motion project and stage assets"
```

---

### Task 2: Dual Device CSS 3D Chassis & Stage Setup

**Files:**
- Create: `videos/capsidian-device-motion/compositions/index.html`

**Interfaces:**
- Consumes: `videos/capsidian-device-motion/assets/*.webp`
- Produces: HTML/CSS structure with 3D perspective stage, Android chassis, iOS chassis, and ambient lighting

- [ ] **Step 1: Author composition base HTML with 3D stage and phone chassis**

Build `videos/capsidian-device-motion/compositions/index.html` containing:
- Google Fonts (`Inter:wght@400;600;700;800`, `JetBrains+Mono:wght@500;700`)
- GSAP 3.14.2 CDN bundle
- Root container: `<div id="root" data-composition-id="main" data-duration="11" data-width="1920" data-height="1080">`
- Background atmosphere: radial gradient `#0c0c12` -> `#050508`, micro-grid pattern, animated particle field
- Stage container: `perspective: 1400px; transform-style: preserve-3d;`
- Android phone rig (`#phone-android`):
  - Chassis with dark titanium finish, bezel, and curved radius `44px`
  - Punch-hole camera (`#android-punch-hole`)
  - Screen container with dynamic viewport swapping layers (`.screen-img.active`, `.screen-img.next`)
  - Glass reflection sheen overlay
- iOS phone rig (`#phone-ios`):
  - Chassis with space black finish, bezel, and curved radius `52px`
  - Dynamic Island pill (`#ios-dynamic-island`)
  - iOS home indicator bar at bottom
  - Screen container with viewport swapping layers
  - Glass reflection sheen overlay

- [ ] **Step 2: Verify HTML layout loads cleanly**

Run: `node -e 'const fs=require("fs"); const c=fs.readFileSync("videos/capsidian-device-motion/compositions/index.html","utf8"); if(!c.includes("phone-android")||!c.includes("phone-ios")) process.exit(1); console.log("Chassis DOM OK");'`
Expected: `Chassis DOM OK`

- [ ] **Step 3: Commit**

```bash
git add videos/capsidian-device-motion/compositions/index.html
git commit -m "feat(video): build 3D dual device phone chassis stage in index.html"
```

---

### Task 3: Interactive Hotspots, Telemetry Badges & Obsidian Markdown Card

**Files:**
- Modify: `videos/capsidian-device-motion/compositions/index.html`

**Interfaces:**
- Consumes: Phone chassis DOM from Task 2
- Produces: Overlays for interactive hotspot pulses, laser scanline, central Obsidian Markdown note card, floating telemetry badges, brand header & CTA

- [ ] **Step 1: Add Interactive Hotspot Overlays & Laser Scanner**

Add to `index.html`:
- Android widget OCR hotspot ring (`#hotspot-ocr`) at `top: 43.5%; left: 26.3%` with pulsing radar wave
- iOS widget Append hotspot ring (`#hotspot-append`) with pulsing wave
- High-tech vertical laser scan line (`#ocr-laser-line`) inside Android phone screen with neon cyan glow (`box-shadow: 0 0 15px #06b6d4`)

- [ ] **Step 2: Add Central Obsidian Markdown Card**

Add to `index.html`:
- Card container (`#markdown-forge-card`) styled like an Obsidian dark theme note:
  - Header with Obsidian purple icon + note title: `"Daily Note — 2026-10-20.md"`
  - Body with formatted Markdown:
    - Heading: `## ⚡ Quick Captures`
    - Checkboxes: `- [x] Book highlight: Zero-launch speed` and `- [ ] Audio action item`
    - Formatted code snippet block
  - Glassmorphic border with subtle violet edge glow

- [ ] **Step 3: Add Floating Telemetry Badges & Typography HUD**

Add:
- Intro headline: `"Zero-Launch Capture. Every Device."` (`#intro-headline`)
- Three telemetry chips:
  - Chip 1: `⚡ No Vault Startup Lag` (`#badge-lag`)
  - Chip 2: `📷 10-Page Batch OCR` (`#badge-ocr`)
  - Chip 3: `🔒 100% Local-First Markdown` (`#badge-local`)
- Outro lockup (`#outro-lockup`):
  - Capsidian Crystal Mark (SVG polygon crystal) + Wordmark
  - Tagline: `"Turn Fleeting Thoughts Into Permanent Obsidian Notes."`
  - CTA button pill: `"Available for Android & iOS — capsidian.com"`

- [ ] **Step 4: Verify all interactive DOM elements are present**

Run: `node -e 'const fs=require("fs"); const c=fs.readFileSync("videos/capsidian-device-motion/compositions/index.html","utf8"); ["markdown-forge-card","ocr-laser-line","outro-lockup","badge-lag"].forEach(id => { if(!c.includes(id)) throw new Error("Missing "+id); }); console.log("All overlay elements OK");'`
Expected: `All overlay elements OK`

- [ ] **Step 5: Commit**

```bash
git add videos/capsidian-device-motion/compositions/index.html
git commit -m "feat(video): add interactive hotspots, laser scanline, and markdown card"
```

---

### Task 4: GSAP Deterministic Timeline Choreography (Acts 1–4)

**Files:**
- Modify: `videos/capsidian-device-motion/compositions/index.html`

**Interfaces:**
- Consumes: All DOM elements from Tasks 2 & 3
- Produces: Complete paused GSAP master timeline (`window.__timelines["main"] = tl; tl.seek(0);`) with 11.0s duration

- [ ] **Step 1: Write GSAP Timeline Keyframes**

Inside `<script>` in `index.html`:
- Instantiate `const tl = gsap.timeline({ paused: true });`
- **Act 1 (0.0s – 2.5s)**:
  - Intro headline reveals with clip-path wipe (`duration: 0.8, ease: "power3.out"`), holds until 2.2s, then fades out.
  - `#phone-android` enters from `x: -800, rotateY: 35, opacity: 0` to `x: 0, rotateY: 16, opacity: 1` (`0.4s -> 2.2s, ease: "power4.out"`).
  - `#phone-ios` enters from `x: 800, rotateY: -35, opacity: 0` to `x: 0, rotateY: -16, opacity: 1` (`0.5s -> 2.3s, ease: "power4.out"`).
  - Continuous gentle floating bob starts (`y: "+=12", repeat: -1, yoyo: true, ease: "sine.inOut"`).
- **Act 2 (2.5s – 5.5s)**:
  - Pulse rings `#hotspot-ocr` and `#hotspot-append` expand and ping (`scale: 1 -> 2.4, opacity: 1 -> 0, repeat: 2`).
  - At 3.3s, tap impact: phone chassis micro-scale bounce (`scale: 0.95 -> 1.0`).
  - Android screen reveals OCR viewfinder; `#ocr-laser-line` sweeps vertically from top to bottom (`y: 0 -> 480px, duration: 1.4s, ease: "power1.inOut"`).
  - iOS screen transitions to append note input.
  - Floating badge `#badge-ocr` pops in with spring bounce.
- **Act 3 (5.5s – 8.5s)**:
  - Phones angle slightly inward (`rotateY: ±10deg`).
  - Central `#markdown-forge-card` ascends from depth (`scale: 0.6 -> 1.0, z: -200 -> 50, opacity: 0 -> 1, duration: 1.0, ease: "back.out(1.4)"`).
  - Markdown checklist items check off in sequence with green checkmark flash.
  - Badges `#badge-lag` and `#badge-local` burst out to the left and right (`x: -120`, `x: 120`, `ease: "power3.out"`).
  - Radial purple aura pulses (`scale: 0.8 -> 1.5, opacity: 0.4 -> 0`).
- **Act 4 (8.5s – 11.0s)**:
  - Central markdown card gracefully eases back (`opacity: 0.2, scale: 0.9`).
  - Phones align into hero center stance (`x: -240` and `x: 240`, `rotateY: ±8deg`).
  - Outro lockup `#outro-lockup` reveals: crystal mark draws SVG stroke, wordmark fades in, CTA button illuminates with cyan shimmer sweep.
  - Timeline hold at 11.0s.
- Anchor to `window.__timelines["main"] = tl; tl.seek(0);`

- [ ] **Step 2: Run static HyperFrames check**

Run: `(cd videos/capsidian-device-motion && npx hyperframes check .)`
Expected: Pass without syntax errors or contract violations.

- [ ] **Step 3: Commit**

```bash
git add videos/capsidian-device-motion/compositions/index.html
git commit -m "feat(video): implement complete 11s GSAP deterministic timeline choreography"
```

---

### Task 5: HyperFrames Validation, Proof Snapshots & Verification

**Files:**
- Create: `videos/capsidian-device-motion/.hyperframes/artifacts/snapshots/`

**Interfaces:**
- Consumes: `videos/capsidian-device-motion/compositions/index.html`
- Produces: Proof snapshot images at `t=1.5s`, `t=4.5s`, `t=7.2s`, `t=10.2s`

- [ ] **Step 1: Execute hyperframes check in video directory**

Run: `(cd videos/capsidian-device-motion && npx hyperframes check .)`
Expected: All composition tracks, durations, and scripts validate with 0 errors.

- [ ] **Step 2: Capture keyframe proof snapshots**

Run: `(cd videos/capsidian-device-motion && npx hyperframes snapshot --at 1.5,4.5,7.2,10.2)`
Expected: 4 snapshot images created showing:
1. `t=1.5s`: Dual 3D phone entrance + headline
2. `t=4.5s`: OCR scanline & simulated widget tap
3. `t=7.2s`: Central Markdown forge & telemetry pills
4. `t=10.2s`: Brand lockup, CTA & settled devices

- [ ] **Step 3: Inspect snapshots to verify visual quality**

Inspect snapshot output files using `list_dir` / `view_file` to confirm clean rendering with zero glitches.

- [ ] **Step 4: Launch background preview server for interactive review**

Run: `(cd videos/capsidian-device-motion && npx hyperframes preview --background)`

- [ ] **Step 5: Ask user canonical render approval**

Ask the canonical approval question: *"Render now, or what changes?"*

- [ ] **Step 6: Commit and render upon approval**

```bash
git add videos/capsidian-device-motion/
git commit -m "chore(video): verify composition snapshots and prepare for production render"
```
Run: `(cd videos/capsidian-device-motion && npx hyperframes render . --skill=motion-graphics -q high -o ./renders/video.mp4)`
Verify `videos/capsidian-device-motion/renders/video.mp4` exists, has duration ~11s, and non-zero byte size.
