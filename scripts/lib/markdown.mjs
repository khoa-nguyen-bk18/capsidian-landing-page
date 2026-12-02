/**
 * Lightweight zero-dependency Markdown & Frontmatter parser for Capsidian Blog SSG.
 */

const IMAGE_DIMENSIONS = {
  '/blog/images/quick-capture-3.webp': { width: 720, height: 1565 },
  '/blog/images/reading-view-3.webp': { width: 720, height: 1565 },
  '/blog/images/today-dashboard-3.webp': { width: 720, height: 1565 },
  '/blog/images/capture-history-3.webp': { width: 720, height: 1565 },
  '/blog/images/widgets-showcase-3.webp': { width: 720, height: 1565 },
  '/blog/images/themes-sync-3.webp': { width: 720, height: 1565 },
};

export function escapeHtml(str = '') {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function slugify(text = '') {
  return String(text)
    .toLowerCase()
    .replace(/[`*_~()[\]{}:;,.!?/\\'"“”‘’]+/g, ' ')
    .trim()
    .replace(/\s+/g, '-');
}

function unquoteYaml(val = '') {
  const trimmed = val.trim();
  if (
    (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'"))
  ) {
    return trimmed.slice(1, -1);
  }
  return trimmed;
}

/**
 * Parses YAML frontmatter supporting scalars, string arrays, and single-level nested maps.
 * @param {string} raw
 * @returns {{ data: Record<string, any>, content: string }}
 */
export function parseFrontmatter(raw) {
  const normalized = raw.replace(/\r\n/g, '\n');
  if (!normalized.startsWith('---\n')) {
    return { data: {}, content: normalized };
  }

  const endIdx = normalized.indexOf('\n---\n', 4);
  if (endIdx === -1) {
    return { data: {}, content: normalized };
  }

  const yamlBlock = normalized.slice(4, endIdx);
  const content = normalized.slice(endIdx + 5).trim();
  const lines = yamlBlock.split('\n');
  const data = {};

  let currentKey = null;
  let currentType = null;

  for (const rawLine of lines) {
    if (!rawLine.trim() || rawLine.trim().startsWith('#')) continue;

    const arrayMatch = rawLine.match(/^\s+-\s+(.*)$/);
    if (arrayMatch && currentKey) {
      if (currentType !== 'array') {
        data[currentKey] = [];
        currentType = 'array';
      }
      data[currentKey].push(unquoteYaml(arrayMatch[1]));
      continue;
    }

    const nestedMatch = rawLine.match(/^\s+([A-Za-z0-9_]+):\s*(.*)$/);
    if (nestedMatch && currentKey) {
      if (currentType !== 'object') {
        data[currentKey] = {};
        currentType = 'object';
      }
      const val = unquoteYaml(nestedMatch[2]);
      data[currentKey][nestedMatch[1]] = /^\d+(\.\d+)?$/.test(val) ? Number(val) : val;
      continue;
    }

    const topMatch = rawLine.match(/^([A-Za-z0-9_]+):\s*(.*)$/);
    if (topMatch) {
      currentKey = topMatch[1];
      const rawVal = topMatch[2].trim();
      if (!rawVal) {
        currentType = null;
        data[currentKey] = '';
      } else {
        currentType = 'scalar';
        data[currentKey] = unquoteYaml(rawVal);
      }
    }
  }

  return { data, content };
}

function getHostnameLabel(url) {
  try {
    const parsed = new URL(url);
    return parsed.hostname.replace(/^www\./, '');
  } catch {
    return 'external';
  }
}

export function renderInline(text = '') {
  const codeSpans = [];
  let working = String(text).replace(/`([^`]+)`/g, (_, code) => {
    const token = `@@CODE_${codeSpans.length}@@`;
    codeSpans.push(`<code>${escapeHtml(code)}</code>`);
    return token;
  });

  const links = [];
  working = working.replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_, label, href) => {
    const token = `@@LINK_${links.length}@@`;
    const cleanHref = href.trim();
    const isExternal = /^https?:\/\//i.test(cleanHref) && !cleanHref.startsWith('https://capsidian.com');
    const renderedLabel = renderInlineSimple(label);
    if (isExternal) {
      const host = escapeHtml(getHostnameLabel(cleanHref));
      links.push(
        `<a href="${escapeHtml(cleanHref)}" target="_blank" rel="noopener noreferrer" data-track-outbound="${host}">${renderedLabel}</a>`
      );
    } else {
      links.push(`<a href="${escapeHtml(cleanHref)}">${renderedLabel}</a>`);
    }
    return token;
  });

  working = renderInlineSimple(working);

  working = working.replace(/@@LINK_(\d+)@@/g, (_, idx) => links[Number(idx)] || '');
  working = working.replace(/@@CODE_(\d+)@@/g, (_, idx) => codeSpans[Number(idx)] || '');
  return working;
}

function renderInlineSimple(text = '') {
  let out = escapeHtml(text);
  out = out.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  out = out.replace(/\*([^*]+)\*/g, '<em>$1</em>');
  return out;
}

export function stripMarkdown(text = '') {
  return String(text)
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/\*([^*]+)\*/g, '$1')
    .replace(/^>\s*/gm, '')
    .trim();
}

function splitTableRow(line) {
  const trimmed = line.trim().replace(/^\|/, '').replace(/\|$/, '');
  return trimmed.split('|').map(cell => cell.trim());
}

/**
 * Renders GFM Markdown body (skipping top H1) into semantic HTML and extracts H2 TOC items.
 */
export function renderMarkdown(markdown) {
  const lines = markdown.replace(/\r\n/g, '\n').split('\n');
  const html = [];
  const toc = [];
  const usedIds = new Map();

  const uniqueId = (title) => {
    const base = slugify(stripMarkdown(title)) || 'section';
    const count = usedIds.get(base) || 0;
    usedIds.set(base, count + 1);
    return count === 0 ? base : `${base}-${count + 1}`;
  };

  let i = 0;
  let skippedH1 = false;

  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    if (!trimmed) {
      i++;
      continue;
    }

    // Horizontal rule
    if (/^---+$/.test(trimmed)) {
      html.push('<hr class="blog-divider">');
      i++;
      continue;
    }

    // Top H1 is rendered in article header
    if (trimmed.startsWith('# ') && !skippedH1) {
      skippedH1 = true;
      i++;
      continue;
    }

    // Headings H2 / H3
    const headingMatch = trimmed.match(/^(#{2,3})\s+(.*)$/);
    if (headingMatch) {
      const level = headingMatch[1].length;
      const rawTitle = headingMatch[2].trim();
      const id = uniqueId(rawTitle);
      if (level === 2) {
        toc.push({ id, title: stripMarkdown(rawTitle) });
      }
      html.push(`<h${level} id="${id}">${renderInline(rawTitle)}</h${level}>`);
      i++;
      continue;
    }

    // Standalone image -> <figure>
    const imageMatch = trimmed.match(/^!\[([^\]]*)\]\(([^)]+)\)$/);
    if (imageMatch) {
      const alt = imageMatch[1].trim();
      const src = imageMatch[2].trim();
      const dims = IMAGE_DIMENSIONS[src] || { width: 720, height: 1565 };
      html.push(
        `<figure class="blog-figure"><img src="${escapeHtml(src)}" alt="${escapeHtml(alt)}" width="${dims.width}" height="${dims.height}" loading="lazy" decoding="async"><figcaption>${escapeHtml(alt)}</figcaption></figure>`
      );
      i++;
      continue;
    }

    // Blockquote
    if (trimmed.startsWith('>')) {
      const quoteLines = [];
      while (i < lines.length && lines[i].trim().startsWith('>')) {
        quoteLines.push(lines[i].trim().replace(/^>\s?/, ''));
        i++;
      }
      const joined = quoteLines.join('\n').trim();
      const isTldr = /TL;DR/i.test(joined);
      const inner = quoteLines.filter(Boolean).map(q => `<p>${renderInline(q)}</p>`).join('');
      html.push(`<blockquote class="${isTldr ? 'blog-tldr-card' : 'blog-quote'}">${inner}</blockquote>`);
      continue;
    }

    // GFM Table
    if (trimmed.includes('|') && i + 1 < lines.length && /^\s*\|?\s*:?-{3,}:?\s*(\|\s*:?-{3,}:?\s*)+\|?\s*$/.test(lines[i + 1])) {
      const headers = splitTableRow(trimmed);
      const alignments = splitTableRow(lines[i + 1]).map(cell => {
        if (cell.startsWith(':') && cell.endsWith(':')) return 'center';
        if (cell.endsWith(':')) return 'right';
        return 'left';
      });
      i += 2;
      const rows = [];
      while (i < lines.length && lines[i].trim().includes('|') && lines[i].trim() !== '') {
        rows.push(splitTableRow(lines[i]));
        i++;
      }
      const thead = `<thead><tr>${headers.map((h, idx) => `<th style="text-align:${alignments[idx] || 'left'}">${renderInline(h)}</th>`).join('')}</tr></thead>`;
      const tbody = `<tbody>${rows.map(row => `<tr>${headers.map((_, idx) => `<td style="text-align:${alignments[idx] || 'left'}">${renderInline(row[idx] || '')}</td>`).join('')}</tr>`).join('')}</tbody>`;
      html.push(`<div class="blog-table-wrap"><table class="blog-table">${thead}${tbody}</table></div>`);
      continue;
    }

    // Unordered list
    if (/^[-*]\s+/.test(trimmed)) {
      const items = [];
      while (i < lines.length && /^[-*]\s+/.test(lines[i].trim())) {
        items.push(`<li>${renderInline(lines[i].trim().replace(/^[-*]\s+/, ''))}</li>`);
        i++;
      }
      html.push(`<ul>${items.join('')}</ul>`);
      continue;
    }

    // Ordered list
    if (/^\d+\.\s+/.test(trimmed)) {
      const items = [];
      while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
        items.push(`<li>${renderInline(lines[i].trim().replace(/^\d+\.\s+/, ''))}</li>`);
        i++;
      }
      html.push(`<ol>${items.join('')}</ol>`);
      continue;
    }

    // Paragraph (coalesce contiguous plain lines)
    const paraLines = [];
    while (
      i < lines.length &&
      lines[i].trim() &&
      !/^---+$/.test(lines[i].trim()) &&
      !/^#{1,3}\s+/.test(lines[i].trim()) &&
      !lines[i].trim().startsWith('>') &&
      !/^[-*]\s+/.test(lines[i].trim()) &&
      !/^\d+\.\s+/.test(lines[i].trim()) &&
      !/^!\[([^\]]*)\]\(([^)]+)\)$/.test(lines[i].trim())
    ) {
      paraLines.push(lines[i].trim());
      i++;
    }
    if (paraLines.length > 0) {
      html.push(`<p>${renderInline(paraLines.join(' '))}</p>`);
    }
  }

  return { html: html.join('\n'), toc };
}

