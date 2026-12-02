import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  escapeHtml,
  parseFrontmatter,
  renderMarkdown,
  extractFaqItems,
  extractHowToSteps,
  stripMarkdown,
} from './lib/markdown.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const CONTENT_DIR = path.join(ROOT_DIR, 'content', 'blog');
const BLOG_OUT_DIR = path.join(ROOT_DIR, 'blog');
const PUBLIC_DIR = path.join(ROOT_DIR, 'public');

const SITE_URL = 'https://capsidian.com';
const PLAY_STORE_URL = 'https://play.google.com/store/apps/details?id=com.devindie.keepsidian';
const APP_STORE_URL = 'https://apps.apple.com/app/apple-store/id6810911436';

function renderNavbar(activePath = '/blog') {
  const isBlog = activePath === '/blog' || activePath.startsWith('/blog/');
  return `    <!-- ═══ Navigation ═══ -->
    <nav id="navbar">
        <div class="container nav-container">
            <a href="/" class="logo" aria-label="Capsidian Home">
                <img class="logo-icon" src="/src/assets/main-icon.webp" alt="Capsidian logo" width="34" height="34">
                <span>Capsidian</span>
            </a>
            <div class="nav-links">
                <a href="/#simulator" class="nav-link">Simulator</a>
                <a href="/#sync-automation" class="nav-link">Automation</a>
                <a href="/#trust" class="nav-link">Local-First</a>
                <a href="/#faq" class="nav-link">FAQ</a>
                <a href="/blog" class="nav-link${isBlog ? ' nav-link-active' : ''}">Blog</a>
                <a href="/vi" class="nav-link" hreflang="vi" lang="vi" title="Phiên bản Tiếng Việt">VI</a>
                <div class="nav-download-dropdown" data-download-dropdown>
                    <button type="button" class="btn btn-primary btn-sm nav-download-trigger" aria-haspopup="menu" aria-expanded="false">
                        <svg class="btn-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
                        <span>Download</span>
                        <svg class="nav-download-chevron" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="6 9 12 15 18 9"/></svg>
                    </button>
                    <div class="nav-download-menu" role="menu" aria-label="Download Capsidian">
                        <a href="${APP_STORE_URL}" target="_blank" rel="noopener" class="nav-download-item" role="menuitem" data-track-cta="navbar" data-track-platform="ios">
                            <svg class="btn-icon" width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.81-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M15.97 6.42c.67-.82 1.13-1.96.99-3.1-.98.04-2.16.66-2.86 1.48-.61.71-1.14 1.87-.99 2.98 1.1.08 2.21-.56 2.86-1.36z"/></svg>
                            <span>App Store (iOS)</span>
                        </a>
                        <a href="${PLAY_STORE_URL}" target="_blank" rel="noopener" class="nav-download-item" role="menuitem" data-track-cta="navbar" data-track-platform="android">
                            <svg class="btn-icon" width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><polygon points="5 3 19 12 5 21 5 3"/></svg>
                            <span>Google Play (Android)</span>
                        </a>
                    </div>
                </div>
            </div>
        </div>
    </nav>`;
}

