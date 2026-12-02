import { test, describe, before } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const DIST_DIR = path.join(ROOT_DIR, 'dist');

const ARTICLES = [
  {
    slug: 'obsidian-quick-capture-mobile',
    articleId: 'ART-01',
    expectHowTo: true,
  },
  {
    slug: 'fleeting-notes-alternative-obsidian',
    articleId: 'ART-02',
    expectHowTo: false,
  },
  {
    slug: 'obsidian-home-screen-widget',
    articleId: 'ART-03',
    expectHowTo: true,
  },
  {
    slug: 'second-brain-obsidian-mobile',
    articleId: 'ART-04',
    expectHowTo: true,
  },
  {
    slug: 'obsidian-ocr-mobile-guide',
    articleId: 'ART-05',
    expectHowTo: true,
  },
  {
    slug: 'obsidian-mobile-second-brain-tieng-viet',
    articleId: 'ART-06',
    expectHowTo: true,
    lang: 'vi',
  },
];

describe('Blog SEO, Schema & Build Integrity', () => {
  before(() => {
    if (!fs.existsSync(path.join(DIST_DIR, 'blog.html'))) {
      execSync('npm run build', { cwd: ROOT_DIR, stdio: 'pipe' });
    }
  });

  test('dist contains blog hub, all 3 article HTML pages, sitemap.xml, rss.xml, and 6 WebP images', () => {
    assert.ok(fs.existsSync(path.join(DIST_DIR, 'blog.html')), 'dist/blog.html must exist');
    assert.ok(fs.existsSync(path.join(DIST_DIR, 'sitemap.xml')), 'dist/sitemap.xml must exist');
    assert.ok(fs.existsSync(path.join(DIST_DIR, 'rss.xml')), 'dist/rss.xml must exist');

    for (const art of ARTICLES) {
      const filePath = path.join(DIST_DIR, 'blog', `${art.slug}.html`);
      assert.ok(fs.existsSync(filePath), `dist/blog/${art.slug}.html must exist`);
    }

    const images = [
      'quick-capture-3.webp',
      'reading-view-3.webp',
      'today-dashboard-3.webp',
      'capture-history-3.webp',
      'widgets-showcase-3.webp',
      'themes-sync-3.webp',
    ];
    for (const img of images) {
      const imgPath = path.join(DIST_DIR, 'blog', 'images', img);
      assert.ok(fs.existsSync(imgPath), `dist/blog/images/${img} must exist`);
      assert.ok(fs.statSync(imgPath).size > 5000, `${img} should be non-empty`);
    }
  });

  test('each blog article satisfies on-page SEO tags, canonical, OG/Twitter, and JSON-LD', () => {
    for (const art of ARTICLES) {
      const html = fs.readFileSync(path.join(DIST_DIR, 'blog', `${art.slug}.html`), 'utf8');

      // Single H1
      const h1Matches = html.match(/<h1\b/gi) || [];
      assert.strictEqual(h1Matches.length, 1, `${art.slug} must have exactly 1 <h1>`);

      // Title length
      const titleMatch = html.match(/<title>([^<]+)<\/title>/i);
      assert.ok(titleMatch, `${art.slug} must have <title>`);
      assert.ok(titleMatch[1].length >= 30 && titleMatch[1].length <= 65, `${art.slug} title length ${titleMatch[1].length} out of range`);

      // Meta description length
      const descMatch = html.match(/<meta name="description" content="([^"]+)"/i);
      assert.ok(descMatch, `${art.slug} must have meta description`);
      assert.ok(descMatch[1].length >= 110 && descMatch[1].length <= 160, `${art.slug} description length ${descMatch[1].length} out of range`);

      // Canonical & OG
      const expectedCanonical = `https://capsidian.com/blog/${art.slug}`;
      assert.ok(html.includes(`<link rel="canonical" href="${expectedCanonical}">`), `${art.slug} canonical mismatch`);
      assert.ok(html.includes('<meta property="og:type" content="article">'), `${art.slug} must have og:type=article`);
      assert.ok(html.includes('<meta name="twitter:card" content="summary_large_image">'), `${art.slug} must have twitter card`);

      // JSON-LD parsing & schema types
      const ldMatch = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/i);
      assert.ok(ldMatch, `${art.slug} must include JSON-LD`);
      const ld = JSON.parse(ldMatch[1]);
      const types = (ld['@graph'] || []).map(node => node['@type']);
      assert.ok(types.includes('BlogPosting'), `${art.slug} JSON-LD missing BlogPosting`);
      assert.ok(types.includes('BreadcrumbList'), `${art.slug} JSON-LD missing BreadcrumbList`);
      assert.ok(types.includes('FAQPage'), `${art.slug} JSON-LD missing FAQPage`);
      if (art.expectHowTo) {
        assert.ok(types.includes('HowTo'), `${art.slug} JSON-LD missing HowTo`);
      }

      // UTM attribution links
      assert.ok(
        html.includes(`utm_campaign=capsidian_seo&amp;utm_content=${art.articleId}`) ||
          html.includes(`utm_campaign=capsidian_seo&utm_content=${art.articleId}`),
        `${art.slug} must include UTM link for ${art.articleId}`
      );
    }
  });

  test('all images in built blog articles resolve in dist/ and have non-empty alt, width, height', () => {
    for (const art of ARTICLES) {
      const html = fs.readFileSync(path.join(DIST_DIR, 'blog', `${art.slug}.html`), 'utf8');
      const imgTags = [...html.matchAll(/<img\s+([^>]*src="\/blog\/images\/[^"]+"[^>]*)>/gi)];
      assert.ok(imgTags.length >= 2, `${art.slug} should include at least 2 blog images`);
      for (const match of imgTags) {
        const attrs = match[1];
        const srcMatch = attrs.match(/src="([^"]+)"/i);
        assert.ok(srcMatch, 'img must have src');
        const resolved = path.join(DIST_DIR, srcMatch[1].replace(/^\//, ''));
        assert.ok(fs.existsSync(resolved), `Missing image asset ${resolved}`);
        assert.match(attrs, /alt="[^"]{10,}"/i, 'img must have descriptive alt');
        assert.match(attrs, /width="\d+"/i, 'img must have width');
        assert.match(attrs, /height="\d+"/i, 'img must have height');
      }
    }
  });

  test('all internal /blog links resolve cleanly and homepage links to blog & guides', () => {
    const validRoutes = new Set(['/blog', ...ARTICLES.map(a => `/blog/${a.slug}`)]);
    const filesToCheck = [
      path.join(DIST_DIR, 'index.html'),
      path.join(DIST_DIR, 'blog.html'),
      ...ARTICLES.map(a => path.join(DIST_DIR, 'blog', `${a.slug}.html`)),
    ];

    for (const file of filesToCheck) {
      const html = fs.readFileSync(file, 'utf8');
      const matches = [...html.matchAll(/href="(\/blog(?:\/[a-z0-9-]+)?)"/gi)];
      for (const m of matches) {
        assert.ok(validRoutes.has(m[1]), `Broken internal blog link ${m[1]} in ${path.basename(file)}`);
      }
    }

    const indexHtml = fs.readFileSync(path.join(DIST_DIR, 'index.html'), 'utf8');
    assert.ok(indexHtml.includes('href="/blog"'), 'Homepage must link to /blog');
    for (const art of ARTICLES.slice(0, 3)) {
      assert.ok(indexHtml.includes(`href="/blog/${art.slug}"`), `Homepage must link to /blog/${art.slug}`);
    }
    assert.ok(indexHtml.includes('"SoftwareApplication"'), 'Homepage must include SoftwareApplication JSON-LD');
    assert.ok(indexHtml.includes('iOS 16.0+, Android 8.0+'), 'Homepage JSON-LD must declare iOS & Android');
    assert.ok(indexHtml.includes('hreflang="vi" href="https://capsidian.com/vi"'), 'Homepage must include hreflang="vi"');
  });

  test('Vietnamese landing page (/vi) satisfies lang, canonical, hreflang, and JSON-LD', () => {
    const viHtmlPath = path.join(DIST_DIR, 'vi.html');
    assert.ok(fs.existsSync(viHtmlPath), 'dist/vi.html must exist');
    const viHtml = fs.readFileSync(viHtmlPath, 'utf8');
    assert.ok(viHtml.includes('<html lang="vi">'), '/vi must have lang="vi"');
    assert.ok(viHtml.includes('Obsidian Vault của bạn'), '/vi must render Vietnamese H1');
    assert.ok(viHtml.includes('<link rel="canonical" href="https://capsidian.com/vi">'), '/vi canonical mismatch');
    assert.ok(viHtml.includes('hreflang="en" href="https://capsidian.com/"'), '/vi must include hreflang="en"');
    assert.ok(viHtml.includes('"inLanguage": "vi"'), '/vi JSON-LD must declare inLanguage: vi');
    assert.ok(viHtml.includes('data-track-cta="hero_vi"'), '/vi must include CTA tracking');

    const mainJs = fs.readFileSync(path.join(ROOT_DIR, 'src', 'main.js'), 'utf8');
    assert.ok(mainJs.includes('VI_SIM_OVERRIDES') && mainJs.includes('isViLocale'), 'src/main.js must localize simulator for /vi');

    const sitemap = fs.readFileSync(path.join(DIST_DIR, 'sitemap.xml'), 'utf8');
    assert.ok(sitemap.includes('https://capsidian.com/vi</loc>'), 'sitemap.xml missing /vi');
  });

  test('sitemap.xml and rss.xml include /blog and all 3 Wave 1 articles', () => {
    const sitemap = fs.readFileSync(path.join(DIST_DIR, 'sitemap.xml'), 'utf8');
    const rss = fs.readFileSync(path.join(DIST_DIR, 'rss.xml'), 'utf8');

    assert.ok(sitemap.includes('https://capsidian.com/blog</loc>'), 'sitemap.xml missing /blog');
    for (const art of ARTICLES) {
      const url = `https://capsidian.com/blog/${art.slug}`;
      assert.ok(sitemap.includes(`${url}</loc>`), `sitemap.xml missing ${url}`);
      assert.ok(rss.includes(`<link>${url}</link>`), `rss.xml missing ${url}`);
    }
  });
});
