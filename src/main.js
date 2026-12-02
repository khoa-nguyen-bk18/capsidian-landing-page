// ═══════════════════════════════════════════
// Capsidian Landing Page - Main JS
// ═══════════════════════════════════════════

// Import CSS for Vite pipeline
import './style.css';
import {
  initAnalytics,
  enrichStoreLinks,
  trackPageView,
  trackClickInstall,
  trackScrollMilestone,
  trackSimulatorFeature,
  trackSimulatorStep,
  trackFaqToggle,
  trackOutboundClick,
  trackSimulatorPlatform,
  trackSimulatorFlowComplete
} from './analytics.js';

// --- Analytics Initialization & Attribution ---
initAnalytics().then(() => {
  trackPageView();
});
enrichStoreLinks();

// --- CTA Click Tracking ---
document.querySelectorAll('[data-track-cta]').forEach(el => {
  el.addEventListener('click', () => {
    const ctaLocation = el.getAttribute('data-track-cta') || 'unknown';
    const destUrl = el.href || el.getAttribute('href') || '';
    const platform = el.getAttribute('data-track-platform') || null;
    trackClickInstall(ctaLocation, destUrl, platform);
  });
});

// --- Navbar Download Dropdown ---
document.querySelectorAll('[data-download-dropdown]').forEach(dropdown => {
  const trigger = dropdown.querySelector('.nav-download-trigger');
  if (!trigger) return;

  const setOpen = (isOpen) => {
    dropdown.classList.toggle('open', isOpen);
    trigger.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
  };

  trigger.addEventListener('click', (e) => {
    e.stopPropagation();
    setOpen(!dropdown.classList.contains('open'));
  });

  dropdown.querySelectorAll('.nav-download-item').forEach(item => {
    item.addEventListener('click', () => setOpen(false));
  });

  document.addEventListener('click', (e) => {
    if (!dropdown.contains(e.target)) {
      setOpen(false);
    }
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && dropdown.classList.contains('open')) {
      setOpen(false);
      trigger.focus();
    }
  });
});

// --- Outbound Link Tracking ---
document.querySelectorAll('a[data-track-outbound]').forEach(link => {
  link.addEventListener('click', () => {
    const label = link.getAttribute('data-track-outbound') || link.textContent.trim() || 'outbound';
    trackOutboundClick(link.href, label);
  });
});

// --- Scroll Milestone Tracking (25%, 50%, 75%, 90%) ---
if (typeof IntersectionObserver !== 'undefined') {
  if (document.body && getComputedStyle(document.body).position === 'static') {
    document.body.style.position = 'relative';
  }

  const milestones = [25, 50, 75, 90];
  const milestoneObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        const pct = parseInt(entry.target.getAttribute('data-milestone'), 10);
        if (pct) {
          trackScrollMilestone(pct);
          milestoneObserver.unobserve(entry.target);
          entry.target.remove();
        }
      }
    });
  }, { threshold: 0 });

  milestones.forEach(percentage => {
    const sentinel = document.createElement('div');
    sentinel.className = 'scroll-milestone-sentinel';
    sentinel.setAttribute('data-milestone', String(percentage));
    sentinel.setAttribute('aria-hidden', 'true');
    sentinel.style.position = 'absolute';
    sentinel.style.top = `${percentage}%`;
    sentinel.style.left = '0';
    sentinel.style.width = '1px';
    sentinel.style.height = '1px';
    sentinel.style.pointerEvents = 'none';
    sentinel.style.visibility = 'hidden';
    if (document.body) {
      document.body.appendChild(sentinel);
      milestoneObserver.observe(sentinel);
    }
  });
}

// Check reduced motion preference
const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// --- Navbar Scroll State using IntersectionObserver (Zero window scroll listeners) ---
const navbar = document.getElementById('navbar');
const mainContent = document.getElementById('main-content');

if (navbar && mainContent) {
  const navSentinel = document.createElement('div');
  navSentinel.style.position = 'absolute';
  navSentinel.style.top = '0';
  navSentinel.style.left = '0';
  navSentinel.style.width = '1px';
  navSentinel.style.height = '40px';
  navSentinel.style.pointerEvents = 'none';
  navSentinel.style.visibility = 'hidden';
  document.body.prepend(navSentinel);

  const navObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) {
        navbar.classList.add('scrolled');
      } else {
        navbar.classList.remove('scrolled');
      }
    });
  }, { threshold: 0 });

  navObserver.observe(navSentinel);
}

// --- Intersection Observer for Micro-motion Scroll Reveals ---
const revealElements = document.querySelectorAll('.reveal');

if (prefersReducedMotion || typeof IntersectionObserver === 'undefined') {
  revealElements.forEach(el => el.classList.add('visible'));
} else {
  document.documentElement.classList.add('js-reveal-ready');
  const revealObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('visible');
        revealObserver.unobserve(entry.target);
      }
    });
  }, {
    threshold: 0,
    rootMargin: '150px 0px 150px 0px'
  });

  revealElements.forEach(el => {
    const rect = el.getBoundingClientRect();
    if (rect.top < window.innerHeight + 150) {
      el.classList.add('visible');
    } else {
      revealObserver.observe(el);
    }
  });
}

// --- Accessible FAQ Accordion ---
const faqItems = document.querySelectorAll('.faq-item');

faqItems.forEach(item => {
  const questionBtn = item.querySelector('.faq-question');
  if (!questionBtn) return;

  questionBtn.addEventListener('click', () => {
    const isCurrentlyActive = item.classList.contains('active');
    const questionSpan = questionBtn.querySelector('span');
    const questionText = (questionSpan ? questionSpan.textContent : questionBtn.textContent || '').trim();

    // Close sibling items
    faqItems.forEach(other => {
      if (other !== item) {
        other.classList.remove('active');
        const otherBtn = other.querySelector('.faq-question');
        if (otherBtn) otherBtn.setAttribute('aria-expanded', 'false');
      }
    });

    // Toggle current item
    if (isCurrentlyActive) {
      item.classList.remove('active');
      questionBtn.setAttribute('aria-expanded', 'false');
      trackFaqToggle(questionText, 'collapse');
    } else {
      item.classList.add('active');
      questionBtn.setAttribute('aria-expanded', 'true');
      trackFaqToggle(questionText, 'expand');
    }
  });
});

// --- Hero Image 3D Tilt with rAF Spring Easing ---
const heroTilt = document.getElementById('hero-tilt');

if (heroTilt && !prefersReducedMotion) {
  const heroImg = heroTilt.querySelector('img');
  let rafId = null;
  let targetX = 0;
  let targetY = 0;
  let currentX = 0;
  let currentY = 0;

  function updateTilt() {
    currentX += (targetX - currentX) * 0.1;
    currentY += (targetY - currentY) * 0.1;

    if (heroImg) {
      heroImg.style.transform = `perspective(1000px) rotateX(${currentY.toFixed(2)}deg) rotateY(${currentX.toFixed(2)}deg) scale3d(1.01, 1.01, 1.01)`;
    }

    if (Math.abs(targetX - currentX) > 0.01 || Math.abs(targetY - currentY) > 0.01) {
      rafId = requestAnimationFrame(updateTilt);
    } else {
      rafId = null;
    }
  }

  heroTilt.addEventListener('mousemove', (e) => {
    const rect = heroTilt.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width;
    const y = (e.clientY - rect.top) / rect.height;

    targetX = (x - 0.5) * 10;
    targetY = (y - 0.5) * -10;

    if (!rafId) {
      rafId = requestAnimationFrame(updateTilt);
    }
  }, { passive: true });

  heroTilt.addEventListener('mouseleave', () => {
    targetX = 0;
    targetY = 0;
    if (!rafId) {
      rafId = requestAnimationFrame(updateTilt);
    }
  });
}

