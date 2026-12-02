import { initializeApp, getApps, getApp } from 'firebase/app';
import { getAnalytics, isSupported, logEvent } from 'firebase/analytics';

export const firebaseConfig = {
  apiKey: "AIzaSyANQw6RbbOeg3uN72xzNv6nY0vj5c9Guy8",
  authDomain: "keepsidian.firebaseapp.com",
  projectId: "keepsidian",
  storageBucket: "keepsidian.firebasestorage.app",
  messagingSenderId: "930753968628",
  appId: "1:930753968628:web:3b239d69a0198964e461a1",
  measurementId: "G-0H1YXBPJ8L"
};

export const DEFAULT_UTM_PARAMS = {
  utm_source: 'capsidian_landing_page',
  utm_medium: 'web',
  utm_campaign: 'direct'
};

export const PLAY_STORE_URL = 'https://play.google.com/store/apps/details?id=com.devindie.keepsidian';
export const APP_STORE_URL = 'https://apps.apple.com/app/apple-store/id6810911436';
export const APP_STORE_PROVIDER_TOKEN = '129433154';

const UTM_STORAGE_KEY = 'capsidian_utm_data';

let firebaseApp = null;
let analyticsInstance = null;
let customLogger = null;
let eventListeners = [];
let debugMode = false;
let pendingEvents = [];
let initPromise = null;

/**
 * Enables or disables explicit debug logging mode.
 * @param {boolean} enabled
 */
export function setDebugMode(enabled) {
  debugMode = Boolean(enabled);
}

/**
 * Checks whether development or debug mode is active.
 * @returns {boolean}
 */
