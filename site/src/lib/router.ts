import { useMemo, useSyncExternalStore } from 'react';

export type Route =
  | { name: 'home' }
  | { name: 'search'; q: string }
  | { name: 'plugin'; id: string }
  | { name: 'artifact'; id: string }
  | { name: 'whats-new' }
  | { name: 'getting-started' }
  | { name: 'not-found' };

const NOT_FOUND: Route = { name: 'not-found' };
const EVENT = 'catalog:route';

function dec(s: string): string | null {
  try {
    return decodeURIComponent(s);
  } catch {
    return null;
  }
}

export function parseHash(hash: string): Route {
  const raw = hash.replace(/^#/, '') || '/';
  const qi = raw.indexOf('?');
  const path = qi === -1 ? raw : raw.slice(0, qi);
  const query = qi === -1 ? '' : raw.slice(qi + 1);
  const segs = path.split('/').filter(Boolean);
  const [head, rest, extra] = segs;
  if (segs.length === 0) return { name: 'home' };
  if (extra !== undefined) return NOT_FOUND;
  if (head === 'search' && rest === undefined) {
    const q = new URLSearchParams(query).get('q') ?? '';
    return { name: 'search', q };
  }
  if ((head === 'plugin' || head === 'artifact') && rest !== undefined) {
    const id = dec(rest);
    return id ? { name: head, id } : NOT_FOUND;
  }
  if (head === 'whats-new' && rest === undefined) return { name: 'whats-new' };
  if (head === 'getting-started' && rest === undefined) return { name: 'getting-started' };
  return NOT_FOUND;
}

export function formatHash(route: Route): string {
  switch (route.name) {
    case 'home': return '#/';
    case 'search': return `#/search?q=${encodeURIComponent(route.q)}`;
    case 'plugin': return `#/plugin/${encodeURIComponent(route.id)}`;
    case 'artifact': return `#/artifact/${encodeURIComponent(route.id)}`;
    case 'whats-new': return '#/whats-new';
    case 'getting-started': return '#/getting-started';
    case 'not-found': return '#/not-found';
  }
}

export function navigate(to: Route, opts: { replace?: boolean } = {}): void {
  const hash = formatHash(to);
  if (opts.replace) {
    history.replaceState(null, '', hash); // fires no hashchange
    window.dispatchEvent(new Event(EVENT));
  } else {
    window.location.hash = hash;
  }
}

function subscribe(cb: () => void): () => void {
  window.addEventListener('hashchange', cb);
  window.addEventListener(EVENT, cb);
  return () => {
    window.removeEventListener('hashchange', cb);
    window.removeEventListener(EVENT, cb);
  };
}

export function useRoute(): Route {
  const hash = useSyncExternalStore(subscribe, () => window.location.hash);
  return useMemo(() => parseHash(hash), [hash]);
}

// Identity of a view: changes with route name/id, not with the search query.
export function routeKey(route: Route): string {
  return 'id' in route ? `${route.name}:${route.id}` : route.name;
}