// --- Smooth Anchor Navigation ---
document.querySelectorAll('a[href^="#"]').forEach(anchor => {
  anchor.addEventListener('click', function(e) {
    const targetId = this.getAttribute('href');
    if (targetId === '#' || targetId === '#top' || !targetId) {
      e.preventDefault();
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    try {
      const el = document.querySelector(targetId);
      if (el) {
        e.preventDefault();
        const isMobile = window.innerWidth <= 1024;
        const navHeight = navbar ? navbar.offsetHeight : 60;
        // On mobile, account for navbar + sticky mobile quick-jump bar
        const navOffset = isMobile ? (navHeight + 64) : (navHeight + 28);
        const top = el.getBoundingClientRect().top + window.scrollY - navOffset;
        window.scrollTo({ top, behavior: 'smooth' });
        if (history.replaceState) {
          history.replaceState(null, '', targetId);
        }
      }
    } catch {
      // Ignore invalid query selectors
    }
  });
});

// ═══════════════════════════════════════════
// Interactive Multi-Platform Phone Simulator
// ═══════════════════════════════════════════

export function detectPlatform() {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') {
    return 'android';
  }
  const ua = navigator.userAgent || '';
  const isIOS = /iPad|iPhone|iPod/.test(ua) || 
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  if (isIOS) return 'ios';

  const isAndroid = /Android/i.test(ua);
  if (isAndroid) return 'android';

  return 'android';
}

export const SIM_CONFIG_ANDROID = {
  home: {
    id: 'home',
    title: 'Android Home Screen',
    badge: 'ENTRY POINT',
    tagline: 'The Capsidian widget lives on your Android home screen for instant zero-launch capture.',
    specs: [
      'Instant-access home screen widget',
      'One-tap triggers for OCR, Append, Tasks, and Voice',
      'Direct system share sheet integration'
    ],
    stepTitle: 'Interact with the Widget',
    stepDesc: 'Click any pulsing hotspot on the widget pill or the YouTube app to test drive a live capture flow.',
    image: '/material_android/entry_point.webp',
    hotspots: [
      {
        id: 'hotspot-ocr',
        label: 'OCR Multi-Cap',
        tooltip: 'Scan Book (OCR)',
        top: 43.5,
        left: 26.3,
        width: 14.2,
        height: 6.8,
        borderRadius: '10px',
        targetFlow: 'ocr',
        targetStep: 0
      },
      {
        id: 'hotspot-calendar',
        label: 'Calendar & Task',
        tooltip: 'Schedule Task',
        tooltipPosition: 'bottom',
        top: 43.5,
        left: 59.8,
        width: 14.2,
        height: 6.8,
        borderRadius: '10px',
        targetFlow: 'calendar',
        targetStep: 0
      },
      {
        id: 'hotspot-append',
        label: 'Quick Append',
        tooltip: 'Quick Append',
        top: 43.5,
        left: 76.3,
        width: 14.2,
        height: 6.8,
        borderRadius: '10px',
        targetFlow: 'append',
        targetStep: 0
      },
      {
        id: 'hotspot-youtube',
        label: 'Save Youtube Link',
        tooltip: 'Save Youtube link',
        top: 67.0,
        left: 31.4,
        width: 14.0,
        height: 7.2,
        borderRadius: '16px',
        targetFlow: 'share',
        targetStep: 0
      }
    ]
  },
  ocr: {
    id: 'ocr',
    title: 'AI OCR Multi-Capture',
    badge: 'FEATURE 01: OCR MULTI-CAP',
    tagline: 'Snap text from physical books and handwritten notes directly into formatted Markdown.',
    specs: [
      'Multi-page batch capture (up to 10 pages per scan)',
      'High-accuracy on-device OCR engine',
      'Auto-embeds source photo & formatted Markdown in Obsidian'
    ],
    steps: [
      {
        label: 'Capture',
        title: 'Camera Viewfinder',
        desc: "Point your phone at any page or whiteboard. Capsidian detects borders and aligns text automatically. Select 'OK' to proceed.",
        image: '/material_android/ocr_mutli_cap/orc_multi_cap_1.webp',
        hint: "Select the highlighted 'OK' button on the camera screen",
        hotspots: [
          {
            id: 'ocr-ok',
            tooltip: "OK",
            top: 87.5,
            left: 60.0,
            width: 24.0,
            height: 5.5,
            borderRadius: '8px',
            action: 'next'
          }
        ]
      },
      {
        label: 'Review',
        title: 'Batch Multi-Capture Review',
        desc: "Review thumbnails in the multi-capture drawer. You can add more pages or select 'Save' to process the entire batch into Obsidian.",
        image: '/material_android/ocr_mutli_cap/ocr_multi_cap_2.webp',
        hint: "Select the highlighted 'Save' button to generate note",
        hotspots: [
          {
            id: 'ocr-save',
            tooltip: "Save",
            top: 86.0,
            left: 51.0,
            width: 44.5,
            height: 5.2,
            borderRadius: '999px',
            action: 'next'
          }
        ]
      },
      {
        label: 'Result',
        title: 'Instant Markdown Note in Vault',
        desc: 'Your note is saved in Obsidian containing the embedded source image and pristine, editable Markdown text.',
        image: '/material_android/ocr_mutli_cap/ocr_mutli_cap_result.webp',
        hint: 'Result created! Glowing Home (O) icon returns home',
        isResult: true,
        hotspots: [
          {
            id: 'ocr-result-home',
            label: 'Home Screen',
            tooltip: 'Home (O) to reset',
            top: 94.0,
            left: 42.0,
            width: 16.5,
            height: 5.5,
            borderRadius: '999px',
            isHomeIndicator: true,
            action: 'home'
          }
        ]
      }
    ]
  },
  append: {
    id: 'append',
    title: 'Instant Quick Append',
    badge: 'FEATURE 02: QUICK APPEND',
    tagline: 'Add fleeting thoughts directly to your daily note without launching Obsidian.',
    specs: [
      'Zero vault startup wait time',
      'Append first or last in existing notes',
      'Rich callouts: Plain, Info, Warning, Tip'
    ],
    steps: [
      {
        label: 'Input',
        title: 'Quick Capture Sheet',
        desc: "Paste text or dictate your idea. Select whether to append first or last, choose callout styling, then select 'Append Note'.",
        image: '/material_android/append/append_cap_step_1.webp',
        hint: "Select the highlighted 'Append Note' button",
        hotspots: [
          {
            id: 'append-btn',
            tooltip: "Append Note",
            top: 85.0,
            left: 56.5,
            width: 37.0,
            height: 5.2,
            borderRadius: '999px',
            action: 'next'
          }
        ]
      },
      {
        label: 'Result',
        title: 'Appended Directly into Vault',
        desc: 'The snippet is safely written to your chosen note. No vault load time, no sync conflicts.',
        image: '/material_android/append/append_result.webp',
        hint: 'Note appended in vault! Glowing Home (O) icon returns home',
        isResult: true,
        hotspots: [
          {
            id: 'append-result-home',
            label: 'Home Screen',
            tooltip: 'Home (O) to reset',
            top: 94.0,
            left: 42.0,
            width: 16.5,
            height: 5.5,
            borderRadius: '999px',
            isHomeIndicator: true,
            action: 'home'
          }
        ]
      }
    ]
  },
  calendar: {
    id: 'calendar',
    title: 'Task & Calendar Sync',
    badge: 'FEATURE 03: CALENDAR & TASKS',
    tagline: 'Turn natural language reminders into system calendar events and Obsidian tasks in one step.',
    specs: [
      'Natural language date parsing (e.g. "meeting tmr 2pm")',
      'Creates alarms in Google/Samsung Calendar',
      'Generates interactive - [ ] Markdown task in Today\'s Note'
    ],
    steps: [
      {
        label: 'Schedule',
        title: 'Natural Language Task Input',
        desc: "Type 'meeting with client at tmr 2pm'. Capsidian parses 'Wed, Sept 9, 2026 at 2:00 pm' automatically. Select 'Create Task'.",
        image: '/material_android/calendar/calendar_cap_step_1.webp',
        hint: "Select the highlighted 'Create Task' button",
        hotspots: [
          {
            id: 'calendar-create',
            tooltip: "Create Task",
            top: 56.4,
            left: 51.0,
            width: 34.5,
            height: 5.2,
            borderRadius: '999px',
            action: 'next'
          }
        ]
      },
      {
        label: 'Calendar',
        title: 'System Calendar Event Created',
        desc: 'A real event is created in your Android system calendar (Google Calendar / Samsung Calendar) with reminder alerts.',
        image: '/material_android/calendar/calendar_cap_result.webp',
        hint: 'Select the screen to view the synced task in Obsidian, or Home (O) to reset',
        hotspots: [
          {
            id: 'calendar-to-obs',
            tooltip: 'View Daily Note task',
            top: 15.0,
            left: 5.0,
            width: 90.0,
            height: 70.0,
            action: 'next'
          },
          {
            id: 'calendar-step1-home',
            label: 'Home Screen',
            tooltip: 'Home (O) to reset',
            top: 94.0,
            left: 42.0,
            width: 16.5,
            height: 5.5,
            borderRadius: '999px',
            isHomeIndicator: true,
            action: 'home'
          }
        ]
      },
      {
        label: 'Vault Task',
        title: 'Markdown Task in Daily Note',
        desc: 'Your Daily Note in Obsidian receives an interactive checklist item with standardized ISO datetime tag.',
        image: '/material_android/calendar/calendar_cap_result_2.webp',
        hint: 'Task synced! Glowing Home (O) icon returns home',
        isResult: true,
        hotspots: [
          {
            id: 'calendar-result-home',
            label: 'Home Screen',
            tooltip: 'Home (O) to reset',
            top: 94.0,
            left: 42.0,
            width: 16.5,
            height: 5.5,
            borderRadius: '999px',
            isHomeIndicator: true,
            action: 'home'
          }
        ]
      }
    ]
  },
  share: {
    id: 'share',
    title: 'Universal Share to Vault',
    badge: 'FEATURE 04: UNIVERSAL SHARE',
    tagline: 'Share videos, links, or articles from any app directly into Obsidian with rich metadata.',
    specs: [
      'Auto-fetches YouTube title, thumbnail & metadata',
      'Background processing with status notification',
      'Formatted Markdown note with video preview embed'
    ],
    steps: [
      {
        label: 'Share',
        title: 'Android Share Sheet',
        desc: "In YouTube or any app, share to 'Capsidian' for instant background capture.",
        image: '/material_android/share_feature/share_step_1.webp',
        hint: "Select the highlighted 'Capsidian' icon in the share sheet",
        hotspots: [
          {
            id: 'share-capsidian',
            tooltip: "Capsidian",
            top: 78.0,
            left: 30.0,
            width: 14.0,
            height: 6.5,
            borderRadius: '16px',
            action: 'next'
          }
        ]
      },
      {
        label: 'Notification',
        title: 'Instant Background Capture',
        desc: "Capsidian processes the link silently, downloading metadata and notifying you in the Android notification shade.",
        image: '/material_android/share_feature/share_img_cap_step_2.webp',
        hint: 'Select the Clip Saved notification card',
        hotspots: [
          {
            id: 'share-notif',
            tooltip: 'Notification',
            top: 31.0,
            left: 5.0,
            width: 90.0,
            height: 10.0,
            borderRadius: '20px',
            action: 'next'
          }
        ]
      },
      {
        label: 'Result',
        title: 'Rich Media Note in Vault',
        desc: 'Your note is ready in Obsidian with video title, high-res thumbnail, link, and full video description.',
        image: '/material_android/share_feature/share_img_cap_result.webp',
        hint: 'Rich clip saved! Glowing Home (O) icon returns home',
        isResult: true,
        hotspots: [
          {
            id: 'share-result-home',
            label: 'Home Screen',
            tooltip: 'Home (O) to reset',
            top: 94.0,
            left: 42.0,
            width: 16.5,
            height: 5.5,
            borderRadius: '999px',
            isHomeIndicator: true,
            action: 'home'
          }
        ]
      }
    ]
  }
};