function renderFooter() {
  return `    <!-- ═══ FOOTER ═══ -->
    <footer>
        <div class="container footer-container">
            <div class="footer-grid">
                <div class="footer-brand">
                    <a href="/" class="logo" aria-label="Capsidian Home">
                        <img class="logo-icon" src="/src/assets/main-icon.webp" alt="Capsidian logo" width="34" height="34" loading="lazy" decoding="async">
                        <span>Capsidian</span>
                    </a>
                    <p class="footer-brand-desc">The local-first mobile companion for your second brain. Capture faster. Think bigger.</p>
                </div>
                <div class="footer-col">
                    <h3 class="footer-col-title">Guides &amp; Product</h3>
                    <ul class="footer-links-list">
                        <li><a href="/blog" class="footer-link">Blog &amp; Guides</a></li>
                        <li><a href="/blog/obsidian-quick-capture-mobile" class="footer-link">Quick Capture Guide</a></li>
                        <li><a href="/blog/fleeting-notes-alternative-obsidian" class="footer-link">Fleeting Notes Alternative</a></li>
                        <li><a href="/blog/obsidian-home-screen-widget" class="footer-link">Home Screen Widgets</a></li>
                    </ul>
                </div>
                <div class="footer-col">
                    <h3 class="footer-col-title">Community &amp; Legal</h3>
                    <ul class="footer-links-list">
                        <li><a href="/support" class="footer-link">Support</a></li>
                        <li><a href="https://t.me/capsidian" target="_blank" rel="noopener noreferrer" class="footer-link" data-track-outbound="telegram">Telegram Channel</a></li>
                        <li><a href="/terms" class="footer-link">Terms of Service</a></li>
                        <li><a href="/privacy" class="footer-link">Privacy Policy</a></li>
                        <li><a href="/vi" class="footer-link" hreflang="vi" lang="vi">Tiếng Việt</a></li>
                    </ul>
                </div>
            </div>
            <div class="footer-bottom">
                <p>&copy; 2026 Capsidian. Built by Obsidian fans, for Obsidian fans. Not affiliated with <a href="https://obsidian.md" target="_blank" rel="noopener noreferrer" data-track-outbound="obsidian">Obsidian.md</a>.</p>
            </div>
        </div>
    </footer>`;
}

