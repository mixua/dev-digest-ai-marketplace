import { test } from 'node:test';
import assert from 'node:assert';
import { mkdtempSync, mkdirSync, writeFileSync } from 'node:fs';
import { execFileSync, spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const script = join(dirname(fileURLToPath(import.meta.url)), 'check-marketplace.mjs');
const sh = (cwd, ...a) => execFileSync('git', a, { cwd, stdio: 'ignore' });
const put = (root, p, c) => {
  mkdirSync(dirname(join(root, p)), { recursive: true });
  writeFileSync(join(root, p), typeof c === 'string' ? c : JSON.stringify(c));
};
const commit = (root, msg = 'c') => {
  sh(root, 'add', '-A');
  sh(root, '-c', 'user.name=t', '-c', 'user.email=t@t', 'commit', '-qm', msg);
};
const run = (root, env = {}) =>
  spawnSync('node', [script, root], { encoding: 'utf8', env: { ...process.env, BASE_REF: '', ...env } });

function fixture({ entries = [], plugins = {} } = {}) {
  const root = mkdtempSync(join(tmpdir(), 'mkt-'));
  sh(root, 'init', '-q', '-b', 'main');
  put(root, '.claude-plugin/marketplace.json', { name: 'm', owner: { name: 'o' }, plugins: entries });
  for (const [name, { manifestName = name, version = '1.0.0' } = {}] of Object.entries(plugins)) {
    put(root, `plugins/${name}/.claude-plugin/plugin.json`, { name: manifestName, version });
    put(root, `plugins/${name}/README.md`, '# r');
    put(root, `plugins/${name}/CHANGELOG.md`, `## ${version}`);
  }
  return root;
}
const entry = (name, extra = {}) => ({ name, source: `./plugins/${name}`, ...extra });

test('clean empty marketplace passes', () => {
  const root = fixture();
  commit(root);
  assert.strictEqual(run(root).status, 0);
});

test('entry/manifest name mismatch fails', () => {
  const root = fixture({ entries: [entry('a')], plugins: { a: { manifestName: 'b' } } });
  commit(root);
  const r = run(root);
  assert.strictEqual(r.status, 1);
  assert.match(r.stderr, /name is "b"/);
});

test('orphan plugin dir fails', () => {
  const root = fixture({ plugins: { a: {} } });
  commit(root);
  const r = run(root);
  assert.strictEqual(r.status, 1);
  assert.match(r.stderr, /not listed/);
});

test('entry with version fails', () => {
  const root = fixture({ entries: [entry('a', { version: '1.0.0' })], plugins: { a: {} } });
  commit(root);
  const r = run(root);
  assert.strictEqual(r.status, 1);
  assert.match(r.stderr, /must not declare version/);
});

test('absolute path fails', () => {
  const root = fixture();
  put(root, 'notes.md', 'see ' + '/Users/' + 'bob/project/x');
  commit(root);
  const r = run(root);
  assert.strictEqual(r.status, 1);
  assert.match(r.stderr, /notes\.md:1: absolute local path/);
});

test('secret fails and is not printed', () => {
  const root = fixture();
  const secret = 'ghp_' + 'A'.repeat(24);
  put(root, 'x.txt', `token=${secret}`);
  commit(root);
  const r = run(root);
  assert.strictEqual(r.status, 1);
  assert.match(r.stderr, /x\.txt:1: secret/);
  assert.ok(!r.stderr.includes(secret));
});

test('version bump on an unreleased version is not required', () => {
  const root = fixture({ entries: [entry('a')], plugins: { a: {} } });
  commit(root, 'base');
  sh(root, 'branch', 'base');
  put(root, 'plugins/a/README.md', '# changed');
  commit(root);
  // no a--v1.0.0 tag yet, so 1.0.0 may still change
  assert.strictEqual(run(root, { BASE_REF: 'base' }).status, 0);
});

test('version bump: missing fails, present passes', () => {
  const root = fixture({ entries: [entry('a')], plugins: { a: {} } });
  commit(root, 'base');
  sh(root, 'branch', 'base');
  sh(root, 'tag', 'a--v1.0.0');
  put(root, 'plugins/a/README.md', '# changed');
  commit(root);
  const r = run(root, { BASE_REF: 'base' });
  assert.strictEqual(r.status, 1);
  assert.match(r.stderr, /version is still 1\.0\.0/);

  put(root, 'plugins/a/.claude-plugin/plugin.json', { name: 'a', version: '1.1.0' });
  put(root, 'plugins/a/CHANGELOG.md', '## 1.1.0\n## 1.0.0');
  commit(root);
  assert.strictEqual(run(root, { BASE_REF: 'base' }).status, 0);
});

test('forbidden term in plugin file fails', () => {
  const root = fixture({ entries: [entry('a')], plugins: { a: {} } });
  put(root, 'plugins/a/README.md', 'uses DevDigest paths');
  commit(root);
  const r = run(root);
  assert.strictEqual(r.status, 1);
  assert.match(r.stderr, /plugins\/a\/README\.md:1: forbidden term "devdigest"/);
});

for (const [term, text] of [
  ['reviewer' + '-core', 'see reviewer' + '-core engine'],
  ['@dev' + 'digest/', 'import @dev' + 'digest/shared'],
  ['mcp-' + 'server/', 'in mcp-' + 'server/src'],
  ['dev-' + 'digest', 'clone dev-' + 'digest first'],
]) {
  test(`forbidden term ${term} fails`, () => {
    const root = fixture({ entries: [entry('a')], plugins: { a: {} } });
    put(root, 'plugins/a/README.md', text);
    commit(root);
    const r = run(root);
    assert.strictEqual(r.status, 1);
    assert.ok(r.stderr.includes(`forbidden term "${term}"`));
  });
}

test('marketplace name alone passes', () => {
  const root = fixture({ entries: [entry('a')], plugins: { a: {} } });
  put(root, 'plugins/a/README.md', 'install a@dev-digest-ai-marketplace');
  commit(root);
  assert.strictEqual(run(root).status, 0);
});