export const SIM_CONFIG_IOS = {
  home: {
    id: 'home',
    title: 'iOS Home Screen',
    badge: 'ENTRY POINT',
    tagline: 'The Capsidian widget lives on your iOS home screen for instant zero-launch capture.',
    specs: [
      'Interactive iOS Home Screen widget',
      'One-tap triggers for OCR, Append, Tasks, and Voice',
      'Instant lock & home screen note capture'
    ],
    stepTitle: 'Interact with the iOS Widget',
    stepDesc: 'Click any pulsing hotspot on the widget header buttons to test drive a live iOS capture flow.',
    image: '/material_ios/entry_point.webp',
    hotspots: [
      {
        id: 'ios-hotspot-voice',
        label: 'Voice Note',
        top: 11.0,
        left: 29.7,
        width: 8.0,
        height: 3.6,
        borderRadius: '999px',
        targetFlow: 'voice',
        targetStep: 0
      },
      {
        id: 'ios-hotspot-ocr-scan',
        label: 'OCR Scan',
        top: 11.0,
        left: 39.0,
        width: 8.0,
        height: 3.6,
        borderRadius: '999px',
        targetFlow: 'ocr',
        targetStep: 0
      },
      {
        id: 'ios-hotspot-ocr-camera',
        label: 'Camera OCR',
        top: 11.0,
        left: 48.3,
        width: 8.0,
        height: 3.6,
        borderRadius: '999px',
        targetFlow: 'ocr',
        targetStep: 0
      },
      {
        id: 'ios-hotspot-task',
        label: 'Calendar & Task',
        top: 11.0,
        left: 57.6,
        width: 8.0,
        height: 3.6,
        borderRadius: '999px',
        targetFlow: 'task',
        targetStep: 0
      },
      {
        id: 'ios-hotspot-append',
        label: 'Quick Append',
        top: 11.0,
        left: 67.0,
        width: 8.0,
        height: 3.6,
        borderRadius: '999px',
        targetFlow: 'append',
        targetStep: 0
      }
    ]
  },
  ocr: {
    id: 'ocr',
    title: 'AI OCR Multi-Capture',
    badge: 'FEATURE 01: OCR MULTI-CAP',
    tagline: 'Snap text from physical books and handwritten notes directly into formatted Markdown.',
    specs: [
      'Multi-page batch capture (up to 10 pages per scan)',
      'High-accuracy on-device Apple Vision OCR',
      'Auto-embeds source photo & formatted Markdown in Obsidian'
    ],
    steps: [
      {
        label: 'Capture',
        title: 'iOS Camera Viewfinder',
        desc: "Point your iPhone at books, whiteboards, or receipts. Tap the shutter to capture text cleanly.",
        image: '/material_ios/ocr/ios-ocr-step-1.webp',
        hint: 'Tap the circular shutter button to capture',
        hotspots: [
          {
            id: 'ios-ocr-shutter',
            tooltip: 'Snap Photo',
            top: 81.5,
            left: 40.5,
            width: 19.0,
            height: 9.0,
            borderRadius: '999px',
            action: 'next'
          }
        ]
      },
      {
        label: 'Extract',
        title: 'Instant Text Extraction',
        desc: "Capsidian runs on-device OCR, extracting text while preserving paragraph breaks. Tap 'Add to batch' to queue.",
        image: '/material_ios/ocr/ios-ocr-step-2.webp',
        hint: "Tap the highlighted 'Add to batch' button",
        hotspots: [
          {
            id: 'ios-ocr-add-batch',
            tooltip: 'Add to batch',
            top: 87.5,
            left: 5.0,
            width: 90.0,
            height: 5.5,
            borderRadius: '999px',
            action: 'next'
          }
        ]
      },
      {
        label: 'Batch',
        title: 'Batch Multi-Capture Drawer',
        desc: "Add multiple pages to your batch or tap 'Save' to compile the complete document into your Obsidian vault.",
        image: '/material_ios/ocr/ocr-step-3.webp',
        hint: "Tap the highlighted 'Save' button to save to vault",
        hotspots: [
          {
            id: 'ios-ocr-save',
            tooltip: 'Save',
            top: 87.5,
            left: 51.0,
            width: 44.0,
            height: 5.5,
            borderRadius: '999px',
            action: 'next'
          }
        ]
      },
      {
        label: 'Result',
        title: 'Formatted Markdown in Vault',
        desc: 'Your note is saved in Obsidian with crisp text and source images. No cloud server involved.',
        image: '/material_ios/ocr/ocr-final.webp',
        hint: 'Saved to vault! Tap bottom Home bar to return home',
        isResult: true,
        hotspots: [
          {
            id: 'ios-ocr-result-home',
            label: 'Home Bar',
            tooltip: 'Tap Home bar to reset',
            top: 96.5,
            left: 28.0,
            width: 44.0,
            height: 3.0,
            borderRadius: '999px',
            isHomeIndicator: true,
            action: 'home'
          }
        ]
      }
    ]
  },
  append: {
    id: 'append',
    title: 'Instant Quick Append',
    badge: 'FEATURE 02: QUICK APPEND',
    tagline: 'Append fleeting thoughts directly to your daily note without launching Obsidian.',
    specs: [
      'Zero vault startup wait time',
      'Append to start or end of note',
      'Local-first background sync'
    ],
    steps: [
      {
        label: 'Input',
        title: 'iOS Quick Capture Sheet',
        desc: "Type or dictate thoughts instantly. Choose 'End of note' or 'Start of note' and tap 'Save'.",
        image: '/material_ios/append/append-step-1.webp',
        hint: "Tap the highlighted 'Save' button",
        hotspots: [
          {
            id: 'ios-append-save',
            tooltip: 'Save',
            top: 47.0,
            left: 5.0,
            width: 90.0,
            height: 5.2,
            borderRadius: '999px',
            action: 'next'
          }
        ]
      },
      {
        label: 'Result',
        title: 'Appended Directly into Vault',
        desc: 'The snippet is safely written to your daily note in Obsidian without sync conflicts.',
        image: '/material_ios/append/append-final.webp',
        hint: 'Note appended in vault! Tap bottom Home bar to reset',
        isResult: true,
        hotspots: [
          {
            id: 'ios-append-result-home',
            label: 'Home Bar',
            tooltip: 'Tap Home bar to reset',
            top: 96.5,
            left: 28.0,
            width: 44.0,
            height: 3.0,
            borderRadius: '999px',
            isHomeIndicator: true,
            action: 'home'
          }
        ]
      }
    ]
  },
  task: {
    id: 'task',
    title: 'Task & iOS Calendar Sync',
    badge: 'FEATURE 03: CALENDAR & TASKS',
    tagline: 'Turn natural language reminders into Apple Calendar events and Obsidian checklist tasks in one step.',
    specs: [
      'Natural language date parsing (e.g. "work tomorrow at 6am")',
      'Creates native Apple Calendar reminders',
      'Appends interactive markdown checkbox to Today\'s Note'
    ],
    steps: [
      {
        label: 'Schedule',
        title: 'Natural Language Task Input',
        desc: "Type 'work tomorrow at 6am'. Capsidian understands date and time automatically. Tap 'Save'.",
        image: '/material_ios/task/task-step-1.webp',
        hint: "Tap the highlighted 'Save' button",
        hotspots: [
          {
            id: 'ios-task-save',
            tooltip: 'Save',
            top: 47.0,
            left: 5.0,
            width: 90.0,
            height: 5.2,
            borderRadius: '999px',
            action: 'next'
          }
        ]
      },
      {
        label: 'Calendar',
        title: 'Apple Calendar Event Created',
        desc: 'A scheduled event is instantly created in iOS Calendar with system alarm notifications.',
        image: '/material_ios/task/task-step-2.webp',
        hint: 'Tap the screen to view the synced task in Obsidian',
        hotspots: [
          {
            id: 'ios-task-to-obs',
            tooltip: 'View Obsidian task',
            top: 15.0,
            left: 5.0,
            width: 90.0,
            height: 70.0,
            action: 'next'
          }
        ]
      },
      {
        label: 'Vault Task',
        title: 'Markdown Task in Daily Note',
        desc: 'Your Daily Note receives a standardized ISO timestamped Markdown checklist item.',
        image: '/material_ios/task/task-final.webp',
        hint: 'Task synced! Tap bottom Home bar to reset',
        isResult: true,
        hotspots: [
          {
            id: 'ios-task-result-home',
            label: 'Home Bar',
            tooltip: 'Tap Home bar to reset',
            top: 96.5,
            left: 28.0,
            width: 44.0,
            height: 3.0,
            borderRadius: '999px',
            isHomeIndicator: true,
            action: 'home'
          }
        ]
      }
    ]
  },
  voice: {
    id: 'voice',
    title: 'Voice Note (Speech-to-Text)',
    badge: 'FEATURE 04: SPEECH-TO-TEXT',
    tagline: 'Record thoughts hands-free with on-device transcription and embedded audio playback.',
    specs: [
      'Instant speech-to-text transcription',
      'Embeds playable audio and formatted transcript',
      'Categorized into styled voice callout blocks'
    ],
    steps: [
      {
        label: 'Record',
        title: 'Speech-to-Text Recording',
        desc: "Speak naturally. Capsidian streams live transcription as you talk. Tap 'Stop' when finished.",
        image: '/material_ios/voice/voice-step-1.webp',
        hint: "Tap the highlighted 'Stop' button",
        hotspots: [
          {
            id: 'ios-voice-stop',
            tooltip: 'Stop Recording',
            top: 19.5,
            left: 5.0,
            width: 90.0,
            height: 5.2,
            borderRadius: '999px',
            action: 'next'
          }
        ]
      },
      {
        label: 'Review',
        title: 'Transcription Review',
        desc: "Review the transcribed text. You can add more speech or tap 'Save' to write directly to your vault.",
        image: '/material_ios/voice/voice-step-2.webp',
        hint: "Tap the highlighted 'Save' button",
        hotspots: [
          {
            id: 'ios-voice-save',
            tooltip: 'Save to Vault',
            top: 87.5,
            left: 5.0,
            width: 90.0,
            height: 5.2,
            borderRadius: '999px',
            action: 'next'
          }
        ]
      },
      {
        label: 'Result',
        title: 'Voice Note with Player in Vault',
        desc: 'Your daily note contains a custom Obsidian callout with audio playback and full transcription.',
        image: '/material_ios/voice/voice-final.webp',
        hint: 'Voice note saved! Tap bottom Home bar to reset',
        isResult: true,
        hotspots: [
          {
            id: 'ios-voice-result-home',
            label: 'Home Bar',
            tooltip: 'Tap Home bar to reset',
            top: 96.5,
            left: 28.0,
            width: 44.0,
            height: 3.0,
            borderRadius: '999px',
            isHomeIndicator: true,
            action: 'home'
          }
        ]
      }
    ]
  }
};

