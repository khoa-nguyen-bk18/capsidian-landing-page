import './style.css';
import {
  APP_STORE_PROVIDER_TOKEN,
  initAnalytics,
  enrichStoreLinks,
  trackPageView,
  trackClickInstall,
  trackScrollMilestone,
  trackOutboundClick,
} from './analytics.js';

const articleId = document.documentElement.dataset.articleId || 'blog_index';

// --- Analytics & Store Attribution ---
initAnalytics().then(() => {
  trackPageView();
});

enrichStoreLinks(APP_STORE_PROVIDER_TOKEN, {
  utm_source: 'blog',
  utm_medium: 'organic_search',
  utm_campaign: 'capsidian_seo',
  utm_content: articleId,
});

// --- CTA Click Tracking ---
document.querySelectorAll('[data-track-cta]').forEach(el => {
  el.addEventListener('click', () => {
    const ctaLocation = el.getAttribute('data-track-cta') || 'unknown';
    const destUrl = el.href || el.getAttribute('href') || '';
    const platform = el.getAttribute('data-track-platform') || null;
    trackClickInstall(ctaLocation, destUrl, platform);
  });
});

// --- Outbound Link Tracking ---
document.querySelectorAll('a[data-track-outbound]').forEach(link => {
  link.addEventListener('click', () => {
    const label = link.getAttribute('data-track-outbound') || link.textContent.trim() || 'outbound';
    trackOutboundClick(link.href, label);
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

// --- Navbar Scroll State ---
const navbar = document.getElementById('navbar');
if (navbar) {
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
      navbar.classList.toggle('scrolled', !entry.isIntersecting);
    });
  }, { threshold: 0 });
  navObserver.observe(navSentinel);
}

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

// --- TOC Scrollspy & Back to Top ---
const headings = document.querySelectorAll('.blog-prose h2[id]');
const tocLinks = document.querySelectorAll('.blog-toc-link');
const mobileChips = document.querySelectorAll('.blog-mobile-chip');
const backToTopBtn = document.getElementById('back-to-top');

if (headings.length > 0 && (tocLinks.length > 0 || mobileChips.length > 0)) {
  const setActiveToc = (id) => {
    tocLinks.forEach(link => {
      link.classList.toggle('active', link.getAttribute('href') === `#${id}`);
    });
    mobileChips.forEach(chip => {
      const match = chip.getAttribute('href') === `#${id}`;
      chip.classList.toggle('active', match);
      if (match) {
        chip.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
      }
    });
  };

  const intersectingMap = new Map();
  const tocObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      intersectingMap.set(entry.target.getAttribute('id'), entry.isIntersecting);
    });
    for (const h of headings) {
      const id = h.getAttribute('id');
      if (intersectingMap.get(id)) {
        setActiveToc(id);
        break;
      }
    }
  }, {
    rootMargin: '-12% 0px -65% 0px',
    threshold: 0,
  });

  headings.forEach(h => tocObserver.observe(h));
}

if (backToTopBtn) {
  window.addEventListener('scroll', () => {
    backToTopBtn.classList.toggle('visible', window.scrollY > 400);
  }, { passive: true });

  backToTopBtn.addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });
}
