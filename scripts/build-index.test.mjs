import { test } from 'node:test';
import assert from 'node:assert';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, readdirSync, existsSync, symlinkSync } from 'node:fs';
import { execFileSync, spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseFrontmatter } from './build-index.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const script = join(here, 'build-index.mjs');
const realRoot = join(here, '..');
const sh = (cwd, ...a) => execFileSync('git', a, { cwd, stdio: 'ignore' });
const put = (root, p, c) => {
  mkdirSync(dirname(join(root, p)), { recursive: true });
  writeFileSync(join(root, p), typeof c === 'string' ? c : JSON.stringify(c));
};
const commit = (root) => {
  sh(root, 'add', '-A');
  sh(root, '-c', 'user.name=t', '-c', 'user.email=t@t', 'commit', '-qm', 'c');
};
const build = (root, out) => spawnSync('node', [script, root, '--out', out], { encoding: 'utf8' });
const tmp = () => mkdtempSync(join(tmpdir(), 'bi-'));
const load = (out, f) => JSON.parse(readFileSync(join(out, f), 'utf8'));

function fixture({ plugin = 'p', files = {}, manifest } = {}) {
  const root = tmp();
  sh(root, 'init', '-q', '-b', 'main');
  put(root, '.claude-plugin/marketplace.json', { name: 'm', owner: { name: 'o' }, plugins: [{ name: plugin, source: `./plugins/${plugin}` }] });
  if (manifest !== false) put(root, `plugins/${plugin}/.claude-plugin/plugin.json`, manifest ?? { name: plugin, version: '1.0.0' });
  for (const [p, c] of Object.entries(files)) put(root, `plugins/${plugin}/${p}`, c);
  commit(root);
  return root;
}

// real repo, built once
const realOut = tmp();
const realRun = build(realRoot, realOut);
const real = () => {
  assert.strictEqual(realRun.status, 0, realRun.stderr);
  return load(realOut, 'index.json');
};
const countDirs = (d) => (existsSync(d) ? readdirSync(d, { withFileTypes: true }).filter((e) => e.isDirectory()) : []);

test('(a) real repo counts equal filesystem', () => {
  const idx = real();
  const mk = JSON.parse(readFileSync(join(realRoot, '.claude-plugin/marketplace.json'), 'utf8'));
  let skills = 0;
  let agents = 0;
  for (const p of mk.plugins) {
    skills += countDirs(join(realRoot, 'plugins', p.name, 'skills')).filter((e) => existsSync(join(realRoot, 'plugins', p.name, 'skills', e.name, 'SKILL.md'))).length;
    const ad = join(realRoot, 'plugins', p.name, 'agents');
    agents += existsSync(ad) ? readdirSync(ad).filter((f) => f.endsWith('.md')).length : 0;
  }
  assert.strictEqual(idx.plugins.length, mk.plugins.length);
  assert.strictEqual(idx.artifacts.filter((a) => a.kind === 'skill').length, skills);
  assert.strictEqual(idx.artifacts.filter((a) => a.kind === 'agent').length, agents);
  assert.deepStrictEqual([idx.plugins.length, skills, agents], [4, 14, 6]);
});

test('(b) versions and dependencies match plugin.json', () => {
  for (const p of real().plugins) {
    const m = JSON.parse(readFileSync(join(realRoot, 'plugins', p.name, '.claude-plugin/plugin.json'), 'utf8'));
    assert.strictEqual(p.version, m.version);
    assert.deepStrictEqual(p.dependencies, (m.dependencies ?? []).map((d) => ({ name: d.name, range: d.version })));
  }
});

test('(c) run-plan description is unfolded', () => {
  const a = real().artifacts.find((x) => x.name === 'run-plan');
  assert.ok(a.description.length > 0 && !a.description.startsWith('>') && !a.description.includes('\n'));
});

test('(d) relative links in artifact bodies become blob/main URLs', () => {
  const idx = real();
  const a = idx.artifacts.find((x) => x.id === 'engineering-standards:skill:onion-architecture');
  const body = readFileSync(join(realOut, a.bodyPath), 'utf8');
  assert.ok(body.includes('https://github.com/mixua/dev-digest-ai-marketplace/blob/main/plugins/engineering-standards/skills/onion-architecture/layer-map.md'));
});

test('(e) requiredBy is the reverse of dependencies', () => {
  const p = real().plugins.find((x) => x.name === 'engineering-standards');
  assert.deepStrictEqual(p.requiredBy, ['architecture-review', 'sdd-engineering']);
});

test('(f) two runs are identical except generatedAt', () => {
  const out2 = tmp();
  assert.strictEqual(build(realRoot, out2).status, 0);
  const files = (d, pre = '') => readdirSync(join(d, pre), { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? files(d, join(pre, e.name)) : [join(pre, e.name)]));
  const list = files(realOut);
  assert.deepStrictEqual(files(out2), list);
  for (const f of list) {
    const [x, y] = [readFileSync(join(realOut, f), 'utf8'), readFileSync(join(out2, f), 'utf8')];
    if (f === 'stats.json') {
      const [sx, sy] = [JSON.parse(x), JSON.parse(y)];
      delete sx.generatedAt;
      delete sy.generatedAt;
      assert.deepStrictEqual(sx, sy);
    } else assert.strictEqual(x, y, f);
  }
});