export const SIM_CONFIG = SIM_CONFIG_ANDROID;

const TAB_ICONS = {
  camera: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg>`,
  append: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>`,
  calendar: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/><polyline points="9 16 11 18 15 14"/></svg>`,
  share: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.59" y1="13.51" x2="15.42" y2="17.49"/><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"/></svg>`,
  mic: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" y1="19" x2="12" y2="23"/><line x1="8" y1="23" x2="16" y2="23"/></svg>`
};

export const TABS_CONFIG = {
  android: [
    { flow: 'ocr', label: 'OCR Multi-Cap', icon: 'camera' },
    { flow: 'append', label: 'Quick Append', icon: 'append' },
    { flow: 'calendar', label: 'Calendar Tasks', icon: 'calendar' },
    { flow: 'share', label: 'Universal Share', icon: 'share' }
  ],
  ios: [
    { flow: 'ocr', label: 'OCR Multi-Cap', icon: 'camera' },
    { flow: 'append', label: 'Quick Append', icon: 'append' },
    { flow: 'task', label: 'Calendar Tasks', icon: 'calendar' },
    { flow: 'voice', label: 'Voice Note', icon: 'mic' }
  ]
};

function isViLocale() {
  return typeof document !== 'undefined' && (document.documentElement.lang || '').toLowerCase().startsWith('vi');
}