function formatDateDisplay(isoDate) {
  const date = new Date(`${isoDate}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) return isoDate;
  return date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  });
}

function extractH1(markdown, fallback) {
  const match = markdown.match(/^#\s+(.*)$/m);
  return match ? stripMarkdown(match[1].trim()) : fallback;
}

function countWords(markdown) {
  return stripMarkdown(markdown).split(/\s+/).filter(Boolean).length;
}

function buildArticleJsonLd(article, faqs, howToSteps) {
  const canonical = `${SITE_URL}${article.targetUrl}`;
  const graph = [
    {
      '@type': 'BlogPosting',
      '@id': `${canonical}#article`,
      headline: article.h1,
      name: article.metaTitle,
      description: article.metaDescription,
      datePublished: `${article.publishDate}T00:00:00Z`,
      dateModified: `${article.publishDate}T00:00:00Z`,
      wordCount: article.wordCount,
      inLanguage: article.lang === 'vi' ? 'vi-VN' : 'en-US',
      mainEntityOfPage: {
        '@type': 'WebPage',
        '@id': canonical,
      },
      image: [`${SITE_URL}${article.heroImage}`, `${SITE_URL}/og-image.jpg`],
      keywords: [article.primaryKeyword, ...(article.secondaryKeywords || [])].join(', '),
      author: {
        '@type': 'Organization',
        name: 'Capsidian Team',
        url: SITE_URL,
      },
      publisher: {
        '@type': 'Organization',
        name: 'Capsidian',
        url: SITE_URL,
        logo: {
          '@type': 'ImageObject',
          url: `${SITE_URL}/og-image.jpg`,
        },
      },
    },
    {
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE_URL}/` },
        { '@type': 'ListItem', position: 2, name: 'Blog', item: `${SITE_URL}/blog` },
        { '@type': 'ListItem', position: 3, name: article.h1, item: canonical },
      ],
    },
  ];

  if (faqs.length > 0) {
    graph.push({
      '@type': 'FAQPage',
      mainEntity: faqs.map(item => ({
        '@type': 'Question',
        name: item.question,
        acceptedAnswer: {
          '@type': 'Answer',
          text: item.answer,
        },
      })),
    });
  }

  if (article.schemaType.includes('HowTo') && howToSteps.length > 0) {
    graph.push({
      '@type': 'HowTo',
      name: article.h1,
      description: article.metaDescription,
      totalTime: 'PT3M',
      step: howToSteps.map((step, idx) => ({
        '@type': 'HowToStep',
        position: idx + 1,
        name: step.name,
        text: step.text,
      })),
    });
  }

  return JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }, null, 2);
}

function renderArticleHtml(article, allArticles) {
  const canonical = `${SITE_URL}${article.targetUrl}`;
  const related = allArticles.filter(a => a.articleId !== article.articleId).slice(0, 2);
  const utmHomeUrl = `${SITE_URL}/?utm_source=blog&utm_medium=organic_search&utm_campaign=capsidian_seo&utm_content=${encodeURIComponent(article.articleId)}`;
  const jsonLd = buildArticleJsonLd(article, article.faqs, article.howToSteps);

  const tocDesktop = article.toc
    .map((item, idx) => {
      const num = String(idx + 1).padStart(2, '0');
      return `<a href="#${escapeHtml(item.id)}" class="blog-toc-link${idx === 0 ? ' active' : ''}"><span class="blog-toc-idx">${num}</span><span class="blog-toc-label">${escapeHtml(item.title)}</span></a>`;
    })
    .join('\n                        ');

  const tocMobile = article.toc
    .map((item, idx) => `<a href="#${escapeHtml(item.id)}" class="blog-mobile-chip${idx === 0 ? ' active' : ''}">${escapeHtml(item.title)}</a>`)
    .join('\n                    ');

  const relatedHtml = related
    .map(
      rel => `                        <a href="${escapeHtml(rel.targetUrl)}" class="blog-card blog-related-card">
                            <div class="blog-card-meta">
                                <span class="blog-badge">${escapeHtml(rel.category)}</span>
                                <span class="blog-reading-time">${escapeHtml(rel.readingTime)}</span>
                            </div>
                            <h3 class="blog-card-title">${escapeHtml(rel.h1)}</h3>
                            <p class="blog-card-excerpt">${escapeHtml(rel.excerpt)}</p>
                            <span class="blog-card-cta">Read guide &rarr;</span>
                        </a>`
    )
    .join('\n');

  return `<!DOCTYPE html>
<html lang="${article.lang === 'vi' ? 'vi' : 'en'}" data-article-id="${escapeHtml(article.articleId)}" data-article-slug="${escapeHtml(article.slug)}">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>${escapeHtml(article.metaTitle)}</title>
    <meta name="description" content="${escapeHtml(article.metaDescription)}">
    <meta name="theme-color" content="#FAF9F6">
    <meta name="apple-itunes-app" content="app-id=6810911436">
    <link rel="canonical" href="${escapeHtml(canonical)}">
    <link rel="alternate" type="application/rss+xml" title="Capsidian Blog RSS" href="${SITE_URL}/rss.xml">

    <!-- Open Graph -->
    <meta property="og:type" content="article">
    <meta property="og:url" content="${escapeHtml(canonical)}">
    <meta property="og:site_name" content="Capsidian">
    <meta property="og:locale" content="${article.lang === 'vi' ? 'vi_VN' : 'en_US'}">
    <meta property="og:title" content="${escapeHtml(article.metaTitle)}">
    <meta property="og:description" content="${escapeHtml(article.metaDescription)}">
    <meta property="og:image" content="${SITE_URL}/og-image.jpg">
    <meta property="og:image:alt" content="${escapeHtml(article.heroImageAlt)}">
    <meta property="article:published_time" content="${escapeHtml(article.publishDate)}T00:00:00Z">
    <meta property="article:modified_time" content="${escapeHtml(article.publishDate)}T00:00:00Z">

    <!-- Twitter -->
    <meta name="twitter:card" content="summary_large_image">
    <meta name="twitter:title" content="${escapeHtml(article.metaTitle)}">
    <meta name="twitter:description" content="${escapeHtml(article.metaDescription)}">
    <meta name="twitter:image" content="${SITE_URL}/og-image.jpg">

    <link rel="icon" type="image/svg+xml" href="/favicon.svg">
    <link rel="ai-catalog" type="application/ai-catalog+json" href="/.well-known/ai-catalog.json">
    <link rel="preload" href="/src/assets/outfit-latin.woff2" as="font" type="font/woff2" crossorigin>
    <link rel="preload" href="/src/assets/inter-latin.woff2" as="font" type="font/woff2" crossorigin>

    <script type="application/ld+json">
${jsonLd}
    </script>
</head>
<body class="blog-page">

${renderNavbar(article.targetUrl)}

    <main id="main-content" class="blog-main">
        <div class="container">
            <div class="blog-top-bar">
                <nav class="blog-breadcrumbs" aria-label="Breadcrumb">
                    <a href="/">Home</a>
                    <span aria-hidden="true">/</span>
                    <a href="/blog">Blog</a>
                    <span aria-hidden="true">/</span>
                    <span aria-current="page">${escapeHtml(article.category)}</span>
                </nav>
                <a href="${escapeHtml(utmHomeUrl)}" class="blog-back-home">Explore Capsidian 3.0.0 &rarr;</a>
            </div>

            <!-- Mobile Sticky Horizontal TOC -->
            <div class="blog-mobile-bar" aria-label="Article sections">
                <div class="blog-mobile-chips">
                    ${tocMobile}
                </div>
            </div>

            <div class="blog-layout">
                <!-- Desktop Sticky TOC Sidebar -->
                <aside class="blog-sidebar" aria-label="Table of contents">
                    <div class="blog-sidebar-card">
                        <div class="blog-sidebar-title">On This Page</div>
                        <nav class="blog-toc-nav">
                        ${tocDesktop}
                        </nav>
                    </div>
                    <div class="blog-sidebar-cta">
                        <div class="blog-sidebar-cta-title">Capture in &lt;1 Second</div>
                        <p>100% local-first mobile companion for Obsidian on iOS &amp; Android.</p>
                        <div class="blog-sidebar-cta-actions">
                            <a href="${APP_STORE_URL}" target="_blank" rel="noopener" class="btn btn-primary btn-sm" data-track-cta="blog_sidebar_${escapeHtml(article.articleId)}" data-track-platform="ios">App Store (iOS)</a>
                            <a href="${PLAY_STORE_URL}" target="_blank" rel="noopener" class="btn btn-ghost btn-sm" data-track-cta="blog_sidebar_${escapeHtml(article.articleId)}" data-track-platform="android">Google Play</a>
                        </div>
                    </div>
                </aside>

                <!-- Main Article Column -->
                <article class="blog-article-column">
                    <header class="blog-article-header">
                        <div class="blog-article-badges">
                            <span class="eyebrow"><span class="status-indicator" aria-hidden="true"></span>${escapeHtml(article.category)}</span>
                            <span class="blog-platform-pill">iOS &amp; Android &middot; Capsidian 3.0.0</span>
                        </div>
                        <h1 class="blog-article-title">${escapeHtml(article.h1)}</h1>
                        <div class="blog-article-meta">
                            <span>Published <time datetime="${escapeHtml(article.publishDate)}">${escapeHtml(formatDateDisplay(article.publishDate))}</time></span>
                            <span aria-hidden="true">&middot;</span>
                            <span>${escapeHtml(article.readingTime)}</span>
                            <span aria-hidden="true">&middot;</span>
                            <span>${article.wordCount.toLocaleString('en-US')} words</span>
                        </div>
                    </header>

                    <div class="blog-prose">
${article.html}
                    </div>

                    <!-- Dual-Platform Conversion CTA Box -->
                    <section class="blog-cta-box" aria-label="Download Capsidian 3.0.0">
                        <div class="blog-cta-copy">
                            <h2>Try Capsidian 3.0.0 Free on iOS &amp; Android</h2>
                            <p>Sub-second quick capture, unlimited on-device OCR, lock-screen voice memos, Reading View, and 4 interactive Home Screen widgets. No account required.</p>
                        </div>
                        <div class="hero-actions">
                            <a href="${PLAY_STORE_URL}" target="_blank" rel="noopener" class="btn btn-primary" data-track-cta="blog_${escapeHtml(article.articleId)}" data-track-platform="android">
                                <svg class="btn-icon" width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><polygon points="5 3 19 12 5 21 5 3"/></svg>
                                <span>Get it on Google Play</span>
                            </a>
                            <a href="${APP_STORE_URL}" target="_blank" rel="noopener" class="btn btn-primary btn-apple" data-track-cta="blog_${escapeHtml(article.articleId)}" data-track-platform="ios">
                                <svg class="btn-icon" width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.81-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M15.97 6.42c.67-.82 1.13-1.96.99-3.1-.98.04-2.16.66-2.86 1.48-.61.71-1.14 1.87-.99 2.98 1.1.08 2.21-.56 2.86-1.36z"/></svg>
                                <span>Download on App Store</span>
                            </a>
                        </div>
                    </section>

                    <!-- Related Guides -->
                    <section class="blog-related-section" aria-label="Related guides">
                        <h2 class="blog-related-heading">Continue Reading</h2>
                        <div class="blog-related-grid">
${relatedHtml}
                        </div>
                    </section>
                </article>
            </div>
        </div>
    </main>

    <button id="back-to-top" class="back-to-top-btn" aria-label="Back to top">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="18 15 12 9 6 15"/></svg>
    </button>

${renderFooter()}

    <script type="module" src="/src/blog.js"></script>
</body>
</html>`;
}

function renderBlogIndexHtml(articles) {
  const canonical = `${SITE_URL}/blog`;
  const title = 'Capsidian Blog — Obsidian Mobile Capture & Widget Guides';
  const description =
    'Practical guides on Obsidian mobile quick capture, local-first Fleeting Notes alternatives, interactive home screen widgets, OCR, and background sync.';

  const jsonLd = JSON.stringify(
    {
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'Blog',
          '@id': `${canonical}#blog`,
          name: 'Capsidian Blog',
          description,
          url: canonical,
          publisher: {
            '@type': 'Organization',
            name: 'Capsidian',
            url: SITE_URL,
          },
        },
        {
          '@type': 'ItemList',
          itemListElement: articles.map((a, idx) => ({
            '@type': 'ListItem',
            position: idx + 1,
            url: `${SITE_URL}${a.targetUrl}`,
            name: a.h1,
          })),
        },
        {
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE_URL}/` },
            { '@type': 'ListItem', position: 2, name: 'Blog', item: canonical },
          ],
        },
      ],
    },
    null,
    2
  );

  const cardsHtml = articles
    .map(
      article => `                <a href="${escapeHtml(article.targetUrl)}" class="blog-card">
                    <div class="blog-card-thumb">
                        <img src="${escapeHtml(article.heroImage)}" alt="${escapeHtml(article.heroImageAlt)}" width="720" height="1565" loading="lazy" decoding="async">
                    </div>
                    <div class="blog-card-body">
                        <div class="blog-card-meta">
                            <span class="blog-badge">${escapeHtml(article.category)}</span>
                            <span class="blog-reading-time">${escapeHtml(article.readingTime)}</span>
                        </div>
                        <h2 class="blog-card-title">${escapeHtml(article.h1)}</h2>
                        <p class="blog-card-excerpt">${escapeHtml(article.excerpt)}</p>
                        <div class="blog-card-footer">
                            <time datetime="${escapeHtml(article.publishDate)}">${escapeHtml(formatDateDisplay(article.publishDate))}</time>
                            <span class="blog-card-cta">Read guide &rarr;</span>
                        </div>
                    </div>
                </a>`
    )
    .join('\n');

  return `<!DOCTYPE html>
