import { describe, expect, it } from 'vitest';
import { formatHash, parseHash } from './router';

describe('router', () => {
  it('round-trips encoded q and ids, and maps unknown hashes to not-found', () => {
    const q = 'a & b # c ? d / e ü';
    // Expected: q survives encode -> decode unchanged.
    expect(parseHash(formatHash({ name: 'search', q }))).toEqual({ name: 'search', q });
    const id = 'sdd-engineering:skill:run-plan';
    expect(parseHash(formatHash({ name: 'artifact', id }))).toEqual({ name: 'artifact', id });
    expect(formatHash({ name: 'artifact', id })).toContain('%3A');
    // Expected: unknown paths, malformed encodings and empty q behave per AC-33/34.
    expect(parseHash('#/xyz')).toEqual({ name: 'not-found' });
    expect(parseHash('#/plugin/%E0%A4%A')).toEqual({ name: 'not-found' });
    expect(parseHash('#/search?q=')).toEqual({ name: 'search', q: '' });
    expect(parseHash('')).toEqual({ name: 'home' });
    expect(parseHash('#/whats-new')).toEqual({ name: 'whats-new' });
  });
});
