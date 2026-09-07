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
