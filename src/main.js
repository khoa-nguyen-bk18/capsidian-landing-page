// ═══════════════════════════════════════════
// Capsidian Landing Page - Main JS
// ═══════════════════════════════════════════

// Import CSS for Vite pipeline
import './style.css';
import {
  initAnalytics,
  enrichPlayStoreLinks,
  trackPageView,
  trackClickInstall,
  trackScrollMilestone,
  trackSimulatorFeature,
  trackSimulatorStep,
  trackFaqToggle,
  trackOutboundClick
} from './analytics.js';

// --- Analytics Initialization & Attribution ---
initAnalytics().then(() => {
  trackPageView();
});
enrichPlayStoreLinks();

// --- CTA Click Tracking ---
document.querySelectorAll('[data-track-cta]').forEach(el => {
  el.addEventListener('click', () => {
    const ctaLocation = el.getAttribute('data-track-cta') || 'unknown';
    const destUrl = el.href || el.getAttribute('href') || '';
    trackClickInstall(ctaLocation, destUrl);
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

if (prefersReducedMotion) {
  revealElements.forEach(el => el.classList.add('visible'));
} else {
  const revealObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('visible');
        revealObserver.unobserve(entry.target);
      }
    });
  }, {
    threshold: 0.1,
    rootMargin: '0px 0px -40px 0px'
  });

  revealElements.forEach(el => revealObserver.observe(el));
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
// Interactive Android Phone Simulator Engine
// ═══════════════════════════════════════════

const SIM_CONFIG = {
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
    image: '/material_android/entry_point.jpg',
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
        image: '/material_android/ocr_mutli_cap/orc_multi_cap_1.jpg',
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
        image: '/material_android/ocr_mutli_cap/ocr_multi_cap_2.jpg',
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
        image: '/material_android/ocr_mutli_cap/ocr_mutli_cap_result.jpg',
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
        image: '/material_android/append/append_cap_step_1.jpg',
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
        image: '/material_android/append/append_result.jpg',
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
        image: '/material_android/calendar/calendar_cap_step_1.jpg',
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
        image: '/material_android/calendar/calendar_cap_result.jpg',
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
        image: '/material_android/calendar/calendar_cap_result_2.jpg',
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
        image: '/material_android/share_feature/share_step_1.jpg',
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
        image: '/material_android/share_feature/share_img_cap_step_2.jpg',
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
        image: '/material_android/share_feature/share_img_cap_result.jpg',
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

// Simulator State
let currentFlowId = 'home';
let currentStepIndex = 0;

// Preload simulator images for zero-lag interaction
const allSimulatorImages = [
  '/material_android/entry_point.jpg',
  '/material_android/ocr_mutli_cap/orc_multi_cap_1.jpg',
  '/material_android/ocr_mutli_cap/ocr_multi_cap_2.jpg',
  '/material_android/ocr_mutli_cap/ocr_mutli_cap_result.jpg',
  '/material_android/append/append_cap_step_1.jpg',
  '/material_android/append/append_result.jpg',
  '/material_android/calendar/calendar_cap_step_1.jpg',
  '/material_android/calendar/calendar_cap_result.jpg',
  '/material_android/calendar/calendar_cap_result_2.jpg',
  '/material_android/share_feature/share_step_1.jpg',
  '/material_android/share_feature/share_img_cap_step_2.jpg',
  '/material_android/share_feature/share_img_cap_result.jpg'
];

allSimulatorImages.forEach(src => {
  const img = new Image();
  img.src = src;
});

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
const simTabs = document.querySelectorAll('.sim-tab');
const phoneBtnHome = document.getElementById('phone-btn-home');
const phoneBtnBack = document.getElementById('phone-btn-back');
const phoneBtnRecents = document.getElementById('phone-btn-recents');

function updateSimulator(transitionImage = true) {
  const isHome = currentFlowId === 'home';
  const flow = SIM_CONFIG[currentFlowId];
  const step = isHome ? null : flow.steps[currentStepIndex];
  const imgSrc = isHome ? flow.image : step.image;
  const hotspots = isHome ? flow.hotspots : step.hotspots;

  // 1. Update tabs active state
  simTabs.forEach(tab => {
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
      btn.setAttribute('aria-label', hs.tooltip || hs.label);

      const tip = document.createElement('span');
      tip.className = `hotspot-tooltip ${hs.tooltipPosition ? `tooltip-${hs.tooltipPosition}` : ''}`.trim();
      tip.textContent = hs.tooltip || hs.label;
      btn.appendChild(tip);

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
    flowBadge.textContent = isHome ? 'ENTRY POINT' : flow.badge;
  }
  if (flowStatus) {
    if (isHome) {
      flowStatus.textContent = 'INTERACTIVE WIDGET';
    } else if (step.isResult) {
      flowStatus.textContent = 'SAVED TO OBSIDIAN';
    } else {
      flowStatus.textContent = `STEP ${currentStepIndex + 1} OF ${flow.steps.length}`;
    }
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
        <span class="step-label">Home Screen</span>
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
      stepNumPill.textContent = 'START';
    } else if (step.isResult) {
      stepNumPill.textContent = 'RESULT';
    } else {
      stepNumPill.textContent = `STEP ${currentStepIndex + 1}`;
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
      phoneHintText.textContent = 'Select any glowing icon on screen or choose a flow tab above';
    } else if (step.hint) {
      phoneHintText.textContent = step.hint;
    } else if (step.isResult) {
      phoneHintText.textContent = 'Capture complete! Select Home (O) on phone or try another tab';
    } else {
      phoneHintText.textContent = 'Select highlighted action on screen or click Next Step';
    }
  }

  // 8. Update Controls
  if (btnNextStep) {
    if (isHome) {
      btnNextStep.innerHTML = `<span>Try OCR Flow</span><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="9 18 15 12 9 6"/></svg>`;
    } else if (step.isResult) {
      btnNextStep.innerHTML = `<span>Restart Flow</span><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><polyline points="3 3 3 8 8 8"/></svg>`;
    } else {
      btnNextStep.innerHTML = `<span>Next Step</span><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="9 18 15 12 9 6"/></svg>`;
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
  if (!SIM_CONFIG[flowId]) return;
  currentFlowId = flowId;
  currentStepIndex = stepIndex;
  updateSimulator(true);
}

function nextStep() {
  if (currentFlowId === 'home') {
    trackSimulatorFeature('ocr');
    setFlow('ocr', 0);
    return;
  }

  const flow = SIM_CONFIG[currentFlowId];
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

// Wire up Tab clicks
simTabs.forEach(tab => {
  tab.addEventListener('click', () => {
    const flowId = tab.dataset.flow;
    trackSimulatorFeature(flowId);
    setFlow(flowId, 0);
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

// Initialize simulator if element is present
if (phoneScreenImg) {
  updateSimulator(false);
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

console.log('✨ Capsidian landing page initialized');