export function isDev() {
  if (debugMode) return true;
  try {
    if (typeof import.meta !== 'undefined' && import.meta.env?.DEV) {
      return true;
    }
  } catch {}
  try {
    if (typeof window !== 'undefined') {
      if (window.__ANALYTICS_DEBUG__) return true;
      if (window.location && (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1')) {
        return true;
      }
    }
  } catch {}
  return false;
}

/**
 * Parses UTM parameters from a query string.
 * @param {string} queryString
 * @returns {Record<string, string>}
 */
export function parseUtmParams(queryString = '') {
  const result = {};
  if (!queryString || typeof queryString !== 'string') {
    return result;
  }

  try {
    const searchParams = new URLSearchParams(queryString);
    for (const [key, value] of searchParams.entries()) {
      if (key.startsWith('utm_') && value) {
        result[key] = value;
      }
    }
  } catch (err) {
    if (isDev()) {
      console.warn('[Analytics] Error parsing UTM parameters:', err);
    }
  }

  return result;
}

/**
 * Retrieves current UTM parameters from query string, sessionStorage cache, or defaults.
 * @returns {Record<string, string>}
 */
export function getUtmParams() {
  let detectedParams = {};

  try {
    if (typeof window !== 'undefined') {
      if (window.location && window.location.search) {
        const fromSearch = parseUtmParams(window.location.search);
        if (Object.keys(fromSearch).length > 0) {
          detectedParams = fromSearch;
          try {
            if (typeof sessionStorage !== 'undefined') {
              sessionStorage.setItem(UTM_STORAGE_KEY, JSON.stringify(fromSearch));
            }
          } catch {}
        }
      }

      if (Object.keys(detectedParams).length === 0 && typeof sessionStorage !== 'undefined') {
        const cached = sessionStorage.getItem(UTM_STORAGE_KEY);
        if (cached) {
          try {
            const parsed = JSON.parse(cached);
            if (parsed && typeof parsed === 'object') {
              detectedParams = parsed;
            }
          } catch {}
        }
      }
    }
  } catch (err) {
    if (isDev()) {
      console.warn('[Analytics] Error retrieving UTM parameters:', err);
    }
  }

  return {
    ...DEFAULT_UTM_PARAMS,
    ...detectedParams
  };
}

/**
 * Normalizes CTA location aliases to canonical taxonomy values ('navbar', 'hero', 'bottom_cta').
 * Maps 'nav' -> 'navbar' and 'bottom' -> 'bottom_cta'.
 * @param {string|null} [location]
 * @returns {string|null}
 */
export function normalizeCtaLocation(location) {
  if (!location || typeof location !== 'string') return location;
  const trimmed = location.trim();
  if (trimmed === 'nav') return 'navbar';
  if (trimmed === 'bottom') return 'bottom_cta';
  return trimmed;
}

/**
 * Formats Play Store referrer query string parameter.
 * Example return: "referrer=utm_source%3Dreddit%26utm_medium%3Dsocial..."
 * @param {string|null} [ctaLocation=null] - Location of CTA (e.g., 'hero', 'navbar', 'bottom_cta')
 * @param {Record<string, string>|null} [customParams=null] - Optional custom UTM parameters
 * @returns {string}
 */
export function formatPlayStoreReferrer(ctaLocation = null, customParams = null) {
  try {
    const base = customParams !== null && customParams !== undefined ? customParams : getUtmParams();
    const source = base.utm_source || DEFAULT_UTM_PARAMS.utm_source;
    const medium = base.utm_medium || DEFAULT_UTM_PARAMS.utm_medium;
    const campaign = base.utm_campaign || DEFAULT_UTM_PARAMS.utm_campaign;

    // Preserve base.utm_content if ctaLocation is omitted or falsy; fallback to 'unknown' only if neither exists
    const rawContent = (ctaLocation && typeof ctaLocation === 'string' && ctaLocation.trim())
      ? ctaLocation.trim()
      : (base.utm_content || 'unknown');
    const content = normalizeCtaLocation(rawContent);

    // Individual component encoding before raw referrer string assembly
    const parts = [
      `utm_source=${encodeURIComponent(source)}`,
      `utm_medium=${encodeURIComponent(medium)}`,
      `utm_campaign=${encodeURIComponent(campaign)}`
    ];

    if (base.utm_term) {
      parts.push(`utm_term=${encodeURIComponent(base.utm_term)}`);
    }

    // Include any additional utm_* parameters
    for (const [key, value] of Object.entries(base)) {
      if (key.startsWith('utm_') && !['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content'].includes(key) && value) {
        parts.push(`${encodeURIComponent(key)}=${encodeURIComponent(value)}`);
      }
    }

    parts.push(`utm_content=${encodeURIComponent(content)}`);

    const rawReferrer = parts.join('&');
    return `referrer=${encodeURIComponent(rawReferrer)}`;
  } catch (err) {
    if (isDev()) {
      console.warn('[Analytics] Error formatting Play Store referrer:', err);
    }
    const rawFallback = (ctaLocation && typeof ctaLocation === 'string' && ctaLocation.trim()) ? ctaLocation.trim() : 'unknown';
    const fallbackContent = normalizeCtaLocation(rawFallback);
    return `referrer=${encodeURIComponent(`utm_source=capsidian_landing_page&utm_medium=web&utm_campaign=direct&utm_content=${encodeURIComponent(fallbackContent)}`)}`;
  }
}

function resolveStoreUtmParams(fallbackUtm = null) {
  if (!fallbackUtm || typeof fallbackUtm !== 'object') {
    return null;
  }
  try {
    if (typeof window !== 'undefined') {
      if (window.location && window.location.search) {
        const fromSearch = parseUtmParams(window.location.search);
        if (Object.keys(fromSearch).length > 0) {
          return null;
        }
      }
      if (typeof sessionStorage !== 'undefined') {
        const cached = sessionStorage.getItem(UTM_STORAGE_KEY);
        if (cached) {
          const parsed = JSON.parse(cached);
          if (parsed && typeof parsed === 'object' && Object.keys(parsed).length > 0) {
            return null;
          }
        }
      }
    }
  } catch {}
  return {
    ...DEFAULT_UTM_PARAMS,
    ...fallbackUtm
  };
}

/**
 * Enriches all Play Store download links on the page with campaign referrer parameters.
 * @param {Record<string, string>|null} [fallbackUtm=null]
 */
export function enrichPlayStoreLinks(fallbackUtm = null) {
  try {
    if (typeof document === 'undefined') return;

    const customParams = resolveStoreUtmParams(fallbackUtm);
    const links = document.querySelectorAll('a[href*="play.google.com"]');
    links.forEach(link => {
      try {
        const ctaLocation = link.getAttribute('data-track-cta') || 'unknown';
        const referrerStr = formatPlayStoreReferrer(ctaLocation, customParams);
        let currentHref = link.getAttribute('href') || link.href || '';
        if (!currentHref) return;

        if (currentHref.includes('referrer=')) {
          link.href = currentHref.replace(/referrer=[^&]*/, referrerStr);
        } else {
          const separator = currentHref.includes('?') ? '&' : '?';
          link.href = `${currentHref}${separator}${referrerStr}`;
        }
      } catch (err) {
        if (isDev()) {
          console.warn('[Analytics] Failed to enrich link:', err);
        }
      }
    });
  } catch (err) {
    if (isDev()) {
      console.warn('[Analytics] Failed to enrich Play Store links:', err);
    }
  }
}

/**
 * Detects target store platform ('ios' | 'android' | 'unknown') from explicit attribute or destination URL.
 * @param {string} [destUrl='']
 * @param {string|null} [explicitPlatform=null]
 * @returns {'ios' | 'android' | 'unknown'}
 */
export function detectStorePlatform(destUrl = '', explicitPlatform = null) {
  if (explicitPlatform && typeof explicitPlatform === 'string') {
    const normalized = explicitPlatform.trim().toLowerCase();
    if (normalized === 'ios' || normalized === 'android') {
      return normalized;
    }
  }

  const url = String(destUrl || '').toLowerCase();
  if (url.includes('apps.apple.com') || url.includes('itunes.apple.com')) {
    return 'ios';
  }
  if (url.includes('play.google.com')) {
    return 'android';
  }
  return 'unknown';
}

function sanitizeCtSegment(value) {
  return String(value || '')
    .trim()
    .replace(/[^a-zA-Z0-9._-]+/g, '_')
    .replace(/_+/g, '_')
    .replace(/^_+|_+$/g, '');
}

/**
 * Formats Apple App Store Connect campaign query parameters (pt, ct, mt=8).
 * Enforces Apple's 30-character limit on `ct`.
 * @param {string|null} [ctaLocation=null]
 * @param {Record<string, string>|null} [customParams=null]
 * @param {string} [providerToken=APP_STORE_PROVIDER_TOKEN]
 * @returns {string}
 */
export function formatAppStoreCampaignParams(
  ctaLocation = null,
  customParams = null,
  providerToken = APP_STORE_PROVIDER_TOKEN
) {
  try {
    const base = customParams !== null && customParams !== undefined ? customParams : getUtmParams();
    const rawSource = base.utm_source || DEFAULT_UTM_PARAMS.utm_source;
    const shortSource = rawSource === DEFAULT_UTM_PARAMS.utm_source ? 'web' : rawSource;
    const rawCampaign = base.utm_campaign || DEFAULT_UTM_PARAMS.utm_campaign;
    const rawContent = (ctaLocation && typeof ctaLocation === 'string' && ctaLocation.trim())
      ? ctaLocation.trim()
      : (base.utm_content || 'unknown');
    const content = normalizeCtaLocation(rawContent);

    const segments = [
      sanitizeCtSegment(shortSource),
      sanitizeCtSegment(rawCampaign),
      sanitizeCtSegment(content)
    ].filter(Boolean);

    const rawCt = segments.join('_') || 'web_direct_unknown';
    const ct = rawCt.slice(0, 30).replace(/_+$/g, '') || 'web_direct_unknown';

    const parts = [];
    const trimmedPt = providerToken ? String(providerToken).trim() : '';
    if (trimmedPt) {
      parts.push(`pt=${encodeURIComponent(trimmedPt)}`);
    }
    parts.push(`ct=${encodeURIComponent(ct)}`);
    parts.push('mt=8');

    return parts.join('&');
  } catch (err) {
    if (isDev()) {
      console.warn('[Analytics] Error formatting App Store campaign params:', err);
    }
    const rawFallback = (ctaLocation && typeof ctaLocation === 'string' && ctaLocation.trim()) ? ctaLocation.trim() : 'unknown';
    const fallbackContent = sanitizeCtSegment(normalizeCtaLocation(rawFallback)) || 'unknown';
    const fallbackCt = `web_direct_${fallbackContent}`.slice(0, 30);
    return `ct=${encodeURIComponent(fallbackCt)}&mt=8`;
  }
}

/**
 * Enriches all Apple App Store download links on the page with campaign parameters (pt, ct, mt=8).
 * @param {string} [providerToken=APP_STORE_PROVIDER_TOKEN]
 * @param {Record<string, string>|null} [fallbackUtm=null]
 */
export function enrichAppStoreLinks(providerToken = APP_STORE_PROVIDER_TOKEN, fallbackUtm = null) {
  try {
    if (typeof document === 'undefined') return;

    const customParams = resolveStoreUtmParams(fallbackUtm);
    const links = document.querySelectorAll('a[href*="apps.apple.com"]');
    links.forEach(link => {
      try {
        const ctaLocation = link.getAttribute('data-track-cta') || 'unknown';
        const campaignQuery = formatAppStoreCampaignParams(ctaLocation, customParams, providerToken);
        const currentHref = link.getAttribute('href') || link.href || '';
        if (!currentHref) return;

        try {
          const parsed = new URL(currentHref);
          parsed.searchParams.delete('pt');
          parsed.searchParams.delete('ct');
          parsed.searchParams.delete('mt');
          const remainingSearch = parsed.searchParams.toString();
          const newSearch = remainingSearch ? `?${remainingSearch}&${campaignQuery}` : `?${campaignQuery}`;
          link.href = `${parsed.origin}${parsed.pathname}${newSearch}${parsed.hash}`;
        } catch {
          const [baseAndQuery, hashPart] = currentHref.split('#');
          const [basePath, existingQuery] = baseAndQuery.split('?');
          const filtered = (existingQuery || '')
            .split('&')
            .filter(p => p && !/^(pt|ct|mt)=/.test(p));
          const combinedQuery = [...filtered, campaignQuery].join('&');
          link.href = `${basePath}?${combinedQuery}${hashPart ? `#${hashPart}` : ''}`;
        }
      } catch (err) {
        if (isDev()) {
          console.warn('[Analytics] Failed to enrich App Store link:', err);
        }
      }
    });
  } catch (err) {
    if (isDev()) {
      console.warn('[Analytics] Failed to enrich App Store links:', err);
    }
  }
}

/**
 * Enriches all store download links (Google Play & Apple App Store) with attribution parameters.
 * @param {string} [providerToken=APP_STORE_PROVIDER_TOKEN]
 * @param {Record<string, string>|null} [fallbackUtm=null]
 */
export function enrichStoreLinks(providerToken = APP_STORE_PROVIDER_TOKEN, fallbackUtm = null) {
  enrichPlayStoreLinks(fallbackUtm);
  enrichAppStoreLinks(providerToken, fallbackUtm);
}

/**
 * Flushes buffered analytics events to the initialized Firebase Analytics instance.
 */
export function flushPendingEvents() {
  if (!analyticsInstance || pendingEvents.length === 0) return;
  const eventsToFlush = [...pendingEvents];
  pendingEvents = [];
  const logger = customLogger || logEvent;
  if (typeof logger === 'function') {
    for (const { eventName, params } of eventsToFlush) {
      try {
        logger(analyticsInstance, eventName, params);
      } catch (fbErr) {
        if (isDev()) {
          console.warn(`[Analytics] Error logging buffered event "${eventName}" to Firebase:`, fbErr);
        }
      }
    }
  }
}

/**
 * Returns a copy of pending analytics events currently in the queue.
 * @returns {Array<{ eventName: string, params: Record<string, any> }>}
 */
export function getPendingEvents() {
  return [...pendingEvents];
}

/**
 * Clears pending analytics events buffer.
 */
export function clearPendingEvents() {
  pendingEvents = [];
}

/**
 * Initializes Firebase App and Analytics safely with ad-blocker resilience.
 * @returns {Promise<any>}
 */
export async function initAnalytics() {
  if (initPromise) {
    return initPromise;
  }

  initPromise = (async () => {
    try {
      if (typeof window === 'undefined') {
        return null;
      }

      if (!getApps().length) {
        firebaseApp = initializeApp(firebaseConfig);
      } else {
        firebaseApp = getApp();
      }

      // Prevent unhandled promise rejection on localhost / testing origins where GCP API key blocks installation calls
      if (typeof window !== 'undefined' && !window.__firebase_rejection_handled__) {
        window.__firebase_rejection_handled__ = true;
        window.addEventListener('unhandledrejection', (event) => {
          const reason = String(event.reason || '');
          if (reason.includes('installations/request-failed') || reason.includes('PERMISSION_DENIED')) {
            event.preventDefault();
          }
        });
      }

      const supported = await isSupported().catch(() => false);
      if (supported) {
        analyticsInstance = getAnalytics(firebaseApp);
        flushPendingEvents();
      }
    } catch (err) {
      if (isDev()) {
        console.warn('[Analytics] Failed to initialize Firebase Analytics:', err);
      }
    }

    return analyticsInstance;
  })();

  return initPromise;
}

/**
 * Gets initialized Firebase Analytics instance.
 * @returns {any}
 */
export function getAnalyticsInstance() {
  return analyticsInstance;
}

/**
 * Sets the Firebase Analytics instance (useful for testing or custom instantiation).
 * Automatically flushes pending events if instance is truthy.
 * @param {any} instance
 */
export function setAnalyticsInstance(instance) {
  analyticsInstance = instance;
  if (analyticsInstance) {
    flushPendingEvents();
  } else {
    pendingEvents = [];
  }
}

/**
 * Sets a custom analytics logger for testing (replaces default Firebase logEvent).
 * @param {((instance: any, eventName: string, params: Record<string, any>) => void) | null} logger
 */
export function setLoggerForTesting(logger) {
  customLogger = logger;
}

/**
 * Resets the custom logger back to the default Firebase logEvent and clears state.
 */
export function resetLoggerForTesting() {
  customLogger = null;
  pendingEvents = [];
  initPromise = null;
}

/**
 * Registers an event listener that receives all tracked analytics events.
 * @param {(eventName: string, params: Record<string, any>) => void} listener
 * @returns {() => void} Unsubscribe function
 */
export function addAnalyticsListener(listener) {
  if (typeof listener === 'function') {
    eventListeners.push(listener);
  }
  return () => {
    eventListeners = eventListeners.filter(l => l !== listener);
  };
}

/**
 * Safely dispatches an event to Firebase Analytics with error boundary & dev logging.
 * Buffers events in pendingEvents if analyticsInstance has not finished initializing.
 * @param {string} eventName
 * @param {Record<string, any>} [params={}]
 * @returns {{ eventName: string, params: Record<string, any> }}
 */
export function logAnalyticsEvent(eventName, params = {}) {
  try {
    if (isDev()) {
      console.log(`[Analytics Dev] ${eventName}`, params);
    }

    // Notify registered event listeners
    for (const listener of eventListeners) {
      try {
        listener(eventName, params);
      } catch (err) {
        if (isDev()) {
          console.warn('[Analytics] Event listener error:', err);
        }
      }
    }

    // Dispatch to Firebase Analytics or buffer in pendingEvents
    if (analyticsInstance) {
      const logger = customLogger || logEvent;
      if (typeof logger === 'function') {
        try {
          logger(analyticsInstance, eventName, params);
        } catch (fbErr) {
          if (isDev()) {
            console.warn(`[Analytics] Error logging event "${eventName}" to Firebase:`, fbErr);
          }
        }
      }
    } else {
      pendingEvents.push({ eventName, params });
    }
  } catch (err) {
    if (isDev()) {
      console.warn(`[Analytics] Failed to log event "${eventName}":`, err);
    }
  }

  return { eventName, params };
}

/**
 * Tracks page view with core traffic and inbound UTM attribution parameters.
 * Event: page_view
 * @param {Record<string, any>} [customParams={}]
 * @returns {{ eventName: string, params: Record<string, any> }}
 */
export function trackPageView(customParams = {}) {
  try {
    const utm = getUtmParams();
    const pageTitle = (customParams && customParams.page_title) || (typeof document !== 'undefined' ? document.title : '') || '';
    const pageLocation = (customParams && customParams.page_location) || (typeof window !== 'undefined' && window.location ? window.location.href : '') || '';

    const payload = {
      page_title: pageTitle,
      page_location: pageLocation,
      utm_source: (customParams && customParams.utm_source) || utm.utm_source || DEFAULT_UTM_PARAMS.utm_source,
      utm_medium: (customParams && customParams.utm_medium) || utm.utm_medium || DEFAULT_UTM_PARAMS.utm_medium,
      utm_campaign: (customParams && customParams.utm_campaign) || utm.utm_campaign || DEFAULT_UTM_PARAMS.utm_campaign
    };

    return logAnalyticsEvent('page_view', payload);
  } catch (err) {
    if (isDev()) {
      console.warn('[Analytics] Failed in trackPageView:', err);
    }
    return { eventName: 'page_view', params: {} };
  }
}

/**
 * Tracks a click on any install / download CTA button with injected campaign attribution.
 * Event: click_install
 * @param {string} [ctaLocation='unknown'] - Location identifier ('navbar', 'hero', 'bottom_cta', etc.)
 * @param {string} [destUrl=''] - The destination URL
 * @param {string|null} [platform=null] - Explicit store platform ('ios' | 'android')
 * @returns {{ eventName: string, params: Record<string, any> }}
 */
export function trackClickInstall(ctaLocation = 'unknown', destUrl = '', platform = null) {
  try {
    const utm = getUtmParams();
    const rawLocation = (ctaLocation && typeof ctaLocation === 'string' && ctaLocation.trim()) ? ctaLocation.trim() : 'unknown';
    const location = normalizeCtaLocation(rawLocation);
    const resolvedPlatform = detectStorePlatform(destUrl, platform);
    const payload = {
      cta_location: location,
      platform: resolvedPlatform,
      dest_url: destUrl || '',
      utm_source: utm.utm_source || DEFAULT_UTM_PARAMS.utm_source,
      utm_campaign: utm.utm_campaign || DEFAULT_UTM_PARAMS.utm_campaign,
      utm_medium: utm.utm_medium || DEFAULT_UTM_PARAMS.utm_medium,
      utm_content: location !== 'unknown' ? location : (utm.utm_content ? normalizeCtaLocation(utm.utm_content) : 'unknown')
    };

    return logAnalyticsEvent('click_install', payload);
  } catch (err) {
    if (isDev()) {
      console.warn('[Analytics] Failed in trackClickInstall:', err);
    }
    return { eventName: 'click_install', params: {} };
  }
}

/**
 * Tracks reaching a vertical scroll milestone depth.
 * Event: scroll_milestone
 * @param {number} percentage - Milestone depth (25, 50, 75, 90)
 * @returns {{ eventName: string, params: Record<string, any> }}
 */
export function trackScrollMilestone(percentage) {
  try {
    const depth = typeof percentage === 'number' ? percentage : parseInt(percentage, 10) || 0;
    const payload = {
      depth_percentage: depth
    };

    return logAnalyticsEvent('scroll_milestone', payload);
  } catch (err) {
    if (isDev()) {
      console.warn('[Analytics] Failed in trackScrollMilestone:', err);
    }
    return { eventName: 'scroll_milestone', params: {} };
  }
}

/**
 * Tracks interaction with interactive simulator feature tabs.
 * Event: simulator_select_feature
 * @param {string} featureId - Identifier ('append', 'calendar', 'ocr_multi_cap', 'share_feature')
 * @returns {{ eventName: string, params: Record<string, any> }}
 */
export function trackSimulatorFeature(featureId) {
  try {
    const payload = {
      feature_id: String(featureId || '')
    };

    return logAnalyticsEvent('simulator_select_feature', payload);
  } catch (err) {
    if (isDev()) {
      console.warn('[Analytics] Failed in trackSimulatorFeature:', err);
    }
    return { eventName: 'simulator_select_feature', params: {} };
  }
}

/**
 * Tracks navigation through feature screenshot steps in the interactive simulator.
 * Event: simulator_step_navigate
 * @param {string} featureId - Identifier of current feature
 * @param {number} stepIndex - Index of the target step
 * @returns {{ eventName: string, params: Record<string, any> }}
 */
export function trackSimulatorStep(featureId, stepIndex) {
  try {
    const step = typeof stepIndex === 'number' ? stepIndex : parseInt(stepIndex, 10) || 0;
    const payload = {
      feature_id: String(featureId || ''),
      step_index: step
    };

    return logAnalyticsEvent('simulator_step_navigate', payload);
  } catch (err) {
    if (isDev()) {
      console.warn('[Analytics] Failed in trackSimulatorStep:', err);
    }
    return { eventName: 'simulator_step_navigate', params: {} };
  }
}

/**
 * Tracks toggling an FAQ item accordion.
 * Event: faq_toggle
 * @param {string} question - FAQ question text
 * @param {'expand' | 'collapse'} action - The toggle action performed
 * @returns {{ eventName: string, params: Record<string, any> }}
 */
export function trackFaqToggle(question, action) {
  try {
    const safeAction = (action === 'collapse') ? 'collapse' : 'expand';
    const payload = {
      faq_question: String(question || ''),
      action: safeAction
    };

    return logAnalyticsEvent('faq_toggle', payload);
  } catch (err) {
    if (isDev()) {
      console.warn('[Analytics] Failed in trackFaqToggle:', err);
    }
    return { eventName: 'faq_toggle', params: {} };
  }
}

/**
 * Tracks clicks on outbound / external links (e.g. GitHub, Obsidian).
 * Event: outbound_click
 * @param {string} url - Target URL
 * @param {string} label - Anchor link text or descriptive label
 * @returns {{ eventName: string, params: Record<string, any> }}
 */
export function trackOutboundClick(url, label) {
  try {
    const payload = {
      link_url: String(url || ''),
      link_text: String(label || '')
    };

    return logAnalyticsEvent('outbound_click', payload);
  } catch (err) {
    if (isDev()) {
      console.warn('[Analytics] Failed in trackOutboundClick:', err);
    }
    return { eventName: 'outbound_click', params: {} };
  }
}

/**
 * Tracks switching simulator platform (e.g. between Android and iOS).
 * Event: simulator_platform_switch
 * @param {'android' | 'ios' | string} platform
 * @returns {{ eventName: string, params: Record<string, any> }}
 */
export function trackSimulatorPlatform(platform) {
  try {
    const payload = {
      platform: String(platform || '')
    };
    return logAnalyticsEvent('simulator_platform_switch', payload);
  } catch (err) {
    if (isDev()) {
      console.warn('[Analytics] Failed in trackSimulatorPlatform:', err);
    }
    return { eventName: 'simulator_platform_switch', params: {} };
  }
}

/**
 * Tracks user reaching the end/result of a simulator capture flow.
 * Event: simulator_flow_complete
 * @param {string} featureId
 * @param {string} [platform='android']
 * @returns {{ eventName: string, params: Record<string, any> }}
 */
export function trackSimulatorFlowComplete(featureId, platform = 'android') {
  try {
    const payload = {
      feature_id: String(featureId || ''),
      platform: String(platform || '')
    };
    return logAnalyticsEvent('simulator_flow_complete', payload);
  } catch (err) {
    if (isDev()) {
      console.warn('[Analytics] Failed in trackSimulatorFlowComplete:', err);
    }
    return { eventName: 'simulator_flow_complete', params: {} };
  }
}

/**
 * Tracks support ticket submission.
 * Event: support_form_submit
 * @param {string} category
 * @param {string} platform
 * @returns {{ eventName: string, params: Record<string, any> }}
 */
export function trackSupportSubmit(category, platform) {
  try {
    const payload = {
      category: String(category || ''),
      platform: String(platform || '')
    };
    return logAnalyticsEvent('support_form_submit', payload);
  } catch (err) {
    if (isDev()) {
      console.warn('[Analytics] Failed in trackSupportSubmit:', err);
    }
    return { eventName: 'support_form_submit', params: {} };
  }
}

/**
 * Tracks support form error or validation failure.
 * Event: support_form_error
 * @param {string} errorType
 * @param {string} [details='']
 * @returns {{ eventName: string, params: Record<string, any> }}
 */
export function trackSupportError(errorType, details = '') {
  try {
    const payload = {
      error_type: String(errorType || ''),
      details: String(details || '')
    };
    return logAnalyticsEvent('support_form_error', payload);
  } catch (err) {
    if (isDev()) {
      console.warn('[Analytics] Failed in trackSupportError:', err);
    }
    return { eventName: 'support_form_error', params: {} };
  }
}

