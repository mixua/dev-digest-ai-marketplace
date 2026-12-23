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

describe('renderMarkdown options and attributes', () => {
  const parse = (html: string) => new DOMParser().parseFromString(html, 'text/html');

  it('dropLeadH1 removes only the leading H1', () => {
    const doc = parse(renderMarkdown('# Title\n\ntext\n\n# Later', { dropLeadH1: true }));
    // Expected: leading H1 removed, later H1 kept.
    expect(Array.from(doc.querySelectorAll('h1')).map((h) => h.textContent)).toEqual(['Later']);
  });

  it('keeps the leading H1 when dropLeadH1 is off', () => {
    const doc = parse(renderMarkdown('# Title\n\ntext'));
    // Expected: leading H1 preserved by default.
    expect(doc.querySelector('h1')?.textContent).toBe('Title');
  });

  it('inline mode strips javascript: hrefs', () => {
    const doc = parse(renderMarkdown('[x](javascript:alert(1))', { inline: true }));
    // Expected: anchor has no href.
    expect(doc.querySelector('a')?.hasAttribute('href')).toBe(false);
  });

  it('inline mode strips event handlers', () => {
    const doc = parse(renderMarkdown('<img src=x onerror=alert(1)>', { inline: true }));
    // Expected: img has no onerror attribute.
    expect(doc.querySelector('img')?.hasAttribute('onerror')).toBe(false);
  });

  it('strips id and name attributes', () => {
    const doc = parse(renderMarkdown('<a id="root" name="n" href="https://e.x">a</a>', { inline: true }));
    const a = doc.querySelector('a');
    // Expected: id removed.
    expect(a?.hasAttribute('id')).toBe(false);
    // Expected: name removed.
    expect(a?.hasAttribute('name')).toBe(false);
  });

  it('makes pre focusable', () => {
    const doc = parse(renderMarkdown('```\ncode\n```'));
    // Expected: pre gets tabindex=0.
    expect(doc.querySelector('pre')?.getAttribute('tabindex')).toBe('0');
  });

  it('makes table focusable', () => {
    const doc = parse(renderMarkdown('| a |\n|---|\n| b |'));
    // Expected: table gets tabindex=0.
    expect(doc.querySelector('table')?.getAttribute('tabindex')).toBe('0');
  });

  it('adds rel to external links', () => {
    const doc = parse(renderMarkdown('[e](https://example.com)'));
    // Expected: rel is noopener noreferrer.
    expect(doc.querySelector('a')?.getAttribute('rel')).toBe('noopener noreferrer');
  });
});
