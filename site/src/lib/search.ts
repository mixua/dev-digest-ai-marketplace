import MiniSearch from 'minisearch';
import type { ArtifactEntry, IndexJson, PluginEntry } from './types';

export type Hit =
  | { kind: 'plugin'; plugin: PluginEntry }
  | { kind: ArtifactEntry['kind']; artifact: ArtifactEntry };

export interface Search {
  search(q: string): Hit[];
  allEntries(): Hit[];
}

interface Doc {
  id: string; kind: string; name: string; pluginName: string;
  keywords: string; description: string; searchText: string;
}

const byName = (a: Hit, b: Hit) => hitName(a).localeCompare(hitName(b));
const hitName = (h: Hit) => ('plugin' in h ? h.plugin.name : h.artifact.name);
const KIND_ORDER = ['plugin', 'skill', 'agent'];

export function createSearch(index: IndexJson): Search {
  const hits = new Map<string, Hit>();
  const docs: Doc[] = [];
  for (const p of index.plugins) {
    hits.set(p.id, { kind: 'plugin', plugin: p });
    docs.push({
      id: p.id, kind: 'plugin', name: p.name, pluginName: p.name,
      keywords: p.keywords.join(' '), description: p.description ?? '', searchText: p.searchText,
    });
  }
  for (const a of index.artifacts) {
    hits.set(a.id, { kind: a.kind, artifact: a });
    const plugin = index.plugins.find((p) => p.name === a.plugin);
    docs.push({
      id: a.id, kind: a.kind, name: a.name, pluginName: a.plugin,
      keywords: plugin?.keywords.join(' ') ?? '', description: a.description, searchText: a.searchText,
    });
  }

  const mini = new MiniSearch<Doc>({
    fields: ['name', 'pluginName', 'keywords', 'description', 'searchText'],
    storeFields: [],
    searchOptions: {
      boost: { name: 5, keywords: 3, pluginName: 2.5, description: 2, searchText: 1 },
      prefix: true,
      fuzzy: 0.2,
    },
  });
  mini.addAll(docs);

  const all = [...hits.values()].sort(
    (a, b) => KIND_ORDER.indexOf(a.kind) - KIND_ORDER.indexOf(b.kind) || byName(a, b),
  );

  function toHits(results: { id: string }[]): Hit[] {
    return results.flatMap((r) => {
      const h = hits.get(r.id);
      return h ? [h] : [];
    });
  }

  return {
    allEntries: () => all,
    search(q) {
      if (!q.trim()) return all;
      const and = mini.search(q, { combineWith: 'AND' });
      return toHits(and.length > 0 ? and : mini.search(q, { combineWith: 'OR' }));
    },
  };
}
