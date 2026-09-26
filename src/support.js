import './style.css';
import { db } from './firebase.js';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore/lite';
import {
  initAnalytics,
  enrichPlayStoreLinks,
  trackPageView,
  trackSupportSubmit,
  trackSupportError,
  trackOutboundClick
} from './analytics.js';

// Initialize analytics and enrich links
initAnalytics();
enrichPlayStoreLinks();
trackPageView({ page_title: 'Capsidian Support & Help Center' });

// Track outbound links
document.querySelectorAll('a[data-track-outbound]').forEach(link => {
  link.addEventListener('click', () => {
    const label = link.getAttribute('data-track-outbound') || link.textContent.trim() || 'outbound';
    trackOutboundClick(link.href, label);
  });
});

document.addEventListener('DOMContentLoaded', () => {

  const form = document.getElementById('support-form');
  const successView = document.getElementById('support-success-view');
  const submitBtn = document.getElementById('submit-btn');
  const btnText = submitBtn.querySelector('.btn-text');
  const btnSpinner = submitBtn.querySelector('.btn-spinner');
  const errorAlert = document.getElementById('form-error-alert');
  const resetBtn = document.getElementById('reset-form-btn');
  const ticketRefCode = document.getElementById('ticket-ref-code');
  const confirmationEmail = document.getElementById('confirmation-email');

  const descTextarea = document.getElementById('description');
  const charCount = document.getElementById('char-count');

  const COOLDOWN_KEY = 'capsidian_last_support_submission';
  const COOLDOWN_SECONDS = 60;

  // Character counter
  if (descTextarea && charCount) {
    descTextarea.addEventListener('input', () => {
      const len = descTextarea.value.length;
      charCount.textContent = `${len} / 5000`;
    });
  }

  // Clear errors on field focus/input
  form.querySelectorAll('.form-control').forEach(input => {
    input.addEventListener('input', () => {
      input.classList.remove('is-invalid');
      const errElId = `${input.id.replace('user_', '').replace('issue_', '')}-error`;
      const errorDiv = document.getElementById(errElId);
      if (errorDiv) errorDiv.textContent = '';
      hideGlobalError();
    });
  });

  const showGlobalError = (msg) => {
    errorAlert.textContent = msg;
    errorAlert.style.display = 'block';
    errorAlert.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  };

  const hideGlobalError = () => {
    errorAlert.style.display = 'none';
    errorAlert.textContent = '';
  };

  const setFieldError = (fieldId, msg) => {
    const field = document.getElementById(fieldId);
    if (field) field.classList.add('is-invalid');
    const errElId = `${fieldId.replace('user_', '').replace('issue_', '')}-error`;
    const errEl = document.getElementById(errElId);
    if (errEl) errEl.textContent = msg;
  };

  const validateForm = (data) => {
    let isValid = true;
    hideGlobalError();

    // Email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!data.email || !emailRegex.test(data.email)) {
      setFieldError('user_email', 'Please provide a valid email address.');
      isValid = false;
    } else if (data.email.length > 120) {
      setFieldError('user_email', 'Email must be under 120 characters.');
      isValid = false;
    }

    // Category validation
    if (!data.category) {
      setFieldError('issue_category', 'Please select an issue category.');
      isValid = false;
    }

    // Subject validation
    if (!data.subject || data.subject.trim().length < 3) {
      setFieldError('subject', 'Subject must be at least 3 characters.');
      isValid = false;
    } else if (data.subject.length > 200) {
      setFieldError('subject', 'Subject must be under 200 characters.');
      isValid = false;
    }

    // Description validation
    if (!data.description || data.description.trim().length < 10) {
      setFieldError('description', 'Description must be at least 10 characters.');
      isValid = false;
    } else if (data.description.length > 5000) {
      setFieldError('description', 'Description must be under 5000 characters.');
      isValid = false;
    }

    return isValid;
  };

  const generateTicketCode = (docId) => {
    if (docId && docId.length >= 6) {
      return `#CAP-${docId.slice(0, 6).toUpperCase()}`;
    }
    const rand = Math.random().toString(36).substring(2, 8).toUpperCase();
    return `#CAP-${rand}`;
  };

  const displaySuccess = (ticketId, email) => {
    ticketRefCode.textContent = ticketId;
    confirmationEmail.textContent = email;
    form.style.display = 'none';
    successView.style.display = 'block';
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Form Submission
  form.addEventListener('submit', async (e) => {
    e.preventDefault();

    // Honeypot check: silently drop bots
    const honeypot = document.getElementById('website_url');
    if (honeypot && honeypot.value.trim() !== '') {
      console.warn('Bot submission blocked.');
      displaySuccess('#CAP-BOT001', 'support@capsidian.com');
      return;
    }

    // Cooldown check
    const lastSubmit = localStorage.getItem(COOLDOWN_KEY);
    const now = Date.now();
    if (lastSubmit && (now - parseInt(lastSubmit, 10)) < COOLDOWN_SECONDS * 1000) {
      const waitSec = Math.ceil((COOLDOWN_SECONDS * 1000 - (now - parseInt(lastSubmit, 10))) / 1000);
      showGlobalError(`Please wait ${waitSec} seconds before submitting another support inquiry.`);
      return;
    }

    const formData = new FormData(form);
    const payload = {
      name: (formData.get('name') || '').toString().trim(),
      email: (formData.get('email') || '').toString().trim(),
      category: (formData.get('category') || '').toString().trim(),
      platform: (formData.get('platform') || '').toString().trim(),
      subject: (formData.get('subject') || '').toString().trim(),
      description: (formData.get('description') || '').toString().trim(),
    };

    if (!validateForm(payload)) {
      trackSupportError('validation', 'form_fields_invalid');
      return;
    }

    // Loading UI state
    submitBtn.disabled = true;
    btnText.style.display = 'none';
    btnSpinner.style.display = 'inline-flex';

    try {
      const ticketRef = await addDoc(collection(db, 'support_tickets'), {
        name: payload.name,
        email: payload.email,
        category: payload.category,
        platform: payload.platform,
        subject: payload.subject,
        description: payload.description,
        status: 'new',
        createdAt: serverTimestamp(),
        userAgent: navigator.userAgent || 'Unknown',
        source: 'web_support_form'
      });

      localStorage.setItem(COOLDOWN_KEY, Date.now().toString());
      const ticketId = generateTicketCode(ticketRef.id);
      trackSupportSubmit(payload.category, payload.platform);
      displaySuccess(ticketId, payload.email);

    } catch (err) {
      console.error('Support ticket submission error:', err);
      trackSupportError('network', err?.message || 'submission_failed');
      showGlobalError('Could not send your message. Please check your internet connection or try again.');
    } finally {
      submitBtn.disabled = false;
      btnText.style.display = 'inline';
      btnSpinner.style.display = 'none';
    }
  });

  // Reset form handler
  if (resetBtn) {
    resetBtn.addEventListener('click', () => {
      form.reset();
      if (charCount) charCount.textContent = '0 / 5000';
      hideGlobalError();
      form.querySelectorAll('.is-invalid').forEach(el => el.classList.remove('is-invalid'));
      successView.style.display = 'none';
      form.style.display = 'block';
    });
  }
});
