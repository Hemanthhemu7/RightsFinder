/**
 * Lightweight, XSS-safe Markdown formatter for the RightsFinder Chatbot Widget.
 * Zero external dependencies. Escapes all HTML before applying safe formatting.
 */

function escapeHtml(raw) {
  return String(raw)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function sanitizeUrl(url) {
  const trimmed = url.trim();
  if (/^(https?:\/\/|\/)/i.test(trimmed)) {
    return trimmed;
  }
  return '#';
}

function formatInline(text) {
  let out = text;
  // Inline code (protect before bold/italic)
  const codeTokens = [];
  out = out.replace(/`([^`]+)`/g, (_m, code) => {
    const idx = codeTokens.push(`<code>${code}</code>`) - 1;
    return `\u0000CODE${idx}\u0000`;
  });

  // Links [label](url)
  out = out.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_m, label, url) => {
    const safe = sanitizeUrl(url);
    return `<a href="${safe}" target="_blank" rel="noopener noreferrer">${label}</a>`;
  });

  // Bold **text**
  out = out.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');

  // Italic *text*
  out = out.replace(/(^|[^*])\*([^*\n]+)\*/g, '$1<em>$2</em>');

  // Restore inline code
  out = out.replace(/\u0000CODE(\d+)\u0000/g, (_m, i) => codeTokens[Number(i)]);
  return out;
}

export function renderMarkdown(rawInput) {
  const escaped = escapeHtml(rawInput || '');

  // Extract fenced code blocks ```...```
  const blockTokens = [];
  const withPlaceholders = escaped.replace(
    /```(?:\w+)?\n([\s\S]*?)```/g,
    (_m, code) => {
      const idx = blockTokens.push(`<pre><code>${code.trimEnd()}</code></pre>`) - 1;
      return `\n\u0000BLOCK${idx}\u0000\n`;
    }
  );

  const lines = withPlaceholders.split(/\r?\n/);
  const html = [];
  let inUl = false;
  let inOl = false;

  const closeLists = () => {
    if (inUl) {
      html.push('</ul>');
      inUl = false;
    }
    if (inOl) {
      html.push('</ol>');
      inOl = false;
    }
  };

  for (const line of lines) {
    const trimmed = line.trim();

    if (!trimmed) {
      closeLists();
      continue;
    }

    const blockMatch = trimmed.match(/^\u0000BLOCK(\d+)\u0000$/);
    if (blockMatch) {
      closeLists();
      html.push(blockTokens[Number(blockMatch[1])]);
      continue;
    }

    const headingMatch = trimmed.match(/^#{1,4}\s+(.+)$/);
    if (headingMatch) {
      closeLists();
      html.push(`<h4>${formatInline(headingMatch[1])}</h4>`);
      continue;
    }

    const ulMatch = trimmed.match(/^[-*]\s+(.+)$/);
    if (ulMatch) {
      if (inOl) {
        html.push('</ol>');
        inOl = false;
      }
      if (!inUl) {
        html.push('<ul>');
        inUl = true;
      }
      html.push(`<li>${formatInline(ulMatch[1])}</li>`);
      continue;
    }

    const olMatch = trimmed.match(/^\d+\.\s+(.+)$/);
    if (olMatch) {
      if (inUl) {
        html.push('</ul>');
        inUl = false;
      }
      if (!inOl) {
        html.push('<ol>');
        inOl = true;
      }
      html.push(`<li>${formatInline(olMatch[1])}</li>`);
      continue;
    }

    closeLists();
    html.push(`<p>${formatInline(trimmed)}</p>`);
  }

  closeLists();
  return html.join('');
}
