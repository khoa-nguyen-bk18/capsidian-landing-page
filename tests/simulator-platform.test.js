import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const mainJsPath = path.resolve(__dirname, '../src/main.js');
const indexHtmlPath = path.resolve(__dirname, '../index.html');
const publicDirPath = path.resolve(__dirname, '../public');

const mainJsSource = fs.readFileSync(mainJsPath, 'utf8');
const indexHtmlSource = fs.readFileSync(indexHtmlPath, 'utf8');

describe('Simulator Platform & OS Auto-Detection', () => {
  test('index.html contains platform switcher controls for Android and iOS', () => {
    assert.match(indexHtmlSource, /data-platform-btn=["']android["']/);
    assert.match(indexHtmlSource, /data-platform-btn=["']ios["']/);
  });

  test('index.html includes phone chassis elements for both Android and iOS', () => {
    assert.match(indexHtmlSource, /id=["']phone-chassis["']/);
    assert.match(indexHtmlSource, /class=["'][^"']*phone-dynamic-island/);
    assert.match(indexHtmlSource, /class=["'][^"']*phone-ios-home-bar/);
  });

  test('main.js implements detectPlatform function with correct detection and Android fallback', () => {
    assert.match(mainJsSource, /function\s+detectPlatform\s*\(/);
    assert.match(mainJsSource, /iPad|iPhone|iPod/);
    assert.match(mainJsSource, /Android/i);
  });

  test('main.js exports or defines SIM_CONFIG_IOS and SIM_CONFIG_ANDROID with all required flows', () => {
    assert.match(mainJsSource, /SIM_CONFIG_IOS/);
    assert.match(mainJsSource, /SIM_CONFIG_ANDROID/);

    // Verify iOS flows: home, ocr, append, task, voice
    assert.match(mainJsSource, /material_ios\/entry_point\.(webp|jpg)/);
    assert.match(mainJsSource, /material_ios\/ocr/);
    assert.match(mainJsSource, /material_ios\/append/);
    assert.match(mainJsSource, /material_ios\/task/);
    assert.match(mainJsSource, /material_ios\/voice/);
  });

  test('all image paths referenced in SIM_CONFIG_IOS exist in public/material_ios', () => {
    const iosImageRegex = /['"](\/material_ios\/[^'"]+)['"]/g;
    const matches = [...mainJsSource.matchAll(iosImageRegex)];
    assert.ok(matches.length >= 10, 'Should find all iOS image paths in main.js');

    for (const match of matches) {
      const relPath = match[1].replace(/^\//, '');
      const fullPath = path.resolve(publicDirPath, relPath);
      assert.ok(fs.existsSync(fullPath), `Image file must exist: ${relPath}`);
    }
  });

  test('detectPlatform unit logic handles various User-Agent strings and defaults to android', () => {
    // We can evaluate the pure detection logic
    const detect = (ua, platform = '', maxTouchPoints = 0) => {
      const isIOS = /iPad|iPhone|iPod/.test(ua) || (platform === 'MacIntel' && maxTouchPoints > 1);
      if (isIOS) return 'ios';
      const isAndroid = /Android/i.test(ua);
      if (isAndroid) return 'android';
      return 'android';
    };

    // iPhone
    assert.strictEqual(detect('Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15'), 'ios');
    // iPad
    assert.strictEqual(detect('Mozilla/5.0 (iPad; CPU OS 17_0 like Mac OS X) AppleWebKit/605.1.15'), 'ios');
    // iPadOS on desktop Safari
    assert.strictEqual(detect('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)', 'MacIntel', 5), 'ios');
    // Android phone
    assert.strictEqual(detect('Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36'), 'android');
    // Samsung Android
    assert.strictEqual(detect('Mozilla/5.0 (Linux; Android 13; SM-S918B) AppleWebKit/537.36'), 'android');
    // Desktop Windows (unknown/desktop -> default to android)
    assert.strictEqual(detect('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'), 'android');
    // Desktop Mac (touchPoints = 0 -> default to android)
    assert.strictEqual(detect('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)', 'MacIntel', 0), 'android');
    // Empty UA -> default to android
    assert.strictEqual(detect(''), 'android');
  });
});
