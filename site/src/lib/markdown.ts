import DOMPurify from 'dompurify';
import { marked } from 'marked';

const ALLOWED_SCHEMES = new Set(['http:', 'https:', 'mailto:']);
const URL_ATTRS = ['href', 'src', 'xlink:href'];

// Strip any URL whose scheme is not http(s)/mailto (blocks javascript: and data:); harden external links.
DOMPurify.addHook('afterSanitizeAttributes', (node) => {
  for (const attr of URL_ATTRS) {
    const value = node.getAttribute(attr);
    if (value === null) continue;
    let url: URL | null = null;
    try {
      url = new URL(value, 'https://placeholder.invalid/');
    } catch {
      /* unparseable -> removed below */
    }
    if (!url || !ALLOWED_SCHEMES.has(url.protocol)) node.removeAttribute(attr);
  }
  // scrollable regions must be keyboard-focusable
  if (node.tagName === 'PRE' || node.tagName === 'TABLE') node.setAttribute('tabindex', '0');
  if (node.tagName === 'A') {
    const href = node.getAttribute('href');
    if (href !== null) {
      let external = false;
      try {
        external = new URL(href, window.location.href).origin !== window.location.origin;
      } catch {
        /* ignore */
      }
      if (external) {
        node.setAttribute('target', '_blank');
        node.setAttribute('rel', 'noopener noreferrer');
      }
    }
  }
});

const FORBID_TAGS = ['form', 'input', 'button', 'textarea', 'select', 'iframe', 'frame', 'object', 'embed', 'style', 'script'];

const FORBID_ATTR = ['style', 'id', 'name'];
const LEAD_H1 = /^\s*<h1[^>]*>[\s\S]*?<\/h1>\s*/i;

export function renderMarkdown(md: string, opts: { dropLeadH1?: boolean; inline?: boolean } = {}): string {
  let html = (opts.inline ? marked.parseInline(md, { async: false, gfm: true }) : marked.parse(md, { async: false, gfm: true })) as string;
  if (opts.dropLeadH1) html = html.replace(LEAD_H1, '');
  return DOMPurify.sanitize(html, { FORBID_TAGS, FORBID_ATTR });
}
