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
    if (targetId === '#') return;

    const el = document.querySelector(targetId);
    if (el) {
      const navHeight = navbar.offsetHeight;
      const top = el.getBoundingClientRect().top + window.scrollY - navHeight - 20;
      window.scrollTo({ top, behavior: 'smooth' });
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

console.log('✨ Capsidian landing page initialized');