<html lang="en" data-article-id="blog_index" data-article-slug="blog">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>${escapeHtml(title)}</title>
    <meta name="description" content="${escapeHtml(description)}">
    <meta name="theme-color" content="#FAF9F6">
    <meta name="apple-itunes-app" content="app-id=6810911436">
    <link rel="canonical" href="${escapeHtml(canonical)}">
    <link rel="alternate" type="application/rss+xml" title="Capsidian Blog RSS" href="${SITE_URL}/rss.xml">

    <!-- Open Graph -->
    <meta property="og:type" content="website">
    <meta property="og:url" content="${escapeHtml(canonical)}">
    <meta property="og:site_name" content="Capsidian">
    <meta property="og:locale" content="en_US">
    <meta property="og:title" content="${escapeHtml(title)}">
    <meta property="og:description" content="${escapeHtml(description)}">
    <meta property="og:image" content="${SITE_URL}/og-image.jpg">

    <!-- Twitter -->
    <meta name="twitter:card" content="summary_large_image">
    <meta name="twitter:title" content="${escapeHtml(title)}">
    <meta name="twitter:description" content="${escapeHtml(description)}">
    <meta name="twitter:image" content="${SITE_URL}/og-image.jpg">

    <link rel="icon" type="image/svg+xml" href="/favicon.svg">
    <link rel="ai-catalog" type="application/ai-catalog+json" href="/.well-known/ai-catalog.json">
    <link rel="preload" href="/src/assets/outfit-latin.woff2" as="font" type="font/woff2" crossorigin>
    <link rel="preload" href="/src/assets/inter-latin.woff2" as="font" type="font/woff2" crossorigin>

    <script type="application/ld+json">
