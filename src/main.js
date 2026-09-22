// ═══════════════════════════════════════════
// Capsidian Landing Page — Main JS
// ═══════════════════════════════════════════

// CRITICAL: Import CSS so Vite bundles it
import './style.css';

// --- Navbar scroll effect ---
const navbar = document.getElementById('navbar');
let lastScroll = 0;

window.addEventListener('scroll', () => {
  const scrollY = window.scrollY;
  if (scrollY > 50) {
    navbar.classList.add('scrolled');
  } else {
    navbar.classList.remove('scrolled');
  }
  lastScroll = scrollY;
}, { passive: true });

// --- Intersection Observer for Scroll Reveal ---
const revealElements = document.querySelectorAll('.reveal');

const observerOptions = {
  threshold: 0.1,
  rootMargin: '0px 0px -60px 0px'
};

const observer = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      entry.target.classList.add('visible');
      observer.unobserve(entry.target);
    }
  });
}, observerOptions);

revealElements.forEach(el => observer.observe(el));

// --- FAQ Accordion ---
const faqItems = document.querySelectorAll('.faq-item');

faqItems.forEach(item => {
  const question = item.querySelector('.faq-question');
  question.addEventListener('click', () => {
    // Close all other items
    faqItems.forEach(other => {
      if (other !== item && other.classList.contains('active')) {
        other.classList.remove('active');
        other.querySelector('.faq-toggle').textContent = '+';
      }
    });

    item.classList.toggle('active');
    const toggle = item.querySelector('.faq-toggle');
    toggle.textContent = item.classList.contains('active') ? '+' : '+';
  });
});

// --- Hero Image 3D Tilt ---
const heroTilt = document.getElementById('hero-tilt');

if (heroTilt) {
  const heroImg = heroTilt.querySelector('img');

  heroTilt.addEventListener('mousemove', (e) => {
    const rect = heroTilt.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width;
    const y = (e.clientY - rect.top) / rect.height;

    const tiltX = (y - 0.5) * 8;
    const tiltY = (x - 0.5) * -8;

    heroImg.style.transform = `perspective(1200px) rotateX(${tiltX}deg) rotateY(${tiltY}deg) scale(1.02)`;
  });

  heroTilt.addEventListener('mouseleave', () => {
    heroImg.style.transform = 'perspective(1200px) rotateX(0) rotateY(0) scale(1)';
  });
}

// --- Smooth Scroll for Anchor Links ---
document.querySelectorAll('a[href^="#"]').forEach(anchor => {
  anchor.addEventListener('click', function(e) {
    e.preventDefault();
    const targetId = this.getAttribute('href');
    if (targetId === '#' || targetId === '#top') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    const el = document.querySelector(targetId);
    if (el) {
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
  });
});

// --- Parallax on floating badges ---
const badges = document.querySelectorAll('.floating-badge');

if (badges.length > 0) {
  window.addEventListener('scroll', () => {
    const scrollY = window.scrollY;
    badges.forEach((badge, i) => {
      const speed = 0.03 + (i * 0.015);
      badge.style.transform = `translateY(${-scrollY * speed}px)`;
    });
  }, { passive: true });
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
