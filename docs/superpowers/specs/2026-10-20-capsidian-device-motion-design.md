# Design Spec: Capsidian Cross-Platform Interactive Device Motion Graphic

**Date:** 2026-10-20  
**Status:** Approved  
**Authoring Framework:** HyperFrames (`motion-graphics` skill)  
**Destination Canvas:** 1920x1080 (16:9 Landscape @ 60fps)  
**Total Run Duration:** 11.0 seconds  
**Artifact Directory:** `videos/capsidian-device-motion/`

---

## 1. Executive Summary & Objective

Produce a high-fidelity, design-led motion graphic promoting the **Capsidian** cross-platform mobile experience (https://capsidian.com/). Capsidian eliminates mobile Obsidian startup latency with zero-launch home screen widgets, OCR multi-capture, quick append, and calendar/task capture.

The motion graphic highlights **Dual-Device Synergy**: showcasing both an Android device (Material 3 widget, punch hole) and an iOS device (Dynamic Island, iOS widget) simultaneously in realistic 3D perspective, demonstrating synchronized zero-latency note capture directly into an Obsidian vault.

---

## 2. Visual Architecture & Layout Specifications

### 2.1 Stage & Atmospheric Background
- **Resolution**: `1920 × 1080px`
- **Color Palette**:
  - Obsidian Dark: `#070709` base, `#0F0F14` panel surfaces
  - Obsidian Purple Primary: `#7C3AED`, `#9333EA`
  - Electric Violet Glow: `rgba(147, 51, 234, 0.25)`
  - Accent Cyan / Emerald: `#06B6D4`, `#10B981`
  - High-Contrast Text: `#F8FAFC` (headline), `#94A3B8` (subtext)
- **Visual Texture**:
  - Subtle dark radial glow centered behind devices
  - Micro-grid dot matrix overlay with hardware-accelerated blending
  - Floating ambient spark particles

### 2.2 Dual Device 3D Rig
- **Android Device (Left Flank)**:
  - Coordinate: `x: 36%`, `y: 50%`
  - 3D Orientation: `rotateY(16deg) rotateX(4deg) translateZ(0)`
  - Hardware Cues: Slim dark titanium bezel, top-center camera punch hole, realistic screen glare overlay
  - Screen Assets: Material 3 home widget (`/public/material_android/entry_point.webp`), OCR scan viewfinder (`/public/material_android/ocr_mutli_cap/orc_multi_cap_1.webp`), and scan result (`ocr_mutli_cap_result.webp`)
- **iOS Device (Right Flank)**:
  - Coordinate: `x: 64%`, `y: 50%`
  - 3D Orientation: `rotateY(-16deg) rotateX(4deg) translateZ(0)`
  - Hardware Cues: Rounded aluminum corners, Dynamic Island pill at top, bottom iOS home indicator bar
  - Screen Assets: iOS home widget (`/public/material_ios/entry_point.webp`) and instant append note screen (`/public/material_ios/append/append_step_1.webp` / voice note)

### 2.3 Central Obsidian Markdown Card & HUD
- Sits between and slightly behind or surfacing between the two phones (`z-index: 25`).
- Displays instant Markdown rendering:
  ```markdown
  # 2026-10-20 Daily Note
  - [x] Captured book excerpt (OCR)
  - [ ] Action item from Voice Note
  ```
- Three floating glassmorphism telemetry badges:
  - `[ ⚡ No Vault Startup Lag ]`
  - `[ 📷 10-Page Batch OCR ]`
  - `[ 🔒 100% Local-First Markdown ]`

---

## 3. Timeline & Motion Choreography

| Time Window | Phase | Visual Action & GSAP Keyframes |
| :--- | :--- | :--- |
| **0.0s – 2.5s** | **Act 1: Zero-Launch Hook** | Kinetic typography reveals: *"Capture at the speed of thought."* Dual phones slide in from offscreen left & right (`x: -600 -> 0`, `x: +600 -> 0`, `ease: power4.out`). Phones tilt to ±16deg perspective. Ambient levitation loop engages. |
| **2.5s – 5.5s** | **Act 2: Interactive Widget Tap & Parity Sync** | Interactive pulse rings expand on Android OCR button and iOS Append button. Simultaneous simulated "tap" impact. Android screen transitions to live OCR viewfinder with vertical cyan laser scanline. iOS screen shows lightning text append. Floating badge: `[ Instant Widget Trigger ]`. |
| **5.5s – 8.5s** | **Act 3: The Markdown Forge** | Glowing central Obsidian Markdown card scales up from center (`scale: 0.6 -> 1.0`, `opacity: 0 -> 1`). Phones rotate inward to face the card. Telemetry badges burst outwards (`No Vault Lag`, `Direct Local Markdown`). Synced Obsidian purple energy wave pulses across stage. |
| **8.5s – 11.0s** | **Act 4: Outro Lockup & CTA** | Devices settle into hero position. Main headline morphs into official Capsidian Crystal Logo + Wordmark: *"Turn Fleeting Thoughts Into Permanent Obsidian Notes."* CTA badge: *"Available for Android & iOS — capsidian.com"*. Final shimmer hold. |

---

## 4. Technical Specifications & File Layout

### 4.1 Project Files
```
videos/capsidian-device-motion/
├── hyperframes.json
├── shot-plan.json
├── assets/
│   ├── android-home.webp
│   ├── android-ocr-scan.webp
│   ├── android-ocr-res.webp
│   ├── ios-home.webp
│   └── ios-append.webp
└── compositions/
    └── index.html
```

### 4.2 Composition & GSAP Standards
- Target Container: `<div id="root" data-composition-id="main" data-duration="11" data-width="1920" data-height="1080">`
- Paused Timeline: `const tl = gsap.timeline({ paused: true }); window.__timelines["main"] = tl; tl.seek(0);`
- Strictly deterministic and seek-safe: No untracked `setInterval`, `setTimeout`, or asynchronous DOM manipulations during rendering.
- Pure CSS 3D transforms for high performance and zero raster blur.

---

## 5. Verification Plan

1. **Static Validation**: `(cd videos/capsidian-device-motion && npx hyperframes check .)`
2. **Keyframe Proofs**:
   - `t=1.5s`: Dual 3D phone entrance & hook headline
   - `t=4.5s`: Active widget tap & OCR scanner sweep
   - `t=7.2s`: Central Markdown document forge & telemetry pills
   - `t=10.2s`: Final brand lockup & CTA
3. **Interactive Inspection**: `(cd videos/capsidian-device-motion && npx hyperframes preview --background)`
4. **Final Render**: `(cd videos/capsidian-device-motion && npx hyperframes render . --skill=motion-graphics -q high -o ./renders/video.mp4)`
