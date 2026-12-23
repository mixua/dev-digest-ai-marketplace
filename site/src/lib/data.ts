import { createSearch, type Search } from './search';
import type { IndexJson, ReleasesJson, StatsJson } from './types';

export interface Catalog {
  index: IndexJson;
  releases: ReleasesJson;
  stats: StatsJson;
  search: Search;
}

const url = (path: string) => `${import.meta.env.BASE_URL}${path}`;

async function getJson(path: string): Promise<unknown> {
  const res = await fetch(url(path));
  if (!res.ok) throw new Error(`${path}: HTTP ${res.status}`);
  return res.json();
}

export async function loadCatalog(): Promise<Catalog> {
  const [index, releases, stats] = (await Promise.all([
    getJson('index.json'),
    getJson('releases.json'),
    getJson('stats.json'),
  ])) as [IndexJson, ReleasesJson, StatsJson];
  if (
    index?.schemaVersion !== 1 ||
    !Array.isArray(index.plugins) ||
    !Array.isArray(index.artifacts) ||
    !Array.isArray(releases?.releases) ||
    typeof stats?.plugins !== 'number'
  ) {
    throw new Error('Unexpected catalog format');
  }
  return { index, releases, stats, search: createSearch(index) };
}

const bodies = new Map<string, Promise<string>>();

export function loadBody(path: string): Promise<string> {
  let p = bodies.get(path);
  if (!p) {
    p = fetch(url(path)).then(async (res) => {
      // Vite dev answers missing files with index.html (200)
      if (!res.ok || (res.headers.get('content-type') ?? '').includes('text/html')) {
        throw new Error(`${path}: unavailable`);
      }
      return res.text();
    });
    p.catch(() => bodies.delete(path));
    bodies.set(path, p);
  }
  return p;
}