const VI_TAB_LABELS = {
  ocr: 'Quét OCR',
  append: 'Nối ghi chú',
  calendar: 'Lịch & Task',
  share: 'Chia sẻ nhanh',
  task: 'Lịch & Task',
  voice: 'Ghi âm'
};

const VI_SIM_OVERRIDES = {
  android: {
    home: {
      title: 'Màn hình chính Android',
      badge: 'ĐIỂM BẮT ĐẦU',
      tagline: 'Widget Capsidian nằm ngay trên màn hình chính Android để ghi chú tức thì không cần chờ mở app.',
      specs: [
        'Widget truy cập nhanh ngay ngoài màn hình chính',
        'Chạm 1 lần để quét OCR, Nối ghi chú, Task và Ghi âm',
        'Tích hợp trực tiếp menu Chia sẻ hệ thống'
      ]
    },
    ocr: {
      title: 'Quét OCR Đa Trang',
      badge: 'QUÉT OCR',
      tagline: 'Chụp chữ từ sách giấy và ghi chú viết tay thành Markdown sạch đẹp ngay trong vault.',
      specs: [
        'Nhận diện văn bản tức thì ngay trên thiết bị',
        'Hỗ trợ chụp liên tiếp nhiều trang sách hoặc bảng trắng',
        'Tự động định dạng Markdown & chèn vào ghi chú đích'
      ],
      steps: [
        { label: 'Mở OCR', title: 'Mở nhanh từ Widget', desc: 'Chạm biểu tượng OCR trên widget màn hình chính.' },
        { label: 'Chụp ảnh', title: 'Quét trang sách / tài liệu', desc: 'Chụp một hoặc nhiều trang; OCR xử lý ngay trên máy.' },
        { label: 'Đã lưu', title: 'Lưu thẳng vào Obsidian', desc: 'Văn bản Markdown và ảnh đính kèm đã nằm trong vault.' }
      ]
    },
    append: {
      title: 'Nối Nhanh Vào Ghi Chú',
      badge: 'GHI NHANH',
      tagline: 'Thêm ý tưởng mới vào Daily Note hoặc ghi chú bất kỳ dưới 1 giây.',
      specs: [
        'Mở khung nhập siêu nhẹ, không phải chờ load plugin Obsidian',
        'Tự động gắn timestamp và chèn đúng vị trí',
        'Hỗ trợ định dạng Markdown và danh sách việc cần làm'
      ],
      steps: [
        { label: 'Nhập nhanh', title: 'Gõ hoặc dán nội dung', desc: 'Viết ghi chú mới kèm thẻ hoặc checkbox Markdown.' },
        { label: 'Đã lưu', title: 'Đã nối vào Daily Note', desc: 'Tệp .md cục bộ được cập nhật tức thì không xung đột.' }
      ]
    },
    calendar: {
      title: 'Lịch Trình & Nhiệm Vụ',
      badge: 'LỊCH & TASK',
      tagline: 'Trích xuất sự kiện và quản lý tác vụ - [ ] gắn với ghi chú Obsidian.',
      specs: [
        'Xem và đánh dấu hoàn thành tác vụ ngay ngoài màn hình',
        'Tự động đồng bộ checklist Markdown trong Daily Note',
        'Theo dõi lịch trình 14 ngày liên tục'
      ],
      steps: [
        { label: 'Chọn ngày', title: 'Xem tác vụ & lịch trình', desc: 'Mở danh sách việc cần làm theo ngày từ widget.' },
        { label: 'Xác nhận', title: 'Thêm sự kiện / task mới', desc: 'Cập nhật nhanh thời gian và nội dung công việc.' },
        { label: 'Đã lưu', title: 'Đã ghi vào Vault', desc: 'Thay đổi hiển thị đồng bộ trên cả điện thoại và máy tính.' }
      ]
    },
    share: {
      title: 'Chia Sẻ Đa Nền Tảng',
      badge: 'CHIA SẺ',
      tagline: 'Gửi liên kết bài viết, trích dẫn hoặc hình ảnh từ bất kỳ ứng dụng nào vào Obsidian.',
      specs: [
        'Cắt nội dung web sạch đẹp thành Markdown',
        'Lưu ảnh chụp màn hình kèm chú thích nhanh',
        'Hoạt động ổn định kể cả khi ngoại tuyến (capture outbox)'
      ],
      steps: [
        { label: 'Chia sẻ', title: 'Chọn Capsidian từ Share Sheet', desc: 'Gửi bài viết hoặc ảnh trực tiếp từ trình duyệt/app khác.' },
        { label: 'Xem trước', title: 'Kiểm tra nội dung Markdown', desc: 'Chọn ghi chú đích và thêm ghi chú nhanh nếu cần.' },
        { label: 'Đã lưu', title: 'Đã lưu vào Obsidian', desc: 'Nội dung sạch gọn đã sẵn sàng trong thư mục vault.' }
      ]
    }
  },
  ios: {
    home: {
      title: 'Màn hình chính iOS',
      badge: 'ĐIỂM BẮT ĐẦU',
      tagline: 'Widget Capsidian nằm ngay trên màn hình chính iOS để ghi chú tức thì không cần chờ mở app.',
      specs: [
        'Widget iOS tương tác trực tiếp ngoài màn hình chính',
        'Chạm 1 lần để quét OCR, Nối ghi chú, Task và Ghi âm',
        'Tích hợp mượt mà với Share Sheet của iOS'
      ]
    },
    ocr: {
      title: 'Quét OCR Đa Trang (iOS)',
      badge: 'QUÉT OCR',
      tagline: 'Dùng Apple Vision ngay trên iPhone để trích xuất chữ từ sách giấy thành Markdown.',
      specs: [
        'Xử lý 100% trên thiết bị qua Apple Vision (miễn phí, không giới hạn)',
        'Chụp liên tiếp nhiều trang vào cùng một ghi chú',
        'Hỗ trợ tốt cả tiếng Việt có dấu và tiếng Anh'
      ],
      steps: [
        { label: 'Mở OCR', title: 'Chạm nút OCR trên Widget', desc: 'Mở thẳng camera quét chữ từ màn hình chính iPhone.' },
        { label: 'Quét chữ', title: 'Chụp nhiều trang liên tiếp', desc: 'Apple Vision nhận diện văn bản tức thì không cần mạng.' },
        { label: 'Xem lại', title: 'Chỉnh sửa Markdown nhanh', desc: 'Kiểm tra đoạn trích trước khi ghi vào Daily Note.' },
        { label: 'Đã lưu', title: 'Hoàn tất vào Vault', desc: 'Ghi chú đã được lưu trực tiếp dạng tệp .md.' }
      ]
    },
    append: {
      title: 'Nối Nhanh Vào Ghi Chú (iOS)',
      badge: 'GHI NHANH',
      tagline: 'Lưu suy nghĩ vào Daily Note trên iOS dưới 1 giây.',
      specs: [
        'Khởi chạy tức thì, không chờ tải vault lớn',
        'Thanh công cụ Markdown tối ưu cho thao tác một tay',
        'Lưu an toàn qua hàng đợi cục bộ'
      ],
      steps: [
        { label: 'Nhập nhanh', title: 'Viết ghi chú mới', desc: 'Gõ nhanh ý tưởng hoặc dán liên kết vào khung nhập.' },
        { label: 'Đã lưu', title: 'Cập nhật Daily Note', desc: 'Nội dung được nối thẳng vào tệp Markdown trên iOS.' }
      ]
    },
    task: {
      title: 'Lịch Trình & Nhiệm Vụ (iOS)',
      badge: 'LỊCH & TASK',
      tagline: 'Quản lý checklist Markdown và lịch trình 14 ngày ngay trên iPhone.',
      specs: [
        'Đánh dấu hoàn thành tác vụ - [ ] trực tiếp',
        'Theo dõi tiến độ Daily Note theo ngày',
        'Tương thích 100% với Obsidian Tasks & Calendar'
      ],
      steps: [
        { label: 'Danh sách', title: 'Mở tác vụ trong ngày', desc: 'Xem toàn bộ checklist cần làm hôm nay.' },
        { label: 'Thêm mới', title: 'Tạo task kèm ngày hạn', desc: 'Gắn thời gian và mức ưu tiên theo chuẩn Markdown.' },
        { label: 'Đã lưu', title: 'Đồng bộ tức thì', desc: 'Tác vụ mới xuất hiện ngay trên Widget và Vault.' }
      ]
    },
    voice: {
      title: 'Ghi Âm Nền & Chép Lời',
      badge: 'GHI ÂM',
      tagline: 'Ghi âm ý tưởng ngay cả khi khóa màn hình và tự động lưu vào Obsidian.',
      specs: [
        'Ghi âm nền bền bỉ khi tắt màn hình hoặc chuyển app',
        'Phát lại âm thanh trực tiếp trong Obsidian Reading View',
        'Hỗ trợ chép lời (transcription) đính kèm tệp âm thanh'
      ],
      steps: [
        { label: 'Ghi âm', title: 'Bắt đầu ghi âm nhanh', desc: 'Chạm biểu tượng Micro trên Widget để thu tiếng ngay.' },
        { label: 'Xử lý', title: 'Chép lời & đóng gói Markdown', desc: 'Chuyển giọng nói thành văn bản kèm liên kết file audio.' },
        { label: 'Đã lưu', title: 'Lưu vào Obsidian Vault', desc: 'Cả bản ghi âm và văn bản đã nằm gọn trong ghi chú.' }
      ]
    }
  }
};