${jsonLd}
    </script>
</head>
<body class="blog-page blog-index-page">

${renderNavbar('/blog')}

    <main id="main-content" class="blog-main">
        <section class="blog-hub-hero" aria-label="Capsidian Blog introduction">
            <div class="container">
                <span class="eyebrow"><span class="status-indicator" aria-hidden="true"></span>Obsidian Mobile Guides</span>
                <h1 class="blog-hub-title">Capture Faster. <span class="text-accent">Think Local-First.</span></h1>
                <p class="blog-hub-subtitle">
                    Practical workflows, tool comparisons, and widget setup guides for Obsidian users on iOS and Android.
                </p>
            </div>
        </section>

        <section class="blog-hub-list" aria-label="Published articles">
            <div class="container">
                <div class="blog-card-grid">
${cardsHtml}
                </div>
            </div>
        </section>

        <section class="cta-section blog-hub-cta" aria-label="Download call to action">
            <div class="container cta-content">
                <h2 class="section-title">Ready for sub-second <span class="text-accent">Obsidian capture?</span></h2>
                <p class="section-subtitle">Free on iOS and Android. Zero accounts, 100% local-first Markdown.</p>
                <div class="hero-actions">
                    <a href="${PLAY_STORE_URL}" target="_blank" rel="noopener" class="btn btn-primary" data-track-cta="blog_hub" data-track-platform="android">
                        <svg class="btn-icon" width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><polygon points="5 3 19 12 5 21 5 3"/></svg>
                        <span>Get it on Google Play</span>
                    </a>
                    <a href="${APP_STORE_URL}" target="_blank" rel="noopener" class="btn btn-primary btn-apple" data-track-cta="blog_hub" data-track-platform="ios">
                        <svg class="btn-icon" width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.81-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M15.97 6.42c.67-.82 1.13-1.96.99-3.1-.98.04-2.16.66-2.86 1.48-.61.71-1.14 1.87-.99 2.98 1.1.08 2.21-.56 2.86-1.36z"/></svg>
                        <span>Download on App Store</span>
                    </a>
                </div>
            </div>
        </section>
    </main>

