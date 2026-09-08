// ═══════════════════════════════════════════
// Capsidian Landing Page - Main JS
// ═══════════════════════════════════════════

// Import CSS for Vite pipeline
import './style.css';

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
    } else {
      item.classList.add('active');
      questionBtn.setAttribute('aria-expanded', 'true');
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
    if (targetId === '#' || !targetId) {
      e.preventDefault();
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    const targetEl = document.querySelector(targetId);
    if (targetEl) {
      e.preventDefault();
      const navHeight = navbar ? navbar.offsetHeight : 64;
      const top = targetEl.getBoundingClientRect().top + window.scrollY - navHeight - 16;
      window.scrollTo({ top, behavior: 'smooth' });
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
    stepDesc: 'Click any pulsing hotspot on the widget pill or tap the YouTube app to test drive a live capture flow.',
    image: '/material_android/entry_point.jpg',
    hotspots: [
      {
        id: 'hotspot-ocr',
        label: 'OCR Multi-Cap',
        tooltip: 'Tap to Scan Book (OCR)',
        top: 42.8,
        left: 42.0,
        width: 16.0,
        height: 9.3,
        targetFlow: 'ocr',
        targetStep: 0
      },
      {
        id: 'hotspot-calendar',
        label: 'Calendar & Task',
        tooltip: 'Tap to Schedule Task',
        top: 42.8,
        left: 59.3,
        width: 16.0,
        height: 9.3,
        targetFlow: 'calendar',
        targetStep: 0
      },
      {
        id: 'hotspot-append',
        label: 'Quick Append',
        tooltip: 'Tap to Quick Append',
        top: 42.8,
        left: 76.5,
        width: 16.0,
        height: 9.3,
        targetFlow: 'append',
        targetStep: 0
      },
      {
        id: 'hotspot-youtube',
        label: 'YouTube Clip',
        tooltip: 'Tap to Test Video Clip',
        top: 67.0,
        left: 31.5,
        width: 16.5,
        height: 8.5,
        targetFlow: 'share',
        targetStep: 0
      },
      {
        id: 'hotspot-calendar-app',
        label: 'Calendar App',
        tooltip: 'Tap to Schedule Task',
        top: 67.0,
        left: 7.5,
        width: 16.5,
        height: 8.5,
        targetFlow: 'calendar',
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
        desc: "Point your phone at any page or whiteboard. Capsidian detects borders and aligns text automatically. Tap 'OK' to proceed.",
        image: '/material_android/ocr_mutli_cap/orc_multi_cap_1.jpg',
        hint: "Tap the highlighted 'OK' button on the camera screen",
        hotspots: [
          {
            id: 'ocr-ok',
            tooltip: "Tap 'OK'",
            top: 86.5,
            left: 58.0,
            width: 36.0,
            height: 7.0,
            action: 'next'
          }
        ]
      },
      {
        label: 'Review',
        title: 'Batch Multi-Capture Review',
        desc: "Review thumbnails in the multi-capture drawer. You can add more pages or tap 'Save' to process the entire batch into Obsidian.",
        image: '/material_android/ocr_mutli_cap/ocr_multi_cap_2.jpg',
        hint: "Tap the highlighted 'Save' button to generate note",
        hotspots: [
          {
            id: 'ocr-save',
            tooltip: "Tap 'Save'",
            top: 85.5,
            left: 50.5,
            width: 44.0,
            height: 7.0,
            action: 'next'
          }
        ]
      },
      {
        label: 'Result',
        title: 'Instant Markdown Note in Vault',
        desc: 'Your note is saved in Obsidian containing the embedded source image and pristine, editable Markdown text.',
        image: '/material_android/ocr_mutli_cap/ocr_mutli_cap_result.jpg',
        hint: 'Result created! Tap Home (O) on the phone or try another tab',
        isResult: true,
        hotspots: []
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
        desc: "Paste text or dictate your idea. Select whether to append first or last, choose callout styling, then tap 'Append Note'.",
        image: '/material_android/append/append_cap_step_1.jpg',
        hint: "Tap the highlighted 'Append Note' button",
        hotspots: [
          {
            id: 'append-btn',
            tooltip: "Tap 'Append Note'",
            top: 84.5,
            left: 56.0,
            width: 39.0,
            height: 7.0,
            action: 'next'
          }
        ]
      },
      {
        label: 'Result',
        title: 'Appended Directly into Vault',
        desc: 'The snippet is safely written to your chosen note. No vault load time, no sync conflicts.',
        image: '/material_android/append/append_result.jpg',
        hint: 'Note appended in vault! Tap Home (O) on phone or try another tab',
        isResult: true,
        hotspots: []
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
        desc: "Type 'meeting with client at tmr 2pm'. Capsidian parses 'Wed, Sept 9, 2026 at 2:00 pm' automatically. Tap 'Create Task'.",
        image: '/material_android/calendar/calendar_cap_step_1.jpg',
        hint: "Tap the highlighted 'Create Task' button",
        hotspots: [
          {
            id: 'calendar-create',
            tooltip: "Tap 'Create Task'",
            top: 56.5,
            left: 50.5,
            width: 36.0,
            height: 6.5,
            action: 'next'
          }
        ]
      },
      {
        label: 'Calendar',
        title: 'System Calendar Event Created',
        desc: 'A real event is created in your Android system calendar (Google Calendar / Samsung Calendar) with reminder alerts.',
        image: '/material_android/calendar/calendar_cap_result.jpg',
        hint: 'Tap the screen to view the synced task in Obsidian',
        hotspots: [
          {
            id: 'calendar-to-obs',
            tooltip: 'Tap to see Daily Note task',
            top: 20.0,
            left: 5.0,
            width: 90.0,
            height: 65.0,
            action: 'next'
          }
        ]
      },
      {
        label: 'Vault Task',
        title: 'Markdown Task in Daily Note',
        desc: 'Your Daily Note in Obsidian receives an interactive checklist item with standardized ISO datetime tag.',
        image: '/material_android/calendar/calendar_cap_result_2.jpg',
        hint: 'Task synced! Tap Home (O) on phone or choose another tab',
        isResult: true,
        hotspots: []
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
        desc: "In YouTube or any app, tap Share. Pick 'Capsidian' for instant background capture.",
        image: '/material_android/share_feature/share_step_1.jpg',
        hint: "Tap the highlighted 'Capsidian' icon in the share sheet",
        hotspots: [
          {
            id: 'share-capsidian',
            tooltip: "Tap 'Capsidian'",
            top: 77.5,
            left: 28.5,
            width: 17.5,
            height: 9.5,
            action: 'next'
          }
        ]
      },
      {
        label: 'Notification',
        title: 'Instant Background Capture',
        desc: "Capsidian processes the link silently, downloading metadata and notifying you in the Android notification shade.",
        image: '/material_android/share_feature/share_img_cap_step_2.jpg',
        hint: 'Tap the Clip Saved notification card',
        hotspots: [
          {
            id: 'share-notif',
            tooltip: 'Tap Notification',
            top: 31.0,
            left: 5.0,
            width: 90.0,
            height: 11.5,
            action: 'next'
          }
        ]
      },
      {
        label: 'Result',
        title: 'Rich Media Note in Vault',
        desc: 'Your note is ready in Obsidian with video title, high-res thumbnail, link, and full video description.',
        image: '/material_android/share_feature/share_img_cap_result.jpg',
        hint: 'Rich clip saved! Tap Home (O) on phone or choose another tab',
        isResult: true,
        hotspots: []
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
const btnPrevStep = document.getElementById('btn-prev-step');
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
      btn.className = 'phone-hotspot';
      btn.style.top = `${hs.top}%`;
      btn.style.left = `${hs.left}%`;
      btn.style.width = `${hs.width}%`;
      btn.style.height = `${hs.height}%`;
      btn.setAttribute('aria-label', hs.tooltip || hs.label);

      const tip = document.createElement('span');
      tip.className = 'hotspot-tooltip';
      tip.textContent = hs.tooltip || hs.label;
      btn.appendChild(tip);

      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (hs.targetFlow) {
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
      phoneHintText.textContent = 'Tap any glowing icon on screen or choose a flow tab above';
    } else if (step.hint) {
      phoneHintText.textContent = step.hint;
    } else if (step.isResult) {
      phoneHintText.textContent = 'Capture complete! Tap Home (O) on phone or try another tab';
    } else {
      phoneHintText.textContent = 'Tap highlighted action on screen or click Next Step';
    }
  }

  // 8. Update Controls
  if (btnPrevStep) {
    btnPrevStep.disabled = isHome || currentStepIndex === 0;
  }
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
    setFlow('ocr', 0);
    return;
  }

  const flow = SIM_CONFIG[currentFlowId];
  if (currentStepIndex < flow.steps.length - 1) {
    currentStepIndex++;
    updateSimulator(true);
  } else {
    // Restart current flow
    currentStepIndex = 0;
    updateSimulator(true);
  }
}

function prevStep() {
  if (currentFlowId === 'home') return;

  if (currentStepIndex > 0) {
    currentStepIndex--;
    updateSimulator(true);
  } else {
    setFlow('home', 0);
  }
}

// Wire up Tab clicks
simTabs.forEach(tab => {
  tab.addEventListener('click', () => {
    const flowId = tab.dataset.flow;
    setFlow(flowId, 0);
  });
});

// Wire up Controls
if (btnPrevStep) {
  btnPrevStep.addEventListener('click', prevStep);
}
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

// Initialize simulator
updateSimulator(false);
