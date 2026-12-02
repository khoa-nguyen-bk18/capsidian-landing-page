import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import {
  parseUtmParams,
  formatPlayStoreReferrer,
  formatAppStoreCampaignParams,
  detectStorePlatform,
  getUtmParams,
  enrichPlayStoreLinks,
  enrichAppStoreLinks,
  enrichStoreLinks,
  initAnalytics,
  firebaseConfig,
  trackPageView,
  trackClickInstall,
  trackScrollMilestone,
  trackSimulatorFeature,
  trackSimulatorStep,
  trackFaqToggle,
  trackOutboundClick,
  trackSimulatorPlatform,
  trackSimulatorFlowComplete,
  trackSupportSubmit,
  trackSupportError,
  setAnalyticsInstance,
  setLoggerForTesting,
  resetLoggerForTesting,
  addAnalyticsListener,
  setDebugMode,
  getPendingEvents,
  normalizeCtaLocation
} from '../src/analytics.js';

describe('UTM Parameter Parsing', () => {
  test('extracts correct object from standard query string', () => {
    const query = '?utm_source=reddit&utm_medium=social&utm_campaign=launch';
    const result = parseUtmParams(query);
    assert.deepStrictEqual(result, {
      utm_source: 'reddit',
      utm_medium: 'social',
      utm_campaign: 'launch'
    });
  });

  test('extracts query string without leading question mark', () => {
    const query = 'utm_source=x&utm_medium=cpc&utm_campaign=beta&utm_content=banner&utm_term=obsidian';
    const result = parseUtmParams(query);
    assert.deepStrictEqual(result, {
      utm_source: 'x',
      utm_medium: 'cpc',
      utm_campaign: 'beta',
      utm_content: 'banner',
      utm_term: 'obsidian'
    });
  });

  test('ignores non-UTM parameters', () => {
    const query = '?utm_source=google&gclid=12345&ref=other';
    const result = parseUtmParams(query);
    assert.deepStrictEqual(result, {
      utm_source: 'google'
    });
  });

  test('returns empty object when query string is empty or invalid', () => {
    assert.deepStrictEqual(parseUtmParams(''), {});
    assert.deepStrictEqual(parseUtmParams(null), {});
    assert.deepStrictEqual(parseUtmParams(undefined), {});
  });
});

