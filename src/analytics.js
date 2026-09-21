import { initializeApp, getApps, getApp } from 'firebase/app';
import { getAnalytics, isSupported } from 'firebase/analytics';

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

const UTM_STORAGE_KEY = 'capsidian_utm_data';

let firebaseApp = null;
let analyticsInstance = null;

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
    console.warn('[Analytics] Error parsing UTM parameters:', err);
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
    console.warn('[Analytics] Error retrieving UTM parameters:', err);
  }

  return {
    ...DEFAULT_UTM_PARAMS,
    ...detectedParams
  };
}

/**
 * Formats Play Store referrer query string parameter.
 * Example return: "referrer=utm_source%3Dreddit%26utm_medium%3Dsocial..."
 * @param {string} ctaLocation - Location of CTA (e.g., 'hero', 'nav', 'bottom')
 * @param {Record<string, string>|null} [customParams] - Optional custom UTM parameters
 * @returns {string}
 */
export function formatPlayStoreReferrer(ctaLocation = 'unknown', customParams = null) {
  try {
    const base = customParams !== null && customParams !== undefined ? customParams : getUtmParams();
    const source = base.utm_source || DEFAULT_UTM_PARAMS.utm_source;
    const medium = base.utm_medium || DEFAULT_UTM_PARAMS.utm_medium;
    const campaign = base.utm_campaign || DEFAULT_UTM_PARAMS.utm_campaign;
    const content = ctaLocation || base.utm_content || 'unknown';

    const parts = [
      `utm_source=${source}`,
      `utm_medium=${medium}`,
      `utm_campaign=${campaign}`
    ];

    if (base.utm_term) {
      parts.push(`utm_term=${base.utm_term}`);
    }

    // Include any additional utm_* parameters
    for (const [key, value] of Object.entries(base)) {
      if (key.startsWith('utm_') && !['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content'].includes(key) && value) {
        parts.push(`${key}=${value}`);
      }
    }

    parts.push(`utm_content=${content}`);

    const rawReferrer = parts.join('&');
    return `referrer=${encodeURIComponent(rawReferrer)}`;
  } catch (err) {
    console.warn('[Analytics] Error formatting Play Store referrer:', err);
    return `referrer=${encodeURIComponent('utm_source=capsidian_landing_page&utm_medium=web&utm_campaign=direct&utm_content=' + ctaLocation)}`;
  }
}

/**
 * Enriches all Play Store download links on the page with campaign referrer parameters.
 */
export function enrichPlayStoreLinks() {
  try {
    if (typeof document === 'undefined') return;

    const links = document.querySelectorAll('a[href*="play.google.com"]');
    links.forEach(link => {
      try {
        const ctaLocation = link.getAttribute('data-track-cta') || 'unknown';
        const referrerStr = formatPlayStoreReferrer(ctaLocation);
        let currentHref = link.getAttribute('href') || link.href || '';
        if (!currentHref) return;

        if (currentHref.includes('referrer=')) {
          link.href = currentHref.replace(/referrer=[^&]*/, referrerStr);
        } else {
          const separator = currentHref.includes('?') ? '&' : '?';
          link.href = `${currentHref}${separator}${referrerStr}`;
        }
      } catch (err) {
        console.warn('[Analytics] Failed to enrich link:', err);
      }
    });
  } catch (err) {
    console.warn('[Analytics] Failed to enrich Play Store links:', err);
  }
}

/**
 * Initializes Firebase App and Analytics safely with ad-blocker resilience.
 * @returns {Promise<any>}
 */
export async function initAnalytics() {
  try {
    if (typeof window === 'undefined') {
      return null;
    }

    if (!getApps().length) {
      firebaseApp = initializeApp(firebaseConfig);
    } else {
      firebaseApp = getApp();
    }

    const supported = await isSupported().catch(() => false);
    if (supported) {
      analyticsInstance = getAnalytics(firebaseApp);
    }
  } catch (err) {
    console.warn('[Analytics] Failed to initialize Firebase Analytics:', err);
  }

  return analyticsInstance;
}

/**
 * Gets initialized Firebase Analytics instance.
 * @returns {any}
 */
export function getAnalyticsInstance() {
  return analyticsInstance;
}