/**
 * Extracts FAQ items under "## Frequently Asked Questions (FAQ)" for FAQPage JSON-LD.
 */
export function extractFaqItems(markdown) {
  const lines = markdown.replace(/\r\n/g, '\n').split('\n');
  const faqs = [];
  let inFaq = false;
  let currentQuestion = null;
  let currentAnswer = [];

  for (const rawLine of lines) {
    const trimmed = rawLine.trim();
    if (/^##\s+(Frequently Asked Questions|Câu hỏi thường gặp|FAQ\b)/i.test(trimmed)) {
      inFaq = true;
      continue;
    }
    if (inFaq && /^##\s+/.test(trimmed)) {
      break;
    }
    if (!inFaq) continue;

    if (trimmed.startsWith('### ')) {
      if (currentQuestion && currentAnswer.length > 0) {
        faqs.push({
          question: stripMarkdown(currentQuestion),
          answer: stripMarkdown(currentAnswer.join(' ')),
        });
      }
      currentQuestion = trimmed.slice(4).trim();
      currentAnswer = [];
    } else if (currentQuestion && trimmed && !/^---+$/.test(trimmed)) {
      currentAnswer.push(trimmed);
    }
  }

  if (currentQuestion && currentAnswer.length > 0) {
    faqs.push({
      question: stripMarkdown(currentQuestion),
      answer: stripMarkdown(currentAnswer.join(' ')),
    });
  }

  return faqs;
}