describe('Play Store Referrer Formatting', () => {
  test('generates properly URL-encoded referrer string with custom UTM params', () => {
    const utmParams = {
      utm_source: 'reddit',
      utm_medium: 'social',
      utm_campaign: 'launch'
    };
    const referrer = formatPlayStoreReferrer('hero', utmParams);

    // Assert exact encoded string
    const expectedEncoded = 'referrer=utm_source%3Dreddit%26utm_medium%3Dsocial%26utm_campaign%3Dlaunch%26utm_content%3Dhero';
    assert.strictEqual(referrer, expectedEncoded);

    // Verify round-trip decoding
    assert.ok(referrer.startsWith('referrer='));
    const rawReferrer = decodeURIComponent(referrer.slice('referrer='.length));
    const searchParams = new URLSearchParams(rawReferrer);
    assert.strictEqual(searchParams.get('utm_source'), 'reddit');
    assert.strictEqual(searchParams.get('utm_medium'), 'social');
    assert.strictEqual(searchParams.get('utm_campaign'), 'launch');
    assert.strictEqual(searchParams.get('utm_content'), 'hero');
  });

  test('applies defaults when parameters are missing', () => {
    const referrer = formatPlayStoreReferrer('hero', {});

    const expectedEncoded = 'referrer=utm_source%3Dcapsidian_landing_page%26utm_medium%3Dweb%26utm_campaign%3Ddirect%26utm_content%3Dhero';
    assert.strictEqual(referrer, expectedEncoded);

    // Also verify when customParams is omitted
    const referrerOmitted = formatPlayStoreReferrer('hero');
    assert.strictEqual(referrerOmitted, expectedEncoded);
  });

  test('includes utm_term if provided in params', () => {
    const referrer = formatPlayStoreReferrer('navbar', {
      utm_source: 'twitter',
      utm_medium: 'social',
      utm_campaign: 'launch',
      utm_term: 'pkm'
    });
    const rawReferrer = decodeURIComponent(referrer.slice('referrer='.length));
    const searchParams = new URLSearchParams(rawReferrer);
    assert.strictEqual(searchParams.get('utm_term'), 'pkm');
    assert.strictEqual(searchParams.get('utm_content'), 'navbar');
  });

  test('normalizes ctaLocation aliases ("nav" -> "navbar", "bottom" -> "bottom_cta")', () => {
    const refNav = formatPlayStoreReferrer('nav', { utm_source: 'test' });
    const rawNav = decodeURIComponent(refNav.slice('referrer='.length));
    assert.strictEqual(new URLSearchParams(rawNav).get('utm_content'), 'navbar');

    const refBottom = formatPlayStoreReferrer('bottom', { utm_source: 'test' });
    const rawBottom = decodeURIComponent(refBottom.slice('referrer='.length));
    assert.strictEqual(new URLSearchParams(rawBottom).get('utm_content'), 'bottom_cta');

    const refNavbar = formatPlayStoreReferrer('navbar', { utm_source: 'test' });
    const rawNavbar = decodeURIComponent(refNavbar.slice('referrer='.length));
    assert.strictEqual(new URLSearchParams(rawNavbar).get('utm_content'), 'navbar');

    const refBottomCta = formatPlayStoreReferrer('bottom_cta', { utm_source: 'test' });
    const rawBottomCta = decodeURIComponent(refBottomCta.slice('referrer='.length));
    assert.strictEqual(new URLSearchParams(rawBottomCta).get('utm_content'), 'bottom_cta');

    // Unit checks for normalizeCtaLocation helper
    assert.strictEqual(normalizeCtaLocation('nav'), 'navbar');
    assert.strictEqual(normalizeCtaLocation('bottom'), 'bottom_cta');
    assert.strictEqual(normalizeCtaLocation('navbar'), 'navbar');
    assert.strictEqual(normalizeCtaLocation('bottom_cta'), 'bottom_cta');
    assert.strictEqual(normalizeCtaLocation('hero'), 'hero');
    assert.strictEqual(normalizeCtaLocation(null), null);
    assert.strictEqual(normalizeCtaLocation('custom_cta'), 'custom_cta');
  });

  test('preserves base.utm_content if ctaLocation is omitted or falsy', () => {
    // When customParams has utm_content and ctaLocation is null/undefined/empty
    const referrerWithNull = formatPlayStoreReferrer(null, {
      utm_source: 'producthunt',
      utm_content: 'banner_top'
    });
    const rawNull = decodeURIComponent(referrerWithNull.slice('referrer='.length));
    const paramsNull = new URLSearchParams(rawNull);
    assert.strictEqual(paramsNull.get('utm_content'), 'banner_top');

    const referrerWithUndefined = formatPlayStoreReferrer(undefined, {
      utm_content: 'footer_card'
    });
    const rawUndefined = decodeURIComponent(referrerWithUndefined.slice('referrer='.length));
    const paramsUndefined = new URLSearchParams(rawUndefined);
    assert.strictEqual(paramsUndefined.get('utm_content'), 'footer_card');

    const referrerWithEmpty = formatPlayStoreReferrer('', {
      utm_content: 'promo_inline'
    });
    const rawEmpty = decodeURIComponent(referrerWithEmpty.slice('referrer='.length));
    const paramsEmpty = new URLSearchParams(rawEmpty);
    assert.strictEqual(paramsEmpty.get('utm_content'), 'promo_inline');

    // Fallback to 'unknown' only if neither ctaLocation nor base.utm_content exists
    const referrerNoContent = formatPlayStoreReferrer(null, {});
    const rawNoContent = decodeURIComponent(referrerNoContent.slice('referrer='.length));
    const paramsNoContent = new URLSearchParams(rawNoContent);
    assert.strictEqual(paramsNoContent.get('utm_content'), 'unknown');
  });

  test('encodes individual component values with special characters safely', () => {
    const referrer = formatPlayStoreReferrer('hero cta', {
      utm_source: 'twitter ads',
      utm_medium: 'paid social',
      utm_campaign: 'spring&fall=2026',
      utm_term: 'pkm & notes'
    });
    const rawReferrer = decodeURIComponent(referrer.slice('referrer='.length));
    const searchParams = new URLSearchParams(rawReferrer);
    assert.strictEqual(searchParams.get('utm_source'), 'twitter ads');
    assert.strictEqual(searchParams.get('utm_medium'), 'paid social');
    assert.strictEqual(searchParams.get('utm_campaign'), 'spring&fall=2026');
    assert.strictEqual(searchParams.get('utm_term'), 'pkm & notes');
    assert.strictEqual(searchParams.get('utm_content'), 'hero cta');
  });
});

