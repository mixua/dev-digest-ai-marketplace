#!/usr/bin/env node
// Marketplace checks the Claude CLI does not do. Usage: check-marketplace.mjs [rootDir]
import { readFileSync, existsSync, readdirSync, statSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join, resolve, basename } from 'node:path';

const root = resolve(process.argv[2] ?? process.cwd());
const problems = [];
const fail = (m) => problems.push(m);
const git = (...a) => execFileSync('git', a, { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
const readJson = (p) => JSON.parse(readFileSync(join(root, p), 'utf8'));

let market;
try {
  market = readJson('.claude-plugin/marketplace.json');
} catch (e) {
  console.error(`marketplace.json unreadable: ${e.message}`);
  process.exit(1);
}

// a, c: entries
const kebab = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const seen = new Set();
const listedDirs = new Set();
for (const e of market.plugins ?? []) {
  const n = e.name;
  if (!kebab.test(n ?? '')) fail(`entry "${n}": name is not kebab-case`);
  if (seen.has(n)) fail(`entry "${n}": duplicate name`);
  seen.add(n);
  if ('version' in e) fail(`entry "${n}": must not declare version (plugin.json is the source of truth)`);
  if (typeof e.source !== 'string' || !e.source.startsWith('./plugins/')) {
    fail(`entry "${n}": source must be a string starting with ./plugins/`);
    continue;
  }
  const dir = e.source.slice(2).replace(/\/+$/, '');
  listedDirs.add(basename(dir));
  if (!existsSync(join(root, dir))) { fail(`entry "${n}": directory ${dir} does not exist`); continue; }
  const pj = join(dir, '.claude-plugin/plugin.json');
  if (!existsSync(join(root, pj))) fail(`entry "${n}": missing ${pj}`);
  else if (readJson(pj).name !== n) fail(`entry "${n}": ${pj} name is "${readJson(pj).name}"`);
  for (const f of ['README.md', 'CHANGELOG.md']) {
    if (!existsSync(join(root, dir, f))) fail(`entry "${n}": missing ${dir}/${f}`);
  }
}

// b: orphans
const pluginsDir = join(root, 'plugins');
const dirs = existsSync(pluginsDir)
  ? readdirSync(pluginsDir).filter((d) => statSync(join(pluginsDir, d)).isDirectory())
  : [];
for (const d of dirs) if (!listedDirs.has(d)) fail(`plugins/${d}: not listed in marketplace.json`);

// d: version bump
const base = process.env.BASE_REF;
if (base) {
  const mb = git('merge-base', base, 'HEAD');
  for (const d of dirs) {
    const rel = `plugins/${d}`;
    if (!git('diff', '--name-only', mb, 'HEAD', '--', rel)) continue;
    let old;
    try { old = JSON.parse(git('show', `${mb}:${rel}/.claude-plugin/plugin.json`)); } catch { continue; } // new plugin
    const cur = existsSync(join(root, rel, '.claude-plugin/plugin.json')) ? readJson(`${rel}/.claude-plugin/plugin.json`) : null;
    if (!cur) continue;
    if (!git('tag', '-l', `${d}--v${old.version}`)) continue; // unreleased version may still change
    if (cur.version === old.version) fail(`${rel}: changed since ${base} but version is still ${cur.version}`);
    const cl = join(root, rel, 'CHANGELOG.md');
    if (!existsSync(cl) || !readFileSync(cl, 'utf8').includes(cur.version)) fail(`${rel}: CHANGELOG.md does not mention ${cur.version}`);
  }
}

// e: absolute paths and secrets
const patterns = [
  ['absolute local path', /\/Users\/[^/\s]+\//],
  ['absolute local path', /\/home\/[^/\s]+\//],
  ['absolute local path', /C:\\Users\\/],
  ['secret', /sk-ant-[A-Za-z0-9_-]{10,}/],
  ['secret', /ghp_[A-Za-z0-9]{20,}/],
  ['secret', /github_pat_[A-Za-z0-9_]{20,}/],
  ['secret', /AKIA[0-9A-Z]{16}/],
  ['secret', /-----BEGIN [A-Z ]*PRIVATE KEY-----/],
  ['secret', /xox[abp]-[A-Za-z0-9-]{10,}/],
  ['secret', /sk-or-v1-[a-f0-9]{20,}/],
];
const skip = new Set(['scripts/check-marketplace.mjs', 'scripts/check-marketplace.test.mjs']);
for (const f of git('ls-files').split('\n').filter(Boolean)) {
  if (skip.has(f) || !existsSync(join(root, f))) continue;
  const buf = readFileSync(join(root, f));
  if (buf.includes(0)) continue; // binary
  buf.toString('utf8').split('\n').forEach((line, i) => {
    for (const [kind, re] of patterns) if (re.test(line)) fail(`${f}:${i + 1}: ${kind} found`);
  });
}

// f: forbidden source-project terms under plugins/ (R-X-11)
const forbidden = ['devdigest', 'dev-digest', 'reviewer-core', '@devdigest/', 'mcp-server/'];
for (const f of git('ls-files', 'plugins').split('\n').filter(Boolean)) {
  if (!existsSync(join(root, f))) continue;
  const buf = readFileSync(join(root, f));
  if (buf.includes(0)) continue; // binary
  buf.toString('utf8').split('\n').forEach((line, i) => {
    const l = line.toLowerCase().replaceAll('dev-digest-ai-marketplace', '');
    for (const t of forbidden) if (l.includes(t)) fail(`${f}:${i + 1}: forbidden term "${t}"`);
  });
}

if (problems.length) {
  console.error(`check-marketplace: ${problems.length} problem(s)`);
  for (const p of problems) console.error(`  - ${p}`);
  process.exit(1);
}
console.log('check-marketplace: ok');