function getLocalizedFlow(flowId, rawFlow) {
  if (!isViLocale() || !rawFlow) return rawFlow;
  const platformOverrides = VI_SIM_OVERRIDES[currentPlatform] || VI_SIM_OVERRIDES.android;
  const override = platformOverrides[flowId];
  if (!override) return rawFlow;
  return {
    ...rawFlow,
    ...override,
    steps: rawFlow.steps
      ? rawFlow.steps.map((st, idx) => ({
          ...st,
          ...(override.steps && override.steps[idx] ? override.steps[idx] : {})
        }))
      : rawFlow.steps
  };
}

// Simulator State
let currentPlatform = detectPlatform();
let currentFlowId = 'home';
let currentStepIndex = 0;

// Preload simulator images on idle for zero-lag interaction
const allSimulatorImages = [
  // Android
  '/material_android/entry_point.webp',
  '/material_android/ocr_mutli_cap/orc_multi_cap_1.webp',
  '/material_android/ocr_mutli_cap/ocr_multi_cap_2.webp',
  '/material_android/ocr_mutli_cap/ocr_mutli_cap_result.webp',
  '/material_android/append/append_cap_step_1.webp',
  '/material_android/append/append_result.webp',
  '/material_android/calendar/calendar_cap_step_1.webp',
  '/material_android/calendar/calendar_cap_result.webp',
  '/material_android/calendar/calendar_cap_result_2.webp',
  '/material_android/share_feature/share_step_1.webp',
  '/material_android/share_feature/share_img_cap_step_2.webp',
  '/material_android/share_feature/share_img_cap_result.webp',
  // iOS
  '/material_ios/entry_point.webp',
  '/material_ios/ocr/ios-ocr-step-1.webp',
  '/material_ios/ocr/ios-ocr-step-2.webp',
  '/material_ios/ocr/ocr-step-3.webp',
  '/material_ios/ocr/ocr-final.webp',
  '/material_ios/append/append-step-1.webp',
  '/material_ios/append/append-final.webp',
  '/material_ios/task/task-step-1.webp',
  '/material_ios/task/task-step-2.webp',
  '/material_ios/task/task-final.webp',
  '/material_ios/voice/voice-step-1.webp',
  '/material_ios/voice/voice-step-2.webp',
  '/material_ios/voice/voice-final.webp'
];

let preloadedSimImages = false;
function preloadSimulatorImages() {
  if (preloadedSimImages || typeof window === 'undefined') return;
  preloadedSimImages = true;
  allSimulatorImages.forEach(src => {
    const img = new Image();
    img.src = src;
  });
}

if (typeof window !== 'undefined') {
  const triggerPreload = () => {
    if ('requestIdleCallback' in window) {
      window.requestIdleCallback(() => preloadSimulatorImages(), { timeout: 2500 });
    } else {
      setTimeout(preloadSimulatorImages, 500);
    }
  };

  const simSection = document.getElementById('simulator') || document.getElementById('interactive-demo') || document.getElementById('how-it-works');
  if (simSection && 'IntersectionObserver' in window) {
    const observer = new IntersectionObserver((entries) => {
      if (entries.some(e => e.isIntersecting)) {
        triggerPreload();
        observer.disconnect();
      }
    }, { rootMargin: '600px' });
    observer.observe(simSection);
  } else {
    window.addEventListener('load', () => {
      setTimeout(triggerPreload, 3000);
    });
  }
}

// Simulator Elements
const phoneScreenImg = document.getElementById('phone-screen-img');
const phoneHotspotLayer = document.getElementById('phone-hotspot-layer');
const phoneHintText = document.getElementById('phone-hint-text');
const flowBadge = document.getElementById('flow-badge');
const flowStatus = document.getElementById('flow-status');
const flowTitle = document.getElementById('flow-title');
const flowTagline = document.getElementById('flow-tagline');
const stepTracker = document.getElementById('step-tracker');
const stepNumPill = document.getElementById('step-num-pill');
const stepTitleText = document.getElementById('step-title-text');
const stepBodyText = document.getElementById('step-body-text');
const btnNextStep = document.getElementById('btn-next-step');
const btnResetSim = document.getElementById('btn-reset-sim');
const flowSpecs = document.getElementById('flow-specs');
const phoneBtnHome = document.getElementById('phone-btn-home');
const phoneBtnBack = document.getElementById('phone-btn-back');
const phoneBtnRecents = document.getElementById('phone-btn-recents');
const phoneIosHomeBar = document.getElementById('phone-ios-home-bar');

function getActiveSimConfig() {
  return currentPlatform === 'ios' ? SIM_CONFIG_IOS : SIM_CONFIG_ANDROID;
}

function renderSimulatorTabs() {
  const tabsContainer = document.getElementById('simulator-tabs');
  if (!tabsContainer) return;
  tabsContainer.innerHTML = '';
  
  const tabsList = TABS_CONFIG[currentPlatform] || TABS_CONFIG.android;
  const useVi = isViLocale();
  tabsList.forEach(tabItem => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `sim-tab ${currentFlowId === tabItem.flow ? 'active' : ''}`;
    btn.dataset.flow = tabItem.flow;
    btn.setAttribute('role', 'tab');
    btn.setAttribute('aria-selected', currentFlowId === tabItem.flow ? 'true' : 'false');
    btn.setAttribute('aria-controls', 'sim-panel');
    const tabLabel = (useVi && VI_TAB_LABELS[tabItem.flow]) || tabItem.label;
    btn.innerHTML = `${TAB_ICONS[tabItem.icon] || ''}<span>${tabLabel}</span>`;
    
    btn.addEventListener('click', () => {
      trackSimulatorFeature(tabItem.flow);
      setFlow(tabItem.flow, 0);
    });
    tabsContainer.appendChild(btn);
  });
}