describe('getUtmParams & Fail-Safe Defaults', () => {
  test('returns default UTM parameters when running outside browser or no UTMs present', () => {
    const params = getUtmParams();
    assert.strictEqual(params.utm_source, 'capsidian_landing_page');
    assert.strictEqual(params.utm_medium, 'web');
    assert.strictEqual(params.utm_campaign, 'direct');
  });
});

describe('Play Store Link Enrichment', () => {
  test('runs safely when document is undefined (Node environment)', () => {
    assert.doesNotThrow(() => {
      enrichPlayStoreLinks();
    });
  });

  test('enriches anchors matching play.google.com in a simulated DOM', () => {
    const mockAnchor = {
      href: 'https://play.google.com/store/apps/details?id=com.devindie.keepsidian',
      getAttribute(attr) {
        if (attr === 'data-track-cta') return 'hero';
        return null;
      }
    };

    globalThis.document = {
      querySelectorAll(selector) {
        if (selector === 'a[href*="play.google.com"]') {
          return [mockAnchor];
        }
        return [];
      }
    };

    try {
      enrichPlayStoreLinks();
      assert.ok(mockAnchor.href.includes('referrer=utm_source%3Dcapsidian_landing_page'));
      assert.ok(mockAnchor.href.includes('utm_content%3Dhero'));
    } finally {
      delete globalThis.document;
    }
  });
});

