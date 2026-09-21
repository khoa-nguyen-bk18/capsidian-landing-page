import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import {
  parseUtmParams,
  formatPlayStoreReferrer,
  getUtmParams,
  enrichPlayStoreLinks,
  initAnalytics,
  firebaseConfig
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