export function setPlatform(platform) {
  if (platform !== 'android' && platform !== 'ios') return;
  const prevPlatform = currentPlatform;
  currentPlatform = platform;
  if (prevPlatform !== platform) {
    trackSimulatorPlatform(platform);
  }

  // Update switcher toggle buttons
  const toggleButtons = document.querySelectorAll('[data-platform-btn]');
  toggleButtons.forEach(btn => {
    const isActive = btn.dataset.platformBtn === platform;
    btn.classList.toggle('active', isActive);
    btn.setAttribute('aria-checked', isActive ? 'true' : 'false');
  });

  // Update phone chassis class
  const phoneChassis = document.getElementById('phone-chassis');
  if (phoneChassis) {
    phoneChassis.classList.remove('platform-android', 'platform-ios');
    phoneChassis.classList.add(`platform-${platform}`);
  }

  // Update tabs
  renderSimulatorTabs();

  // Reset to home view of the chosen platform
  setFlow('home', 0);
}

function updateSimulator(transitionImage = true) {
  const isHome = currentFlowId === 'home';
  const useVi = isViLocale();
  const config = getActiveSimConfig();
  const flow = getLocalizedFlow(currentFlowId, config[currentFlowId]);
  if (!flow) return;

  const step = isHome ? null : flow.steps[currentStepIndex];
  const imgSrc = isHome ? flow.image : step.image;
  const hotspots = isHome ? flow.hotspots : step.hotspots;

  // 1. Update tabs active state
  const tabs = document.querySelectorAll('.sim-tab');
  tabs.forEach(tab => {
    const tabFlow = tab.dataset.flow;
    const isActive = !isHome && tabFlow === currentFlowId;
    tab.classList.toggle('active', isActive);
    tab.setAttribute('aria-selected', isActive ? 'true' : 'false');
  });

  // 2. Update Image with subtle crossfade
  if (phoneScreenImg) {
    if (transitionImage) {
      phoneScreenImg.classList.add('fade-out');
      setTimeout(() => {
        phoneScreenImg.src = imgSrc;
        phoneScreenImg.classList.remove('fade-out');
      }, 100);
    } else {
      phoneScreenImg.src = imgSrc;
    }
  }

  // 3. Render Hotspots
  if (phoneHotspotLayer) {
    phoneHotspotLayer.innerHTML = '';
    hotspots.forEach(hs => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `phone-hotspot ${hs.isHomeIndicator ? 'hotspot-home' : ''}`;
      btn.style.top = `${hs.top}%`;
      btn.style.left = `${hs.left}%`;
      btn.style.width = `${hs.width}%`;
      btn.style.height = `${hs.height}%`;
      if (hs.borderRadius) {
        btn.style.borderRadius = hs.borderRadius;
      }
      btn.setAttribute('aria-label', hs.label || hs.tooltip || 'Interactive area');

      if (hs.tooltip) {
        const tip = document.createElement('span');
        tip.className = `hotspot-tooltip ${hs.tooltipPosition ? `tooltip-${hs.tooltipPosition}` : ''}`.trim();
        tip.textContent = hs.tooltip;
        btn.appendChild(tip);
      }

      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (hs.action === 'home') {
          setFlow('home', 0);
        } else if (hs.targetFlow) {
          trackSimulatorFeature(hs.targetFlow);
          setFlow(hs.targetFlow, hs.targetStep || 0);
        } else if (hs.action === 'next') {
          nextStep();
        }
      });

      phoneHotspotLayer.appendChild(btn);
    });
  }

  // 4. Update Narrator Panel Info
  if (flowBadge) {
    flowBadge.textContent = isHome ? (useVi ? 'ĐIỂM BẮT ĐẦU' : 'ENTRY POINT') : flow.badge;
  }
  if (flowStatus) {
    if (isHome) {
      flowStatus.textContent = useVi
        ? (currentPlatform === 'ios' ? 'WIDGET TƯƠNG TÁC (iOS)' : 'WIDGET TƯƠNG TÁC')
        : (currentPlatform === 'ios' ? 'INTERACTIVE WIDGET (iOS)' : 'INTERACTIVE WIDGET');
    } else if (step.isResult) {
      flowStatus.textContent = useVi ? 'ĐÃ LƯU VÀO OBSIDIAN' : 'SAVED TO OBSIDIAN';
    } else {
      flowStatus.textContent = useVi
        ? `BƯỚC ${currentStepIndex + 1} / ${flow.steps.length}`
        : `STEP ${currentStepIndex + 1} OF ${flow.steps.length}`;
    }
  }
  if (step && step.isResult) {
    trackSimulatorFlowComplete(currentFlowId, currentPlatform);
  }
  if (flowTitle) {
    flowTitle.textContent = flow.title;
  }
  if (flowTagline) {
    flowTagline.textContent = flow.tagline;
  }

  // 5. Update Stepper Progress Tracker
  if (stepTracker) {
    stepTracker.innerHTML = '';
    if (isHome) {
      const homeStep = document.createElement('div');
      homeStep.className = 'step-item active';
      homeStep.innerHTML = `
        <div class="step-bar"></div>
        <span class="step-label">${useVi ? (currentPlatform === 'ios' ? 'Màn hình iOS' : 'Màn hình chính') : (currentPlatform === 'ios' ? 'iOS Home' : 'Home Screen')}</span>
      `;
      stepTracker.appendChild(homeStep);
    } else {
      flow.steps.forEach((st, idx) => {
        const item = document.createElement('div');
        const isActive = idx === currentStepIndex;
        const isCompleted = idx < currentStepIndex;
        item.className = `step-item ${isActive ? 'active' : ''} ${isCompleted ? 'completed' : ''}`;
        item.innerHTML = `
          <div class="step-bar"></div>
          <span class="step-label">${st.label}</span>
        `;
        item.addEventListener('click', () => {
          setFlow(currentFlowId, idx);
          trackSimulatorStep(currentFlowId, idx);
        });
        stepTracker.appendChild(item);
      });
    }
  }

  // 6. Update Step Description Card
  if (stepNumPill) {
    if (isHome) {
      stepNumPill.textContent = useVi ? 'BẮT ĐẦU' : 'START';
    } else if (step.isResult) {
      stepNumPill.textContent = useVi ? 'KẾT QUẢ' : 'RESULT';
    } else {
      stepNumPill.textContent = useVi ? `BƯỚC ${currentStepIndex + 1}` : `STEP ${currentStepIndex + 1}`;
    }
  }
  if (stepTitleText) {
    stepTitleText.textContent = isHome ? flow.stepTitle : step.title;
  }
  if (stepBodyText) {
    stepBodyText.textContent = isHome ? flow.stepDesc : step.desc;
  }

  // 7. Update Phone Hint
  if (phoneHintText) {
    if (isHome) {
      phoneHintText.textContent = useVi
        ? (currentPlatform === 'ios'
            ? 'Chạm vào biểu tượng phát sáng trên widget iOS hoặc chọn tab bên dưới'
            : 'Chạm vào biểu tượng phát sáng trên màn hình hoặc chọn tab bên dưới')
        : (currentPlatform === 'ios'
            ? 'Select glowing icons on the iOS widget or choose a flow tab below'
            : 'Select any glowing icon on screen or choose a flow tab below');
    } else if (step.hint) {
      phoneHintText.textContent = step.hint;
    } else if (step.isResult) {
      phoneHintText.textContent = useVi
        ? (currentPlatform === 'ios'
            ? 'Đã lưu xong! Chạm thanh Home bên dưới hoặc chuyển tab khác'
            : 'Đã lưu xong! Chạm nút Home (O) hoặc thử tab khác bên dưới')
        : (currentPlatform === 'ios'
            ? 'Capture complete! Tap bottom Home bar or switch tabs below'
            : 'Capture complete! Select Home (O) on phone or try another tab below');
    } else {
      phoneHintText.textContent = useVi
        ? 'Chạm vào vùng nổi bật trên màn hình hoặc bấm Bước tiếp'
        : 'Select highlighted action on screen or click Next Step';
    }
  }

  // 8. Update Controls
  if (btnNextStep) {
    if (isHome) {
      btnNextStep.innerHTML = `<span>${useVi ? 'Thử luồng OCR' : 'Try OCR Flow'}</span><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="9 18 15 12 9 6"/></svg>`;
    } else if (step.isResult) {
      btnNextStep.innerHTML = `<span>${useVi ? 'Chạy lại' : 'Restart Flow'}</span><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><polyline points="3 3 3 8 8 8"/></svg>`;
    } else {
      btnNextStep.innerHTML = `<span>${useVi ? 'Bước tiếp' : 'Next Step'}</span><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="9 18 15 12 9 6"/></svg>`;
    }
  }

  // 9. Update Workflow Specs
  if (flowSpecs) {
    flowSpecs.innerHTML = '';
    flow.specs.forEach(spec => {
      const li = document.createElement('li');
      li.textContent = spec;
      flowSpecs.appendChild(li);
    });
  }
}