describe('Apple App Store Campaign Attribution & Store Detection', () => {
  test('detectStorePlatform resolves from explicit platform or URL', () => {
    assert.strictEqual(detectStorePlatform('https://apps.apple.com/app/id6810911436'), 'ios');
    assert.strictEqual(detectStorePlatform('https://itunes.apple.com/app/id6810911436'), 'ios');
    assert.strictEqual(detectStorePlatform('https://play.google.com/store/apps/details?id=com.devindie.keepsidian'), 'android');
    assert.strictEqual(detectStorePlatform('https://example.com', 'ios'), 'ios');
    assert.strictEqual(detectStorePlatform('https://example.com', 'ANDROID'), 'android');
    assert.strictEqual(detectStorePlatform('https://example.com'), 'unknown');
  });

  test('formatAppStoreCampaignParams generates ct and mt=8 without pt when token is empty', () => {
    const query = formatAppStoreCampaignParams('hero', {
      utm_source: 'twitter',
      utm_medium: 'social',
      utm_campaign: 'ios_launch'
    }, '');
    const params = new URLSearchParams(query);
    assert.strictEqual(params.get('pt'), null);
    assert.strictEqual(params.get('ct'), 'twitter_ios_launch_hero');
    assert.strictEqual(params.get('mt'), '8');
  });

  test('formatAppStoreCampaignParams includes pt when providerToken is provided and normalizes aliases', () => {
    const query = formatAppStoreCampaignParams('nav', {
      utm_source: 'capsidian_landing_page',
      utm_campaign: 'direct'
    }, '123456789');
    const params = new URLSearchParams(query);
    assert.strictEqual(params.get('pt'), '123456789');
    assert.strictEqual(params.get('ct'), 'web_direct_navbar');
    assert.strictEqual(params.get('mt'), '8');
  });

  test('formatAppStoreCampaignParams sanitizes special chars and enforces 30-char ct limit', () => {
    const query = formatAppStoreCampaignParams('bottom_cta', {
      utm_source: 'reddit community ads!',
      utm_campaign: 'super_long_campaign_name_2026_release'
    });
    const params = new URLSearchParams(query);
    const ct = params.get('ct');
    assert.ok(ct.length <= 30, `Expected ct length <= 30, got ${ct.length}`);
    assert.match(ct, /^[a-zA-Z0-9._-]+$/);
  });

  test('enrichAppStoreLinks runs safely in Node and enriches/updates idempotently', () => {
    assert.doesNotThrow(() => enrichAppStoreLinks());

    const mockIosAnchor = {
      _href: 'https://apps.apple.com/app/capsidian-quick-vault-notes/id6810911436',
      get href() { return this._href; },
      set href(val) { this._href = val; },
      getAttribute(attr) {
        if (attr === 'data-track-cta') return 'hero';
        if (attr === 'href') return this._href;
        return null;
      }
    };

    globalThis.document = {
      querySelectorAll(selector) {
        if (selector === 'a[href*="apps.apple.com"]') return [mockIosAnchor];
        return [];
      }
    };

    try {
      enrichAppStoreLinks('998877');
      assert.strictEqual(
        mockIosAnchor.href,
        'https://apps.apple.com/app/capsidian-quick-vault-notes/id6810911436?pt=998877&ct=web_direct_hero&mt=8'
      );

      // Idempotent second call
      enrichAppStoreLinks('998877');
      assert.strictEqual((mockIosAnchor.href.match(/ct=/g) || []).length, 1);
      assert.strictEqual((mockIosAnchor.href.match(/mt=8/g) || []).length, 1);
    } finally {
      delete globalThis.document;
    }
  });

  test('enrichStoreLinks enriches both Google Play and App Store anchors', () => {
    const mockAndroid = {
      href: 'https://play.google.com/store/apps/details?id=com.devindie.keepsidian',
      getAttribute(attr) {
        if (attr === 'data-track-cta') return 'hero';
        return null;
      }
    };
    const mockIos = {
      href: 'https://apps.apple.com/app/apple-store/id6810911436',
      getAttribute(attr) {
        if (attr === 'data-track-cta') return 'bottom';
        return null;
      }
    };

    globalThis.document = {
      querySelectorAll(selector) {
        if (selector === 'a[href*="play.google.com"]') return [mockAndroid];
        if (selector === 'a[href*="apps.apple.com"]') return [mockIos];
        return [];
      }
    };

    try {
      enrichStoreLinks();
      assert.ok(mockAndroid.href.includes('referrer=utm_source%3Dcapsidian_landing_page'));
      assert.ok(mockIos.href.includes('pt=129433154&ct=web_direct_bottom_cta&mt=8'));
    } finally {
      delete globalThis.document;
    }
  });
});

describe('Firebase Configuration & Core Module', () => {
  test('exports valid firebaseConfig matching keepsidian project', () => {
    assert.strictEqual(firebaseConfig.projectId, 'keepsidian');
    assert.strictEqual(firebaseConfig.appId, '1:930753968628:web:3b239d69a0198964e461a1');
    assert.strictEqual(firebaseConfig.measurementId, 'G-0H1YXBPJ8L');
    assert.strictEqual(firebaseConfig.authDomain, 'keepsidian.firebaseapp.com');
  });

  test('initAnalytics resolves safely in Node environment without throwing', async () => {
    await assert.doesNotReject(async () => {
      await initAnalytics();
    });
  });
});