test('(g) invalid inputs exit non-zero and name the file', () => {
  const skill = (fm) => ({ 'skills/s/SKILL.md': `---\n${fm}\n---\nbody` });
  const cases = [
    [fixture({ manifest: false }), 'plugin.json'],
    [fixture({ files: { '.claude-plugin/plugin.json': '{ nope' }, manifest: false }), 'plugin.json'],
    [fixture({ manifest: { name: 'other', version: '1.0.0' } }), 'plugin.json'],
    [fixture({ files: skill('description: d') }), 'skills/s/SKILL.md'],
    [fixture({ files: { 'agents/a.md': '---\nname: a\n---\nbody' } }), 'agents/a.md'],
  ];
  for (const [root, needle] of cases) {
    const r = build(root, tmp());
    assert.notStrictEqual(r.status, 0, needle);
    assert.ok(r.stderr.includes(needle), r.stderr);
  }
});

test('(h) missing README/CHANGELOG gives null paths and exit 0', () => {
  const out = tmp();
  const r = build(fixture(), out);
  assert.strictEqual(r.status, 0, r.stderr);
  const p = load(out, 'index.json').plugins[0];
  assert.strictEqual(p.readmePath, null);
  assert.strictEqual(p.changelogPath, null);
});

test('(i) tag without CHANGELOG entry is a release with null notes, date desc', () => {
  const root = fixture({ files: { 'CHANGELOG.md': '# Changelog\n\n## 1.0.0 - 2020-01-01\n\n- first\n' } });
  sh(root, 'tag', 'p--v1.1.0');
  const out = tmp();
  assert.strictEqual(build(root, out).status, 0);
  const { releases } = load(out, 'releases.json');
  assert.strictEqual(releases.length, 2);
  assert.strictEqual(releases[0].version, '1.1.0');
  assert.strictEqual(releases[0].notesMarkdown, null);
  assert.ok(releases[0].tagUrl.endsWith('/tree/p--v1.1.0'));
  assert.strictEqual(releases[1].version, '1.0.0');
  assert.strictEqual(releases[1].tag, null);
  assert.strictEqual(releases[1].notesMarkdown, '- first');
});

test('(j) body over 256 KB fails', () => {
  const root = fixture({ files: { 'README.md': 'x'.repeat(257 * 1024) } });
  assert.notStrictEqual(build(root, tmp()).status, 0);
});

test('(k) parseFrontmatter forms', () => {
  const fm = (s) => parseFrontmatter(`---\n${s}\n---\nB`).data;
  assert.strictEqual(fm('d: >\n  a\n  b\n\n  c').d, 'a b\nc');
  assert.strictEqual(fm('d: |\n  a\n  b').d, 'a\nb');
  assert.strictEqual(fm('d: >-\n  a\n  b').d, 'a b');
  assert.strictEqual(fm('d: "say \\"hi\\""').d, 'say "hi"');
  assert.strictEqual(fm("d: 'it''s'").d, "it's");
  assert.strictEqual(fm('d: a: b').d, 'a: b');
  assert.deepStrictEqual(fm('skills:\n  - x\n  - "y"').skills, ['x', 'y']);
  const nested = fm('name: n\nmetadata:\n  tags: a, b\nafter: z');
  assert.strictEqual(nested.metadata, undefined);
  assert.strictEqual(nested.after, 'z');
  assert.strictEqual(parseFrontmatter('no frontmatter'), null);
  assert.strictEqual(parseFrontmatter('---\nname: n\n---\nBODY').body, 'BODY');
});

test('(l) manualOnly, tools and model', () => {
  const idx = real();
  assert.strictEqual(idx.artifacts.find((a) => a.name === 'workflow-retro').manualOnly, true);
  const ar = idx.artifacts.find((a) => a.name === 'architecture-reviewer');
  assert.deepStrictEqual(ar.tools, ['Read', 'Glob', 'Grep', 'Skill']);
  assert.strictEqual(ar.model, 'opus');
});

test('(m) symlinked README fails the build naming the path', () => {
  const root = fixture({ files: { 'x.md': 'x' } });
  symlinkSync(join(root, 'plugins/p/x.md'), join(root, 'plugins/p/README.md'));
  commit(root);
  const r = build(root, tmp());
  assert.notStrictEqual(r.status, 0);
  assert.ok(r.stderr.includes('plugins/p/README.md'), r.stderr);
});

test('(n) duplicate artifact id fails naming both sources', () => {
  const sk = '---\nname: same\ndescription: d\n---\nbody';
  const root = fixture({ files: { 'skills/a/SKILL.md': sk, 'skills/b/SKILL.md': sk } });
  const r = build(root, tmp());
  assert.notStrictEqual(r.status, 0);
  assert.ok(r.stderr.includes('skills/a/SKILL.md') && r.stderr.includes('skills/b/SKILL.md'), r.stderr);
});