function setFlow(flowId, stepIndex = 0) {
  const config = getActiveSimConfig();
  if (!config[flowId]) return;
  currentFlowId = flowId;
  currentStepIndex = stepIndex;
  updateSimulator(true);
}

function nextStep() {
  const config = getActiveSimConfig();
  if (currentFlowId === 'home') {
    trackSimulatorFeature('ocr');
    setFlow('ocr', 0);
    return;
  }

  const flow = config[currentFlowId];
  if (currentStepIndex < flow.steps.length - 1) {
    currentStepIndex++;
    updateSimulator(true);
    trackSimulatorStep(currentFlowId, currentStepIndex);
  } else {
    // Restart current flow
    currentStepIndex = 0;
    updateSimulator(true);
    trackSimulatorStep(currentFlowId, currentStepIndex);
  }
}

function prevStep() {
  if (currentFlowId === 'home') return;

  if (currentStepIndex > 0) {
    currentStepIndex--;
    updateSimulator(true);
    trackSimulatorStep(currentFlowId, currentStepIndex);
  } else {
    setFlow('home', 0);
  }
}

// Wire up Platform Toggle Switcher Buttons
const platformButtons = document.querySelectorAll('[data-platform-btn]');
platformButtons.forEach(btn => {
  btn.addEventListener('click', () => {
    const platform = btn.dataset.platformBtn;
    setPlatform(platform);
  });
});

// Wire up Controls
if (btnNextStep) {
  btnNextStep.addEventListener('click', nextStep);
}
if (btnResetSim) {
  btnResetSim.addEventListener('click', () => setFlow('home', 0));
}

// Wire up Android Hardware Navigation Buttons
if (phoneBtnHome) {
  phoneBtnHome.addEventListener('click', (e) => {
    e.stopPropagation();
    setFlow('home', 0);
  });
}

if (phoneBtnBack) {
  phoneBtnBack.addEventListener('click', (e) => {
    e.stopPropagation();
    prevStep();
  });
}

if (phoneBtnRecents) {
  phoneBtnRecents.addEventListener('click', (e) => {
    e.stopPropagation();
    if (phoneHintText) {
      phoneHintText.textContent = 'Recent apps overview: Capsidian companion active in background';
    }
  });
}

// Wire up iOS Home Bar
if (phoneIosHomeBar) {
  phoneIosHomeBar.addEventListener('click', (e) => {
    e.stopPropagation();
    setFlow('home', 0);
  });
  phoneIosHomeBar.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      setFlow('home', 0);
    }
  });
}

// Initialize simulator if element is present
if (phoneScreenImg) {
  setPlatform(currentPlatform);
}

// --- Legal Page Scrollspy & Back to Top ---
const legalSections = document.querySelectorAll('.legal-article-section');
const desktopNavLinks = document.querySelectorAll('.legal-nav-link');
const mobileChips = document.querySelectorAll('.legal-mobile-chip');
const backToTopBtn = document.getElementById('back-to-top');

if (legalSections.length > 0) {
  const sidebarNav = document.querySelector('.legal-sidebar-nav');

  const setActiveLink = (id) => {
    desktopNavLinks.forEach(link => {
      const isMatch = link.getAttribute('href') === `#${id}`;
      if (isMatch) {
        link.classList.add('active');
        // Safely adjust sidebar scroll position ONLY if the active link is partially out of view
        if (sidebarNav && sidebarNav.scrollHeight > sidebarNav.clientHeight) {
          const navRect = sidebarNav.getBoundingClientRect();
          const linkRect = link.getBoundingClientRect();
          if (linkRect.top < navRect.top + 8) {
            sidebarNav.scrollTop -= (navRect.top + 8 - linkRect.top);
          } else if (linkRect.bottom > navRect.bottom - 8) {
            sidebarNav.scrollTop += (linkRect.bottom - (navRect.bottom - 8));
          }
        }
      } else {
        link.classList.remove('active');
      }
    });

    mobileChips.forEach(chip => {
      if (chip.getAttribute('href') === `#${id}`) {
        chip.classList.add('active');
        chip.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
      } else {
        chip.classList.remove('active');
      }
    });
  };

  const intersectingMap = new Map();

  const sectionObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      intersectingMap.set(entry.target.getAttribute('id'), entry.isIntersecting);
    });

    // Pick first intersecting section in DOM order (top of viewport)
    for (const section of legalSections) {
      const id = section.getAttribute('id');
      if (intersectingMap.get(id)) {
        setActiveLink(id);
        break;
      }
    }
  }, {
    rootMargin: '-10% 0px -60% 0px',
    threshold: 0
  });

  legalSections.forEach(section => sectionObserver.observe(section));

  // Reset to first item when scrolled back to hero/top, or select last item at bottom of page
  window.addEventListener('scroll', () => {
    const scrollBottom = window.innerHeight + window.scrollY;
    const docHeight = document.documentElement.scrollHeight;

    if (window.scrollY < 260 && legalSections[0]) {
      const firstId = legalSections[0].getAttribute('id');
      if (firstId) setActiveLink(firstId);
    } else if (docHeight - scrollBottom < 60 && legalSections.length > 0) {
      const lastId = legalSections[legalSections.length - 1].getAttribute('id');
      if (lastId) setActiveLink(lastId);
    }
  }, { passive: true });
}

if (backToTopBtn) {
  window.addEventListener('scroll', () => {
    if (window.scrollY > 400) {
      backToTopBtn.classList.add('visible');
    } else {
      backToTopBtn.classList.remove('visible');
    }
  }, { passive: true });

  backToTopBtn.addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });
}

// Sync Automation Frequency Switcher Interactivity
const syncFreqBtns = document.querySelectorAll('.sync-freq-btn');
const syncFeedStatus = document.getElementById('sync-feed-status');

if (syncFreqBtns.length > 0) {
  const syncStatusMessages = isViLocale()
    ? {
        instant: 'Đồng bộ tức thì · Đẩy ngay sau mỗi lần ghi chú',
        '15m': 'Lịch hoạt động · Đồng bộ kế tiếp sau ~12 phút',
        hourly: 'Chế độ tiết kiệm · Đồng bộ vào đầu mỗi giờ',
        daily: 'Chế độ gom lô · Đồng bộ định kỳ vào buổi tối'
      }
    : {
        instant: 'Instant sync · Push directly on every capture',
        '15m': 'Active schedule · Next background sync in ~12 min',
        hourly: 'Low-impact mode · Next sync at the top of the hour',
        daily: 'Batch mode · Next sync scheduled for evening window'
      };

  syncFreqBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      syncFreqBtns.forEach(b => {
        b.classList.remove('active');
        b.setAttribute('aria-checked', 'false');
      });
      btn.classList.add('active');
      btn.setAttribute('aria-checked', 'true');

      const freqKey = btn.getAttribute('data-freq');
      if (syncFeedStatus && syncStatusMessages[freqKey]) {
        syncFeedStatus.textContent = syncStatusMessages[freqKey];
      }
    });
  });
}

console.log('✨ Capsidian landing page initialized');