describe('Event Logging & Taxonomy Adherence', () => {
  let loggedEvents = [];
  let unsubscribe = null;

  test.beforeEach(() => {
    loggedEvents = [];
    unsubscribe = addAnalyticsListener((name, params) => {
      loggedEvents.push({ name, params });
    });
  });

  test.afterEach(() => {
    if (unsubscribe) {
      unsubscribe();
      unsubscribe = null;
    }
    resetLoggerForTesting();
    setAnalyticsInstance(null);
    setDebugMode(false);
  });

  test('trackPageView logs page_view event adhering strictly to taxonomy', () => {
    trackPageView({
      page_title: 'Capsidian - Capture with Speed',
      page_location: 'https://capsidian.com/?utm_source=twitter&utm_medium=social&utm_campaign=launch',
      utm_source: 'twitter',
      utm_medium: 'social',
      utm_campaign: 'launch'
    });

    assert.strictEqual(loggedEvents.length, 1);
    const event = loggedEvents[0];
    assert.strictEqual(event.name, 'page_view');
    assert.deepStrictEqual(event.params, {
      page_title: 'Capsidian - Capture with Speed',
      page_location: 'https://capsidian.com/?utm_source=twitter&utm_medium=social&utm_campaign=launch',
      utm_source: 'twitter',
      utm_medium: 'social',
      utm_campaign: 'launch'
    });
  });

  test('trackPageView defaults page_title and page_location safely in Node and injects default UTMs', () => {
    trackPageView();

    assert.strictEqual(loggedEvents.length, 1);
    const event = loggedEvents[0];
    assert.strictEqual(event.name, 'page_view');
    assert.strictEqual(typeof event.params.page_title, 'string');
    assert.strictEqual(typeof event.params.page_location, 'string');
    assert.strictEqual(event.params.utm_source, 'capsidian_landing_page');
    assert.strictEqual(event.params.utm_medium, 'web');
    assert.strictEqual(event.params.utm_campaign, 'direct');
  });

  test('trackClickInstall logs click_install event and automatically injects campaign parameters and platform', () => {
    const destUrl = 'https://play.google.com/store/apps/details?id=com.devindie.keepsidian&referrer=...';
    trackClickInstall('hero', destUrl);

    assert.strictEqual(loggedEvents.length, 1);
    const event = loggedEvents[0];
    assert.strictEqual(event.name, 'click_install');
    assert.deepStrictEqual(event.params, {
      cta_location: 'hero',
      platform: 'android',
      dest_url: destUrl,
      utm_source: 'capsidian_landing_page',
      utm_campaign: 'direct',
      utm_medium: 'web',
      utm_content: 'hero'
    });
  });

  test('trackClickInstall detects ios platform from App Store URL or explicit parameter', () => {
    const iosUrl = 'https://apps.apple.com/app/capsidian-quick-vault-notes/id6810911436?ct=web_direct_hero&mt=8';
    trackClickInstall('hero', iosUrl);
    trackClickInstall('navbar', 'https://custom.link', 'ios');

    assert.strictEqual(loggedEvents.length, 2);
    assert.strictEqual(loggedEvents[0].params.platform, 'ios');
    assert.strictEqual(loggedEvents[0].params.cta_location, 'hero');
    assert.strictEqual(loggedEvents[1].params.platform, 'ios');
    assert.strictEqual(loggedEvents[1].params.cta_location, 'navbar');
  });

  test('trackScrollMilestone logs scroll_milestone with numeric depth_percentage', () => {
    trackScrollMilestone(25);
    trackScrollMilestone(50);
    trackScrollMilestone(75);
    trackScrollMilestone(90);

    assert.strictEqual(loggedEvents.length, 4);
    assert.deepStrictEqual(loggedEvents[0], {
      name: 'scroll_milestone',
      params: { depth_percentage: 25 }
    });
    assert.deepStrictEqual(loggedEvents[3], {
      name: 'scroll_milestone',
      params: { depth_percentage: 90 }
    });
  });

  test('trackSimulatorFeature logs simulator_select_feature with feature_id', () => {
    trackSimulatorFeature('append');
    trackSimulatorFeature('calendar');

    assert.strictEqual(loggedEvents.length, 2);
    assert.deepStrictEqual(loggedEvents[0], {
      name: 'simulator_select_feature',
      params: { feature_id: 'append' }
    });
    assert.deepStrictEqual(loggedEvents[1], {
      name: 'simulator_select_feature',
      params: { feature_id: 'calendar' }
    });
  });

  test('trackSimulatorStep logs simulator_step_navigate with feature_id and numeric step_index', () => {
    trackSimulatorStep('append', 0);
    trackSimulatorStep('calendar', 2);

    assert.strictEqual(loggedEvents.length, 2);
    assert.deepStrictEqual(loggedEvents[0], {
      name: 'simulator_step_navigate',
      params: { feature_id: 'append', step_index: 0 }
    });
    assert.deepStrictEqual(loggedEvents[1], {
      name: 'simulator_step_navigate',
      params: { feature_id: 'calendar', step_index: 2 }
    });
  });

  test('trackClickInstall normalizes cta_location aliases to spec taxonomy ("nav" -> "navbar", "bottom" -> "bottom_cta")', () => {
    trackClickInstall('nav', 'https://play.google.com/test');
    trackClickInstall('bottom', 'https://play.google.com/test');
    trackClickInstall('navbar', 'https://play.google.com/test');
    trackClickInstall('bottom_cta', 'https://play.google.com/test');

    assert.strictEqual(loggedEvents.length, 4);
    assert.strictEqual(loggedEvents[0].params.cta_location, 'navbar');
    assert.strictEqual(loggedEvents[0].params.utm_content, 'navbar');
    assert.strictEqual(loggedEvents[1].params.cta_location, 'bottom_cta');
    assert.strictEqual(loggedEvents[1].params.utm_content, 'bottom_cta');
    assert.strictEqual(loggedEvents[2].params.cta_location, 'navbar');
    assert.strictEqual(loggedEvents[2].params.utm_content, 'navbar');
    assert.strictEqual(loggedEvents[3].params.cta_location, 'bottom_cta');
    assert.strictEqual(loggedEvents[3].params.utm_content, 'bottom_cta');
  });

  test('trackFaqToggle logs faq_toggle with faq_question and valid action', () => {
    trackFaqToggle('Is Capsidian open-source?', 'expand');
    trackFaqToggle('Is Capsidian open-source?', 'collapse');
    trackFaqToggle('Is Capsidian open-source?', 'toggle');
    trackFaqToggle('Is Capsidian open-source?', 'open');
    trackFaqToggle('Is Capsidian open-source?', undefined);

    assert.strictEqual(loggedEvents.length, 5);
    assert.deepStrictEqual(loggedEvents[0], {
      name: 'faq_toggle',
      params: {
        faq_question: 'Is Capsidian open-source?',
        action: 'expand'
      }
    });
    assert.deepStrictEqual(loggedEvents[1], {
      name: 'faq_toggle',
      params: {
        faq_question: 'Is Capsidian open-source?',
        action: 'collapse'
      }
    });
    // Any truthy non-collapse or falsy value strictly normalizes to 'expand'
    assert.strictEqual(loggedEvents[2].params.action, 'expand');
    assert.strictEqual(loggedEvents[3].params.action, 'expand');
    assert.strictEqual(loggedEvents[4].params.action, 'expand');
  });

  test('trackOutboundClick logs outbound_click with link_url and link_text', () => {
    trackOutboundClick('https://github.com/devindie/capsidian', 'GitHub Repository');

    assert.strictEqual(loggedEvents.length, 1);
    assert.deepStrictEqual(loggedEvents[0], {
      name: 'outbound_click',
      params: {
        link_url: 'https://github.com/devindie/capsidian',
        link_text: 'GitHub Repository'
      }
    });
  });
});

