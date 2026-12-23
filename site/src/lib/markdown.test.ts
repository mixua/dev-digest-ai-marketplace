import { describe, expect, it } from 'vitest';
import { renderMarkdown } from './markdown';

describe('renderMarkdown', () => {
  it('neutralises hostile markup and hardens external links', () => {
    const html = renderMarkdown(
      [
        '<img src=x onerror=alert(1)>',
        '[x](javascript:alert(1))',
        '<a href="data:text/html,x">d</a>',
        '<iframe src="https://example.com"></iframe>',
        '<form><input></form>',
        '<script>alert(1)</script>',
        '[ext](https://example.com)',
      ].join('\n\n'),
    );
    const doc = new DOMParser().parseFromString(html, 'text/html');
    // Expected: no event handlers, no js/data URLs, none of the forbidden tags.
    expect(html).not.toMatch(/\son\w+\s*=/i);
    expect(html).not.toMatch(/javascript:|data:text/i);
    expect(doc.querySelectorAll('iframe, form, input, script').length).toBe(0);
    // Expected: external link opens in a new tab with noopener noreferrer.
    const ext = doc.querySelector('a[href="https://example.com"]');
    expect(ext?.getAttribute('target')).toBe('_blank');
    expect(ext?.getAttribute('rel')).toBe('noopener noreferrer');
  });
});