${renderFooter()}

    <script type="module" src="/src/blog.js"></script>
</body>
</html>`;
}

function renderRssXml(articles) {
  const latestDate = articles
    .map(a => a.publishDate)
    .sort()
    .reverse()[0] || '2026-12-01';
  const pubDate = new Date(`${latestDate}T00:00:00Z`).toUTCString();

  const items = articles
    .map(article => {
      const link = `${SITE_URL}${article.targetUrl}`;
      const itemDate = new Date(`${article.publishDate}T00:00:00Z`).toUTCString();
      return `    <item>
      <title>${escapeHtml(article.h1)}</title>
      <link>${escapeHtml(link)}</link>
      <guid isPermaLink="true">${escapeHtml(link)}</guid>
      <pubDate>${itemDate}</pubDate>
      <description>${escapeHtml(article.metaDescription)}</description>
      <category>${escapeHtml(article.category)}</category>
    </item>`;
    })
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>Capsidian Blog — Obsidian Mobile Guides</title>
    <link>${SITE_URL}/blog</link>
    <description>Practical guides on Obsidian mobile quick capture, local-first alternatives, and interactive home screen widgets for iOS and Android.</description>
    <language>en-us</language>
    <lastBuildDate>${pubDate}</lastBuildDate>
    <atom:link href="${SITE_URL}/rss.xml" rel="self" type="application/rss+xml"/>
${items}
  </channel>
</rss>
`;
}