describe('Ad-Blocker Resilience & Dev Diagnostics', () => {
  test.afterEach(() => {
    resetLoggerForTesting();
    setAnalyticsInstance(null);
    setDebugMode(false);
  });

  test('dispatches to Firebase logEvent when analyticsInstance is present', () => {
    const mockInstance = { app: { options: { appId: 'test-app' } } };
    setAnalyticsInstance(mockInstance);

    const calls = [];
    setLoggerForTesting((instance, name, params) => {
      calls.push({ instance, name, params });
    });

    trackSimulatorFeature('share_feature');

    assert.strictEqual(calls.length, 1);
    assert.strictEqual(calls[0].instance, mockInstance);
    assert.strictEqual(calls[0].name, 'simulator_select_feature');
    assert.deepStrictEqual(calls[0].params, { feature_id: 'share_feature' });
  });

  test('all event loggers catch SDK errors safely when Firebase logger throws (e.g. ad-blocker)', () => {
    const mockInstance = { app: {} };
    setAnalyticsInstance(mockInstance);

    setLoggerForTesting(() => {
      throw new Error('Blocked by client ad blocker');
    });

    assert.doesNotThrow(() => {
      trackPageView();
      trackClickInstall('hero', 'https://play.google.com/test');
      trackScrollMilestone(50);
      trackSimulatorFeature('ocr_multi_cap');
      trackSimulatorStep('ocr_multi_cap', 1);
      trackFaqToggle('How do I sync?', 'expand');
      trackOutboundClick('https://obsidian.md', 'Obsidian');
    });
  });

  test('logs warning to console in debug mode when an error occurs, without throwing', () => {
    setDebugMode(true);
    const mockInstance = { app: {} };
    setAnalyticsInstance(mockInstance);

    setLoggerForTesting(() => {
      throw new Error('Simulated network error');
    });

    const warnings = [];
    const logs = [];
    const originalWarn = console.warn;
    const originalLog = console.log;
    console.warn = (...args) => warnings.push(args);
    console.log = (...args) => logs.push(args);

    try {
      assert.doesNotThrow(() => {
        trackClickInstall('bottom', 'https://play.google.com');
      });
      assert.ok(warnings.length > 0);
      assert.ok(warnings[0].some(arg => String(arg).includes('click_install') || String(arg).includes('Simulated network error')));
      assert.ok(logs.length > 0);
    } finally {
      console.warn = originalWarn;
      console.log = originalLog;
    }
  });

  test('buffers events logged while analyticsInstance is null and flushes them on initialization', () => {
    setAnalyticsInstance(null);
    const mockInstance = { app: {} };
    const flushedCalls = [];

    setLoggerForTesting((instance, name, params) => {
      flushedCalls.push({ instance, name, params });
    });

    // Log events before analyticsInstance is set
    trackPageView({ page_title: 'Landing Page' });
    trackClickInstall('hero', 'https://play.google.com/test');

    // Verify events were buffered and not yet dispatched to logger
    assert.strictEqual(flushedCalls.length, 0);
    assert.strictEqual(getPendingEvents().length, 2);

    // Initialize analyticsInstance (simulating initAnalytics completing)
    setAnalyticsInstance(mockInstance);

    // Verify buffered events were flushed to the logger
    assert.strictEqual(flushedCalls.length, 2);
    assert.strictEqual(flushedCalls[0].name, 'page_view');
    assert.strictEqual(flushedCalls[1].name, 'click_install');
    assert.strictEqual(flushedCalls[0].instance, mockInstance);
    assert.strictEqual(getPendingEvents().length, 0);
  });

  test('trackSimulatorPlatform logs simulator_platform_switch with platform', () => {
    const received = [];
    const unsubscribe = addAnalyticsListener((name, params) => {
      received.push({ name, params });
    });
    try {
      trackSimulatorPlatform('ios');
      assert.strictEqual(received.length, 1);
      assert.strictEqual(received[0].name, 'simulator_platform_switch');
      assert.strictEqual(received[0].params.platform, 'ios');
    } finally {
      unsubscribe();
    }
  });

  test('trackSimulatorFlowComplete logs simulator_flow_complete with feature_id and platform', () => {
    const received = [];
    const unsubscribe = addAnalyticsListener((name, params) => {
      received.push({ name, params });
    });
    try {
      trackSimulatorFlowComplete('ocr', 'ios');
      assert.strictEqual(received.length, 1);
      assert.strictEqual(received[0].name, 'simulator_flow_complete');
      assert.strictEqual(received[0].params.feature_id, 'ocr');
      assert.strictEqual(received[0].params.platform, 'ios');
    } finally {
      unsubscribe();
    }
  });

  test('trackSupportSubmit and trackSupportError log correctly', () => {
    const received = [];
    const unsubscribe = addAnalyticsListener((name, params) => {
      received.push({ name, params });
    });
    try {
      trackSupportSubmit('sync_issues', 'ios');
      trackSupportError('validation', 'form_fields_invalid');
      assert.strictEqual(received.length, 2);
      assert.strictEqual(received[0].name, 'support_form_submit');
      assert.strictEqual(received[0].params.category, 'sync_issues');
      assert.strictEqual(received[0].params.platform, 'ios');

      assert.strictEqual(received[1].name, 'support_form_error');
      assert.strictEqual(received[1].params.error_type, 'validation');
      assert.strictEqual(received[1].params.details, 'form_fields_invalid');
    } finally {
      unsubscribe();
    }
  });
});


