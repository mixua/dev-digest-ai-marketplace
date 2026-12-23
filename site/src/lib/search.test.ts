import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { createSearch, type Hit } from './search';
import type { ArtifactEntry, IndexJson, PluginEntry } from './types';

const plugin = (name: string, over: Partial<PluginEntry> = {}): PluginEntry => ({
  id: name, name, version: '1.0.0', description: null, author: null, keywords: [], dependencies: [],
  requiredBy: [], installCommand: '', githubUrl: '', compatibilityPath: null, compatibilityMin: null,
  readmePath: null, changelogPath: null, artifactIds: [], searchText: '', ...over,
});
const artifact = (pluginName: string, kind: 'skill' | 'agent', name: string, over: Partial<ArtifactEntry> = {}): ArtifactEntry => ({
  id: `${pluginName}:${kind}:${name}`, kind, name, plugin: pluginName, pluginVersion: '1.0.0', description: '',
  invocation: '', manualOnly: false, model: null, tools: null, bodyPath: '', githubUrl: '', searchText: '', ...over,
});
const index = (plugins: PluginEntry[], artifacts: ArtifactEntry[]): IndexJson => ({
  schemaVersion: 1, marketplace: { name: 'm', owner: null, description: null, repoUrl: '' }, plugins, artifacts,
});
const ids = (hits: Hit[]) => hits.map((h) => ('plugin' in h ? h.plugin.id : h.artifact.id));

describe('search (fixture)', () => {
  const s = createSearch(
    index(
      [plugin('alpha-kit'), plugin('beta')],
      [
        artifact('alpha-kit', 'skill', 'refactor'),
        artifact('alpha-kit', 'agent', 'helper'),
        artifact('beta', 'skill', 'other', { searchText: 'mentions refactor deep inside the body' }),
      ],
    ),
  );

  it('ranks name matches above body-only matches, finds plugin + artifacts, groups on empty query', () => {
    // Expected: the artifact named "refactor" beats the one that only mentions it in its body.
    const r = ids(s.search('refactor'));
    expect(r[0]).toBe('alpha-kit:skill:refactor');
    expect(r).toContain('beta:skill:other');
    // Expected: a plugin-name query returns the plugin and its artifacts.
    expect(ids(s.search('alpha-kit'))).toEqual(expect.arrayContaining(['alpha-kit', 'alpha-kit:skill:refactor', 'alpha-kit:agent:helper']));
    // Expected: whitespace returns everything, plugins first, then skills, then agents.
    expect(ids(s.search('   '))).toEqual(['alpha-kit', 'beta', 'beta:skill:other', 'alpha-kit:skill:refactor', 'alpha-kit:agent:helper']);
    expect(s.search('zzzqqq')).toEqual([]);
  });
});

describe.skipIf(!existsSync('public/index.json'))('search (real data)', () => {
  const idx = JSON.parse(readFileSync('public/index.json', 'utf8')) as IndexJson;
  const s = createSearch(idx);

  it('meets the ranking, coverage and latency expectations', () => {
    const spec = ids(s.search('spec'));
    // Expected: the spec-creator agent is the top hit for "spec".
    expect(spec[0]).toBe('sdd-engineering:agent:spec-creator');
    const sdd = ids(s.search('sdd-engineering'));
    expect(sdd.filter((i) => i.startsWith('sdd-engineering')).length).toBeGreaterThanOrEqual(8);
    const std = ids(s.search('engineering-standards'));
    expect(std.filter((i) => i.startsWith('engineering-standards')).length).toBeGreaterThanOrEqual(12);
    expect(s.search('')).toHaveLength(idx.plugins.length + idx.artifacts.length);
    expect(s.search('zzzqqq')).toHaveLength(0);
    // Expected: p95 latency under 50 ms over 200 mixed queries.
    const words = ['spec', 'review', 'engineering', 'agent', 'skill', 'react', 'test', 'plan', 'architecture', 'zzz'];
    const times: number[] = [];
    for (let i = 0; i < 200; i++) {
      const q = `${words[i % words.length]} ${words[(i * 7) % words.length]}`;
      const t0 = performance.now();
      s.search(q);
      times.push(performance.now() - t0);
    }
    times.sort((a, b) => a - b);
    expect(times[Math.floor(times.length * 0.95)]).toBeLessThan(50);
  });
});