/**
 * Extracts "### Step N: ..." sections for HowTo JSON-LD.
 */
export function extractHowToSteps(markdown) {
  const lines = markdown.replace(/\r\n/g, '\n').split('\n');
  const steps = [];
  let currentName = null;
  let currentText = [];

  for (const rawLine of lines) {
    const trimmed = rawLine.trim();
    const stepMatch = trimmed.match(/^###\s+(?:Step|Bước)\s+\d+:\s*(.*)$/i);
    if (stepMatch) {
      if (currentName && currentText.length > 0) {
        steps.push({
          name: stripMarkdown(currentName),
          text: stripMarkdown(currentText.join(' ')),
        });
      }
      currentName = stepMatch[1].trim();
      currentText = [];
      continue;
    }

    if (currentName) {
      if (/^##\s+/.test(trimmed) || /^---+$/.test(trimmed)) {
        steps.push({
          name: stripMarkdown(currentName),
          text: stripMarkdown(currentText.join(' ')),
        });
        currentName = null;
        currentText = [];
        continue;
      }
      if (trimmed && !/^!\[/.test(trimmed)) {
        currentText.push(trimmed.replace(/^[-*]\s+/, '').replace(/^\d+\.\s+/, ''));
      }
    }
  }

  if (currentName && currentText.length > 0) {
    steps.push({
      name: stripMarkdown(currentName),
      text: stripMarkdown(currentText.join(' ')),
    });
  }

  return steps;
}
