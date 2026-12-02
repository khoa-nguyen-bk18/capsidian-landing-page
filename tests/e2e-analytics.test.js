import { test, describe, before, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import {
  initAnalytics,
  getUtmParams,
  parseUtmParams,
  formatPlayStoreReferrer,
  formatAppStoreCampaignParams,
  enrichPlayStoreLinks,
  enrichAppStoreLinks,
  enrichStoreLinks,
  logAnalyticsEvent,
  trackPageView,
  trackClickInstall,
  trackScrollMilestone,
  trackSimulatorFeature,
  trackSimulatorStep,
  trackFaqToggle,
  trackOutboundClick,
  addAnalyticsListener,
  setAnalyticsInstance,
  getPendingEvents,
  clearPendingEvents,
  flushPendingEvents,
  setLoggerForTesting,
  resetLoggerForTesting,
  DEFAULT_UTM_PARAMS
} from '../src/analytics.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');
const distDir = path.resolve(rootDir, 'dist');
const distHtmlPath = path.resolve(distDir, 'index.html');
const distAssetsDir = path.resolve(distDir, 'assets');

describe('E2E Analytics & Conversion Tracking Verification', () => {
  let originalWindow;
  let originalDocument;
  let originalSessionStorage;

  before(() => {
    // Ensure fresh production build exists
    execSync('npm run build', { cwd: rootDir, stdio: 'pipe' });
  });

  beforeEach(() => {
    originalWindow = globalThis.window;
    originalDocument = globalThis.document;
    originalSessionStorage = globalThis.sessionStorage;
  });

  afterEach(() => {
    resetLoggerForTesting();
    setAnalyticsInstance(null);
    clearPendingEvents();

    if (originalWindow !== undefined) {
      globalThis.window = originalWindow;
    } else {
      delete globalThis.window;
    }

    if (originalDocument !== undefined) {
      globalThis.document = originalDocument;
    } else {
      delete globalThis.document;
    }

    if (originalSessionStorage !== undefined) {
      globalThis.sessionStorage = originalSessionStorage;
    } else {
      delete globalThis.sessionStorage;
    }
  });

  describe('1. Production Build & Bundled Assets Integrity', () => {
    test('dist/index.html is generated and non-empty', () => {
      assert.ok(fs.existsSync(distHtmlPath), 'dist/index.html must exist after build');
      const html = fs.readFileSync(distHtmlPath, 'utf8');
      assert.ok(html.length > 5000, 'dist/index.html should have substantial content');
      assert.match(html, /<!DOCTYPE html>/i);
    });

    test('dist/assets contains compiled JS and CSS bundles', () => {
      assert.ok(fs.existsSync(distAssetsDir), 'dist/assets directory must exist');
      const files = fs.readdirSync(distAssetsDir);
      const jsFiles = files.filter(f => f.endsWith('.js'));
      const cssFiles = files.filter(f => f.endsWith('.css'));

      assert.ok(jsFiles.length >= 1, 'At least one compiled JS bundle should exist');
      assert.ok(cssFiles.length >= 1, 'At least one compiled CSS stylesheet should exist');
    });

    test('production JS bundle contains measurement ID, package, and event taxonomy', () => {
      const files = fs.readdirSync(distAssetsDir);
      const jsFiles = files.filter(f => f.endsWith('.js'));
      let combinedJs = '';
      for (const jsFile of jsFiles) {
        combinedJs += fs.readFileSync(path.join(distAssetsDir, jsFile), 'utf8') + '\n';
      }

      // Verify Firebase Web App configuration strings
      assert.ok(combinedJs.includes('G-0H1YXBPJ8L'), 'JS bundle must include Measurement ID G-0H1YXBPJ8L');
      assert.ok(combinedJs.includes('keepsidian'), 'JS bundle must include Firebase project ID keepsidian');

      // Verify core event taxonomy tokens
      assert.ok(combinedJs.includes('page_view'), 'JS bundle must include page_view event');
      assert.ok(combinedJs.includes('click_install'), 'JS bundle must include click_install event');
      assert.ok(combinedJs.includes('scroll_milestone'), 'JS bundle must include scroll_milestone event');
      assert.ok(combinedJs.includes('simulator_select_feature'), 'JS bundle must include simulator_select_feature event');
      assert.ok(combinedJs.includes('simulator_step_navigate'), 'JS bundle must include simulator_step_navigate event');
      assert.ok(combinedJs.includes('faq_toggle'), 'JS bundle must include faq_toggle event');
      assert.ok(combinedJs.includes('outbound_click'), 'JS bundle must include outbound_click event');
    });
  });

  describe('2. DOM Markup Tracking Attributes in dist/index.html', () => {
    let distHtml = '';

    before(() => {
      distHtml = fs.readFileSync(distHtmlPath, 'utf8');
    });

    test('no longer contains iOS Coming Soon or In Review placeholders and includes Smart App Banner', () => {
      assert.doesNotMatch(distHtml, /btn-apple-coming-soon/i);
      assert.doesNotMatch(distHtml, /Coming Soon/i);
      assert.doesNotMatch(distHtml, /In Review/i);
      assert.match(distHtml, /<meta[^>]*name=["']apple-itunes-app["'][^>]*content=["']app-id=6810911436["'][^>]*>/i);
    });

    test('navbar CTAs include both Google Play (android) and App Store (ios) with data-track-cta="navbar"', () => {
      const navTags = distHtml.match(/<a[^>]*data-track-cta=["']navbar["'][^>]*>/gi) || [];
      assert.strictEqual(navTags.length, 2, 'Navbar must contain 2 tracked store CTAs (iOS and Android)');

      const androidNav = navTags.find(tag => /play\.google\.com/i.test(tag));
      const iosNav = navTags.find(tag => /apps\.apple\.com/i.test(tag));

      assert.ok(androidNav, 'Navbar Android CTA must exist');
      assert.match(androidNav, /com\.devindie\.keepsidian/);
      assert.match(androidNav, /data-track-platform=["']android["']/);
      assert.match(androidNav, /target=["']_blank["']/);
      assert.match(androidNav, /rel=["'][^"']*noopener[^"']*["']/);

      assert.ok(iosNav, 'Navbar iOS CTA must exist');
      assert.match(iosNav, /id6810911436/);
      assert.match(iosNav, /data-track-platform=["']ios["']/);
      assert.match(iosNav, /target=["']_blank["']/);
      assert.match(iosNav, /rel=["'][^"']*noopener[^"']*["']/);
    });

    test('hero CTAs include both Google Play (android) and App Store (ios) with data-track-cta="hero"', () => {
      const heroTags = distHtml.match(/<a[^>]*data-track-cta=["']hero["'][^>]*>/gi) || [];
      assert.strictEqual(heroTags.length, 2, 'Hero must contain 2 tracked store CTAs (Android and iOS)');

      const androidHero = heroTags.find(tag => /play\.google\.com/i.test(tag));
      const iosHero = heroTags.find(tag => /apps\.apple\.com/i.test(tag));

      assert.ok(androidHero, 'Hero Android CTA must exist');
      assert.match(androidHero, /com\.devindie\.keepsidian/);
      assert.match(androidHero, /data-track-platform=["']android["']/);
      assert.match(androidHero, /target=["']_blank["']/);
      assert.match(androidHero, /rel=["'][^"']*noopener[^"']*["']/);

      assert.ok(iosHero, 'Hero iOS CTA must exist');
      assert.match(iosHero, /id6810911436/);
      assert.match(iosHero, /data-track-platform=["']ios["']/);
      assert.match(iosHero, /target=["']_blank["']/);
      assert.match(iosHero, /rel=["'][^"']*noopener[^"']*["']/);
    });

    test('bottom CTAs include both Google Play (android) and App Store (ios) with data-track-cta="bottom_cta"', () => {
      const bottomTags = distHtml.match(/<a[^>]*data-track-cta=["']bottom_cta["'][^>]*>/gi) || [];
      assert.strictEqual(bottomTags.length, 2, 'Bottom CTA must contain 2 tracked store CTAs (Android and iOS)');

      const androidBottom = bottomTags.find(tag => /play\.google\.com/i.test(tag));
      const iosBottom = bottomTags.find(tag => /apps\.apple\.com/i.test(tag));

      assert.ok(androidBottom, 'Bottom Android CTA must exist');
      assert.match(androidBottom, /com\.devindie\.keepsidian/);
      assert.match(androidBottom, /data-track-platform=["']android["']/);
      assert.match(androidBottom, /target=["']_blank["']/);
      assert.match(androidBottom, /rel=["'][^"']*noopener[^"']*["']/);

      assert.ok(iosBottom, 'Bottom iOS CTA must exist');
      assert.match(iosBottom, /id6810911436/);
      assert.match(iosBottom, /data-track-platform=["']ios["']/);
      assert.match(iosBottom, /target=["']_blank["']/);
      assert.match(iosBottom, /rel=["'][^"']*noopener[^"']*["']/);
    });

    test('outbound link contains data-track-outbound="obsidian" and points to obsidian.md', () => {
      const outboundMatch = distHtml.match(/<a[^>]*data-track-outbound=["']obsidian["'][^>]*>/i);
      assert.ok(outboundMatch, 'Outbound link with data-track-outbound="obsidian" must exist');
      assert.match(outboundMatch[0], /obsidian\.md/);
      assert.match(outboundMatch[0], /target=["']_blank["']/);
      assert.match(outboundMatch[0], /rel=["'][^"']*noopener[^"']*["']/);
    });

    test('outbound link contains data-track-outbound="telegram" and points to t.me/capsidian', () => {
      const telegramMatch = distHtml.match(/<a[^>]*data-track-outbound=["']telegram["'][^>]*>/i);
      assert.ok(telegramMatch, 'Outbound link with data-track-outbound="telegram" must exist in landing page');
      assert.match(telegramMatch[0], /t\.me\/capsidian/);
      assert.match(telegramMatch[0], /target=["']_blank["']/);
      assert.match(telegramMatch[0], /rel=["'][^"']*noopener[^"']*["']/);
    });

    test('support.html contains telegram link with data-track-outbound="telegram"', () => {
      const supportHtmlPath = path.resolve(rootDir, 'support.html');
      const supportHtml = fs.readFileSync(supportHtmlPath, 'utf8');
      const telegramSupportMatch = supportHtml.match(/<a[^>]*data-track-outbound=["']telegram["'][^>]*>/i);
      assert.ok(telegramSupportMatch, 'Telegram link with data-track-outbound="telegram" must exist in support.html');
      assert.match(telegramSupportMatch[0], /t\.me\/capsidian/);
      assert.match(telegramSupportMatch[0], /target=["']_blank["']/);
      assert.match(telegramSupportMatch[0], /rel=["'][^"']*noopener[^"']*["']/);
    });
  });

  describe('3. Dynamic Link Referrer Enrichment with Inbound Campaign UTMs', () => {
    test('enriches Google Play links with UTMs parsed from inbound query string', () => {
      const storageMap = new Map();
      const mockSessionStorage = {
        getItem: (k) => storageMap.get(k) || null,
        setItem: (k, v) => storageMap.set(k, String(v)),
        removeItem: (k) => storageMap.delete(k),
        clear: () => storageMap.clear()
      };

      const mockNavAnchor = {
        _href: 'https://play.google.com/store/apps/details?id=com.devindie.keepsidian',
        get href() { return this._href; },
        set href(val) { this._href = val; },
        getAttribute(attr) {
          if (attr === 'data-track-cta') return 'navbar';
          if (attr === 'href') return this._href;
          return null;
        }
      };

      const mockHeroAnchor = {
        _href: 'https://play.google.com/store/apps/details?id=com.devindie.keepsidian',
        get href() { return this._href; },
        set href(val) { this._href = val; },
        getAttribute(attr) {
          if (attr === 'data-track-cta') return 'hero';
          if (attr === 'href') return this._href;
          return null;
        }
      };

      const mockBottomAnchor = {
        _href: 'https://play.google.com/store/apps/details?id=com.devindie.keepsidian',
        get href() { return this._href; },
        set href(val) { this._href = val; },
        getAttribute(attr) {
          if (attr === 'data-track-cta') return 'bottom_cta';
          if (attr === 'href') return this._href;
          return null;
        }
      };

      globalThis.sessionStorage = mockSessionStorage;
      globalThis.window = {
        location: {
          search: '?utm_source=twitter&utm_medium=social&utm_campaign=launch',
          href: 'https://capsidian.com/?utm_source=twitter&utm_medium=social&utm_campaign=launch',
          hostname: 'capsidian.com'
        },
        sessionStorage: mockSessionStorage
      };

      globalThis.document = {
        querySelectorAll(selector) {
          if (selector === 'a[href*="play.google.com"]') {
            return [mockNavAnchor, mockHeroAnchor, mockBottomAnchor];
          }
          return [];
        }
      };

      enrichPlayStoreLinks();

      // Verify hero link matches exact expected URL
      const expectedHero = 'https://play.google.com/store/apps/details?id=com.devindie.keepsidian&referrer=utm_source%3Dtwitter%26utm_medium%3Dsocial%26utm_campaign%3Dlaunch%26utm_content%3Dhero';
      assert.strictEqual(mockHeroAnchor.href, expectedHero);

      // Verify nav and bottom links
      const expectedNav = 'https://play.google.com/store/apps/details?id=com.devindie.keepsidian&referrer=utm_source%3Dtwitter%26utm_medium%3Dsocial%26utm_campaign%3Dlaunch%26utm_content%3Dnavbar';
      assert.strictEqual(mockNavAnchor.href, expectedNav);

      const expectedBottom = 'https://play.google.com/store/apps/details?id=com.devindie.keepsidian&referrer=utm_source%3Dtwitter%26utm_medium%3Dsocial%26utm_campaign%3Dlaunch%26utm_content%3Dbottom_cta';
      assert.strictEqual(mockBottomAnchor.href, expectedBottom);

      // Verify sessionStorage cached UTM parameters
      const cached = JSON.parse(mockSessionStorage.getItem('capsidian_utm_data'));
      assert.strictEqual(cached.utm_source, 'twitter');
      assert.strictEqual(cached.utm_medium, 'social');
      assert.strictEqual(cached.utm_campaign, 'launch');
    });

    test('preserves cached UTMs across page interactions when window.location.search becomes empty', () => {
      const storageMap = new Map();
      storageMap.set('capsidian_utm_data', JSON.stringify({
        utm_source: 'reddit',
        utm_medium: 'community',
        utm_campaign: 'pkm_post'
      }));

      const mockSessionStorage = {
        getItem: (k) => storageMap.get(k) || null,
        setItem: (k, v) => storageMap.set(k, String(v)),
        removeItem: (k) => storageMap.delete(k),
        clear: () => storageMap.clear()
      };

      const mockAnchor = {
        _href: 'https://play.google.com/store/apps/details?id=com.devindie.keepsidian',
        get href() { return this._href; },
        set href(val) { this._href = val; },
        getAttribute(attr) {
          if (attr === 'data-track-cta') return 'hero';
          if (attr === 'href') return this._href;
          return null;
        }
      };

      globalThis.sessionStorage = mockSessionStorage;
      globalThis.window = {
        location: {
          search: '',
          href: 'https://capsidian.com/#features',
          hostname: 'capsidian.com'
        },
        sessionStorage: mockSessionStorage
      };

      globalThis.document = {
        querySelectorAll() {
          return [mockAnchor];
        }
      };

      enrichPlayStoreLinks();

      const expected = 'https://play.google.com/store/apps/details?id=com.devindie.keepsidian&referrer=utm_source%3Dreddit%26utm_medium%3Dcommunity%26utm_campaign%3Dpkm_post%26utm_content%3Dhero';
      assert.strictEqual(mockAnchor.href, expected);
    });
  });

  describe('4. Fallback Default Referrer Parameters & Idempotency', () => {
    test('enriches with default fallback referrer when no inbound UTMs are present', () => {
      const storageMap = new Map();
      const mockSessionStorage = {
        getItem: (k) => storageMap.get(k) || null,
        setItem: (k, v) => storageMap.set(k, String(v)),
        removeItem: (k) => storageMap.delete(k),
        clear: () => storageMap.clear()
      };

      const mockHeroAnchor = {
        _href: 'https://play.google.com/store/apps/details?id=com.devindie.keepsidian',
        get href() { return this._href; },
        set href(val) { this._href = val; },
        getAttribute(attr) {
          if (attr === 'data-track-cta') return 'hero';
          if (attr === 'href') return this._href;
          return null;
        }
      };

      globalThis.sessionStorage = mockSessionStorage;
      globalThis.window = {
        location: {
          search: '',
          href: 'https://capsidian.com/',
          hostname: 'capsidian.com'
        },
        sessionStorage: mockSessionStorage
      };

      globalThis.document = {
        querySelectorAll() {
          return [mockHeroAnchor];
        }
      };

      enrichPlayStoreLinks();

      const expectedFallback = 'https://play.google.com/store/apps/details?id=com.devindie.keepsidian&referrer=utm_source%3Dcapsidian_landing_page%26utm_medium%3Dweb%26utm_campaign%3Ddirect%26utm_content%3Dhero';
      assert.strictEqual(mockHeroAnchor.href, expectedFallback);
    });

    test('repeated calls to enrichPlayStoreLinks are idempotent and update without duplication', () => {
      const mockAnchor = {
        _href: 'https://play.google.com/store/apps/details?id=com.devindie.keepsidian',
        get href() { return this._href; },
        set href(val) { this._href = val; },
        getAttribute(attr) {
          if (attr === 'data-track-cta') return 'hero';
          if (attr === 'href') return this._href;
          return null;
        }
      };

      globalThis.document = {
        querySelectorAll() {
          return [mockAnchor];
        }
      };

      enrichPlayStoreLinks();
      const firstPass = mockAnchor.href;
      assert.ok(firstPass.includes('&referrer='));

      // Second call should replace the referrer parameter cleanly, not append a second &referrer=
      enrichPlayStoreLinks();
      const secondPass = mockAnchor.href;

      assert.strictEqual(secondPass, firstPass);
      const referrerOccurrences = (secondPass.match(/referrer=/g) || []).length;
      assert.strictEqual(referrerOccurrences, 1, 'There must be exactly one referrer parameter');
    });
  });

  describe('5. Event Logging & Pending Queue Draining Lifecycle', () => {
    test('buffers events prior to initialization and flushes FIFO upon ready', () => {
      setAnalyticsInstance(null);
      clearPendingEvents();
      resetLoggerForTesting();

      const dispatchedCalls = [];
      setLoggerForTesting((instance, name, params) => {
        dispatchedCalls.push({ instance, name, params });
      });

      // 1. Trigger full suite of events while uninitialized
      trackPageView({ page_title: 'Capsidian Landing Page' });
      trackClickInstall('hero', 'https://play.google.com/store/apps/details?id=com.devindie.keepsidian');
      trackScrollMilestone(25);
      trackSimulatorFeature('ocr_multi_cap');
      trackSimulatorStep('ocr_multi_cap', 1);
      trackFaqToggle('Does Capsidian require an account?', 'expand');
      trackOutboundClick('https://obsidian.md', 'Obsidian.md');

      // 2. Verify all 7 events are buffered and not yet delivered
      assert.strictEqual(dispatchedCalls.length, 0, 'No calls dispatched to logger while uninitialized');
      assert.strictEqual(getPendingEvents().length, 7, 'All 7 events buffered in queue');

      // 3. Simulate initialization completion
      const mockAnalyticsInstance = { appId: '1:930753968628:web:3b239d69a0198964e461a1' };
      setAnalyticsInstance(mockAnalyticsInstance);

      // 4. Verify queue is drained and all events dispatched in order
      assert.strictEqual(getPendingEvents().length, 0, 'Queue must be empty after flush');
      assert.strictEqual(dispatchedCalls.length, 7, 'All 7 buffered events must be delivered');

      const expectedEventOrder = [
        'page_view',
        'click_install',
        'scroll_milestone',
        'simulator_select_feature',
        'simulator_step_navigate',
        'faq_toggle',
        'outbound_click'
      ];

      for (let i = 0; i < expectedEventOrder.length; i++) {
        assert.strictEqual(dispatchedCalls[i].name, expectedEventOrder[i]);
        assert.strictEqual(dispatchedCalls[i].instance, mockAnalyticsInstance);
      }

      // Check specific payload assertions on flushed events
      assert.strictEqual(dispatchedCalls[0].params.page_title, 'Capsidian Landing Page');
      assert.strictEqual(dispatchedCalls[1].params.cta_location, 'hero');
      assert.strictEqual(dispatchedCalls[2].params.depth_percentage, 25);
      assert.strictEqual(dispatchedCalls[3].params.feature_id, 'ocr_multi_cap');
      assert.strictEqual(dispatchedCalls[4].params.step_index, 1);
      assert.strictEqual(dispatchedCalls[5].params.action, 'expand');
      assert.strictEqual(dispatchedCalls[6].params.link_text, 'Obsidian.md');

      // 5. Subsequent events log directly without queue buffering
      trackScrollMilestone(50);
      assert.strictEqual(dispatchedCalls.length, 8);
      assert.strictEqual(dispatchedCalls[7].name, 'scroll_milestone');
      assert.strictEqual(dispatchedCalls[7].params.depth_percentage, 50);
      assert.strictEqual(getPendingEvents().length, 0);
    });

    test('event listeners receive all dispatched events in real time', () => {
      const listenerLog = [];
      const unsubscribe = addAnalyticsListener((name, params) => {
        listenerLog.push({ name, params });
      });

      trackClickInstall('nav', 'https://play.google.com/test');
      trackFaqToggle('How do I sync?', 'collapse');

      assert.strictEqual(listenerLog.length, 2);
      assert.strictEqual(listenerLog[0].name, 'click_install');
      assert.strictEqual(listenerLog[0].params.cta_location, 'navbar');
      assert.strictEqual(listenerLog[1].name, 'faq_toggle');
      assert.strictEqual(listenerLog[1].params.action, 'collapse');

      unsubscribe();
      trackScrollMilestone(75);
      assert.strictEqual(listenerLog.length, 2, 'Unsubscribed listener must not receive further events');
    });

    test('ad-blocker error resilience: exceptions in logger do not break caller', () => {
      const mockInstance = { id: 'test' };
      setAnalyticsInstance(mockInstance);

      setLoggerForTesting(() => {
        throw new Error('ERR_BLOCKED_BY_CLIENT (Ad Blocker / Privacy Filter)');
      });

      assert.doesNotThrow(() => {
        trackPageView();
        trackClickInstall('bottom', 'https://play.google.com');
        trackScrollMilestone(90);
        trackSimulatorFeature('calendar');
        trackSimulatorStep('calendar', 0);
        trackFaqToggle('Question', 'expand');
        trackOutboundClick('https://example.com', 'Example');
      }, 'Analytics tracking must never throw even if underlying Firebase SDK fails');
    });
  });

  describe('6. Simulated End-to-End Visitor Conversion Journey', () => {
    test('visitor converts from marketing link through engagement to install click', () => {
      // Step A: Visitor lands from marketing campaign
      const campaignUrl = 'https://capsidian.com/?utm_source=twitter&utm_medium=social&utm_campaign=launch';
      const storageMap = new Map();
      const mockSessionStorage = {
        getItem: (k) => storageMap.get(k) || null,
        setItem: (k, v) => storageMap.set(k, String(v)),
        removeItem: (k) => storageMap.delete(k),
        clear: () => storageMap.clear()
      };

      globalThis.sessionStorage = mockSessionStorage;
      globalThis.window = {
        location: {
          search: '?utm_source=twitter&utm_medium=social&utm_campaign=launch',
          href: campaignUrl,
          hostname: 'capsidian.com'
        },
        sessionStorage: mockSessionStorage
      };

      const heroCtaAnchor = {
        _href: 'https://play.google.com/store/apps/details?id=com.devindie.keepsidian',
        get href() { return this._href; },
        set href(val) { this._href = val; },
        getAttribute(attr) {
          if (attr === 'data-track-cta') return 'hero';
          if (attr === 'href') return this._href;
          return null;
        }
      };

      globalThis.document = {
        title: "Capsidian | Obsidian's Ultimate Mobile Companion for Android",
        querySelectorAll(selector) {
          if (selector === 'a[href*="play.google.com"]') return [heroCtaAnchor];
          return [];
        }
      };

      const auditTrail = [];
      const unsubscribe = addAnalyticsListener((name, params) => {
        auditTrail.push({ name, params });
      });

      // Step B: Page loads, enriches CTAs, and logs page_view
      enrichPlayStoreLinks();
      const pvResult = trackPageView();

      assert.strictEqual(pvResult.params.utm_source, 'twitter');
      assert.strictEqual(pvResult.params.utm_medium, 'social');
      assert.strictEqual(pvResult.params.utm_campaign, 'launch');
      assert.strictEqual(
        heroCtaAnchor.href,
        'https://play.google.com/store/apps/details?id=com.devindie.keepsidian&referrer=utm_source%3Dtwitter%26utm_medium%3Dsocial%26utm_campaign%3Dlaunch%26utm_content%3Dhero'
      );

      // Step C: Visitor scrolls through content
      trackScrollMilestone(25);
      trackScrollMilestone(50);

      // Step D: Visitor interacts with interactive simulator
      trackSimulatorFeature('append');
      trackSimulatorStep('append', 1);

      // Step E: Visitor checks FAQ
      trackFaqToggle('Does Capsidian require an account?', 'expand');

      // Step F: Visitor clicks the enriched hero CTA button to install
      const clickResult = trackClickInstall('hero', heroCtaAnchor.href);

      assert.strictEqual(clickResult.params.cta_location, 'hero');
      assert.strictEqual(clickResult.params.dest_url, heroCtaAnchor.href);
      assert.strictEqual(clickResult.params.utm_source, 'twitter');
      assert.strictEqual(clickResult.params.utm_campaign, 'launch');
      assert.strictEqual(clickResult.params.utm_content, 'hero');

      // Verify the audit trail captured the full conversion funnel
      assert.strictEqual(auditTrail.length, 7);
      const funnelSteps = auditTrail.map(e => e.name);
      assert.deepStrictEqual(funnelSteps, [
        'page_view',
        'scroll_milestone',
        'scroll_milestone',
        'simulator_select_feature',
        'simulator_step_navigate',
        'faq_toggle',
        'click_install'
      ]);

      unsubscribe();
    });

    test('iOS visitor converts from marketing link through iOS simulator to App Store install click', () => {
      const campaignUrl = 'https://capsidian.com/?utm_source=twitter&utm_medium=social&utm_campaign=ios_launch';
      const storageMap = new Map();
      const mockSessionStorage = {
        getItem: (k) => storageMap.get(k) || null,
        setItem: (k, v) => storageMap.set(k, String(v)),
        removeItem: (k) => storageMap.delete(k),
        clear: () => storageMap.clear()
      };

      globalThis.sessionStorage = mockSessionStorage;
      globalThis.window = {
        location: {
          search: '?utm_source=twitter&utm_medium=social&utm_campaign=ios_launch',
          href: campaignUrl,
          hostname: 'capsidian.com'
        },
        sessionStorage: mockSessionStorage
      };

      const iosHeroAnchor = {
        _href: 'https://apps.apple.com/app/apple-store/id6810911436',
        get href() { return this._href; },
        set href(val) { this._href = val; },
        getAttribute(attr) {
          if (attr === 'data-track-cta') return 'hero';
          if (attr === 'data-track-platform') return 'ios';
          if (attr === 'href') return this._href;
          return null;
        }
      };

      globalThis.document = {
        title: "Capsidian | Obsidian's Ultimate Mobile Companion",
        querySelectorAll(selector) {
          if (selector === 'a[href*="apps.apple.com"]') return [iosHeroAnchor];
          return [];
        }
      };

      const auditTrail = [];
      const unsubscribe = addAnalyticsListener((name, params) => {
        auditTrail.push({ name, params });
      });

      enrichStoreLinks();
      const pvResult = trackPageView();
      assert.strictEqual(pvResult.params.utm_source, 'twitter');
      assert.strictEqual(pvResult.params.utm_campaign, 'ios_launch');
      assert.strictEqual(
        iosHeroAnchor.href,
        'https://apps.apple.com/app/apple-store/id6810911436?pt=129433154&ct=twitter_ios_launch_hero&mt=8'
      );

      trackSimulatorFeature('voice');
      trackSimulatorStep('voice', 1);
      const clickResult = trackClickInstall('hero', iosHeroAnchor.href, 'ios');

      assert.strictEqual(clickResult.params.platform, 'ios');
      assert.strictEqual(clickResult.params.cta_location, 'hero');
      assert.strictEqual(clickResult.params.dest_url, iosHeroAnchor.href);
      assert.strictEqual(clickResult.params.utm_campaign, 'ios_launch');

      assert.deepStrictEqual(
        auditTrail.map(e => e.name),
        ['page_view', 'simulator_select_feature', 'simulator_step_navigate', 'click_install']
      );

      unsubscribe();
    });
  });
});