function renderSitemapXml(articles) {
  const latestDate = articles
    .map(a => a.publishDate)
    .sort()
    .reverse()[0] || '2026-12-01';

  const articleEntries = articles
    .map(
      article => `  <url>
    <loc>${SITE_URL}${escapeHtml(article.targetUrl)}</loc>
    <lastmod>${escapeHtml(article.publishDate)}</lastmod>
    <changefreq>monthly</changefreq>
    <priority>0.9</priority>
  </url>`
    )
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
  <url>
    <loc>${SITE_URL}/</loc>
    <lastmod>${latestDate}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>1.0</priority>
    <xhtml:link rel="alternate" hreflang="en" href="${SITE_URL}/"/>
    <xhtml:link rel="alternate" hreflang="vi" href="${SITE_URL}/vi"/>
    <xhtml:link rel="alternate" hreflang="x-default" href="${SITE_URL}/"/>
  </url>
  <url>
    <loc>${SITE_URL}/vi</loc>
    <lastmod>${latestDate}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.95</priority>
    <xhtml:link rel="alternate" hreflang="en" href="${SITE_URL}/"/>
    <xhtml:link rel="alternate" hreflang="vi" href="${SITE_URL}/vi"/>
    <xhtml:link rel="alternate" hreflang="x-default" href="${SITE_URL}/"/>
  </url>
  <url>
    <loc>${SITE_URL}/blog</loc>
    <lastmod>${latestDate}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.9</priority>
  </url>
${articleEntries}
  <url>
    <loc>${SITE_URL}/support</loc>
    <lastmod>2026-10-26</lastmod>
    <changefreq>monthly</changefreq>
    <priority>0.8</priority>
  </url>
  <url>
    <loc>${SITE_URL}/privacy</loc>
    <lastmod>2026-10-26</lastmod>
    <changefreq>monthly</changefreq>
    <priority>0.5</priority>
  </url>
  <url>
    <loc>${SITE_URL}/terms</loc>
    <lastmod>2026-10-26</lastmod>
    <changefreq>monthly</changefreq>
    <priority>0.5</priority>
  </url>
</urlset>
`;
}

function generate() {
  if (!fs.existsSync(CONTENT_DIR)) {
    throw new Error(`Missing content directory: ${CONTENT_DIR}`);
  }

  fs.mkdirSync(BLOG_OUT_DIR, { recursive: true });
  fs.mkdirSync(PUBLIC_DIR, { recursive: true });

  const files = fs
    .readdirSync(CONTENT_DIR)
    .filter(f => f.endsWith('.md'))
    .sort();

  const articles = files.map(file => {
    const raw = fs.readFileSync(path.join(CONTENT_DIR, file), 'utf8');
    const { data, content } = parseFrontmatter(raw);
    const targetUrl = data.target_url || `/blog/${file.replace(/^\d+-/, '').replace(/\.md$/, '')}`;
    const slug = targetUrl.replace(/^\/blog\//, '');
    const h1 = extractH1(content, data.meta_title || slug);
    const { html, toc } = renderMarkdown(content);
    const faqs = extractFaqItems(content);
    const howToSteps = extractHowToSteps(content);

    return {
      file,
      slug,
      targetUrl,
      articleId: data.article_id || slug,
      kwId: data.kw_id || '',
      lang: data.lang === 'vi' ? 'vi' : 'en',
      primaryKeyword: data.primary_keyword || '',
      secondaryKeywords: Array.isArray(data.secondary_keywords) ? data.secondary_keywords : [],
      metaTitle: data.meta_title || h1,
      metaDescription: data.meta_description || '',
      schemaType: data.schema_type || 'Article',
      publishDate: data.publish_date || '2026-12-01',
      category: data.category || 'Guide',
      readingTime: data.reading_time || '5 min read',
      heroImage: data.hero_image || '/blog/images/quick-capture-3.webp',
      heroImageAlt: data.hero_image_alt || h1,
      excerpt: data.excerpt || data.meta_description || '',
      h1,
      wordCount: countWords(content),
      html,
      toc,
      faqs,
      howToSteps,
    };
  });

  // Write individual article HTML files
  for (const article of articles) {
    const outPath = path.join(BLOG_OUT_DIR, `${article.slug}.html`);
    fs.writeFileSync(outPath, renderArticleHtml(article, articles), 'utf8');
  }

  // Write blog index hub
  fs.writeFileSync(path.join(ROOT_DIR, 'blog.html'), renderBlogIndexHtml(articles), 'utf8');

  // Write RSS & Sitemap
  fs.writeFileSync(path.join(PUBLIC_DIR, 'rss.xml'), renderRssXml(articles), 'utf8');
  fs.writeFileSync(path.join(PUBLIC_DIR, 'sitemap.xml'), renderSitemapXml(articles), 'utf8');

  console.log(`Generated ${articles.length} blog articles, blog.html, public/rss.xml, and public/sitemap.xml`);
}

generate();
