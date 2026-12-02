import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  trackClickInstall,
  trackScrollMilestone,
  trackSimulatorFeature,
  trackSimulatorStep,
  trackFaqToggle,
  trackOutboundClick,
  addAnalyticsListener
} from '../src/analytics.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const mainJsPath = path.resolve(__dirname, '../src/main.js');
const mainJsSource = fs.readFileSync(mainJsPath, 'utf8');

describe('main.js Analytics Wiring Verification', () => {
  test('imports all required analytics functions from ./analytics.js', () => {
    const requiredImports = [
      'initAnalytics',
      'enrichStoreLinks',
      'trackPageView',
      'trackClickInstall',
      'trackScrollMilestone',
      'trackSimulatorFeature',
      'trackSimulatorStep',
      'trackFaqToggle',
      'trackOutboundClick'
    ];

    for (const fnName of requiredImports) {
      assert.ok(
        mainJsSource.includes(fnName),
        `main.js should import and reference ${fnName}`
      );
    }
  });

  test('initializes analytics, enriches links, and tracks page view at startup', () => {
    assert.match(mainJsSource, /initAnalytics\s*\(\s*\)/);
    assert.match(mainJsSource, /enrichStoreLinks\s*\(\s*\)/);
    assert.match(mainJsSource, /trackPageView\s*\(\s*\)/);
  });

  test('wires CTA click tracking on [data-track-cta] with data-track-platform', () => {
    assert.match(mainJsSource, /data-track-cta/);
    assert.match(mainJsSource, /data-track-platform/);
    assert.match(mainJsSource, /trackClickInstall\s*\(/);
  });

  test('wires outbound link tracking on a[data-track-outbound]', () => {
    assert.match(mainJsSource, /data-track-outbound/);
    assert.match(mainJsSource, /trackOutboundClick\s*\(/);
  });

  test('configures scroll milestone sentinels for 25%, 50%, 75%, and 90%', () => {
    assert.match(mainJsSource, /trackScrollMilestone\s*\(/);
    assert.ok(mainJsSource.includes('25') && mainJsSource.includes('50') && mainJsSource.includes('75') && mainJsSource.includes('90'));
  });

  test('wires simulator feature and step tracking', () => {
    assert.match(mainJsSource, /trackSimulatorFeature\s*\(/);
    assert.match(mainJsSource, /trackSimulatorStep\s*\(/);
  });

  test('wires FAQ accordion expand and collapse tracking', () => {
    assert.match(mainJsSource, /trackFaqToggle\s*\(/);
    assert.ok(mainJsSource.includes("'expand'") && mainJsSource.includes("'collapse'"));
  });

  test('simulates UI interaction event logging end-to-end', () => {
    const events = [];
    const unsubscribe = addAnalyticsListener((name, params) => {
      events.push({ name, params });
    });

    try {
      // 1. CTAs (Android & iOS)
      trackClickInstall('hero', 'https://play.google.com/store/apps/details?id=com.devindie.keepsidian', 'android');
      trackClickInstall('hero', 'https://apps.apple.com/app/capsidian-quick-vault-notes/id6810911436', 'ios');
      // 2. Outbound
      trackOutboundClick('https://obsidian.md', 'obsidian');
      // 3. Scroll milestones
      [25, 50, 75, 90].forEach(p => trackScrollMilestone(p));
      // 4. Simulator feature and step
      trackSimulatorFeature('ocr');
      trackSimulatorStep('ocr', 1);
      // 5. FAQ
      trackFaqToggle('Is Capsidian safe for my vault?', 'expand');

      assert.strictEqual(events.length, 10);
      assert.strictEqual(events[0].name, 'click_install');
      assert.strictEqual(events[0].params.platform, 'android');
      assert.strictEqual(events[1].name, 'click_install');
      assert.strictEqual(events[1].params.platform, 'ios');
      assert.strictEqual(events[2].name, 'outbound_click');
      assert.strictEqual(events[3].name, 'scroll_milestone');
      assert.strictEqual(events[4].name, 'scroll_milestone');
      assert.strictEqual(events[5].name, 'scroll_milestone');
      assert.strictEqual(events[6].name, 'scroll_milestone');
      assert.strictEqual(events[7].name, 'simulator_select_feature');
      assert.strictEqual(events[8].name, 'simulator_step_navigate');
      assert.strictEqual(events[9].name, 'faq_toggle');
    } finally {
      unsubscribe();
    }
  });
});
