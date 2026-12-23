#!/usr/bin/env node
// Builds the catalog data (index.json, releases.json, stats.json, bodies/) for the site.
// Usage: node scripts/build-index.mjs [rootDir] [--out <dir>]
// Reads only .claude-plugin/marketplace.json, plugins/** and git metadata. Node stdlib only.
import { readFileSync, writeFileSync, mkdirSync, rmSync, readdirSync, existsSync, statSync, lstatSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { posix, join, dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const REPO = 'mixua/dev-digest-ai-marketplace';
const REPO_URL = `https://github.com/${REPO}`;
const BLOB = `${REPO_URL}/blob/main/`;
const TREE = `${REPO_URL}/tree/`;
const RAW = `https://raw.githubusercontent.com/${REPO}/main/`;
const INDEX_MAX = 400 * 1024;
const BODY_MAX = 256 * 1024;
const SEARCH_MAX = 20000;
const SAFE_NAME = /^[A-Za-z0-9][A-Za-z0-9._-]*$/;

class Fail extends Error {}
const fail = (msg) => {
  throw new Fail(msg);
};
const warn = (msg) => console.error(`build-index: warning: ${msg}`);

// ---------- frontmatter (small YAML subset) ----------

const unquote = (s) => {
  s = s.trim();
  if (s.startsWith('"') && s.lastIndexOf('"') > 0) {
    return s.slice(1, s.lastIndexOf('"')).replace(/\\(.)/g, (_, c) => ({ n: '\n', t: '\t' })[c] ?? c);
  }
  if (s.startsWith("'") && s.lastIndexOf("'") > 0) {
    return s.slice(1, s.lastIndexOf("'")).replace(/''/g, "'");
  }
  return s;
};

/** Returns { data, body } or null when there is no frontmatter. Unknown syntax is ignored, never thrown. */
export function parseFrontmatter(text) {
  const m = /^---\n([\s\S]*?)\n---[ \t]*(?:\n|$)/.exec(text.replace(/\r\n/g, '\n'));
  if (!m) return null;
  const lines = m[1].split('\n');
  const data = {};
  let i = 0;
  while (i < lines.length) {
    const km = /^([A-Za-z0-9_][\w.-]*):(?:[ \t]+(.*))?$/.exec(lines[i]);
    i++;
    if (!km) continue;
    const key = km[1];
    const v = (km[2] ?? '').trim();
    const block = [];
    while (i < lines.length && (lines[i] === '' || /^\s/.test(lines[i]) || (v === '' && /^-(\s|$)/.test(lines[i])))) {
      block.push(lines[i++]);
    }
    while (block.length && block[block.length - 1].trim() === '') block.pop();

    if (/^[>|][+-]?$/.test(v)) {
      const indent = Math.min(...block.filter((l) => l.trim()).map((l) => l.match(/^ */)[0].length));
      const dedented = block.map((l) => l.slice(indent));
      data[key] =
        v[0] === '|'
          ? dedented.join('\n').trimEnd()
          : dedented
              .join('\n')
              .split(/\n\s*\n/)
              .map((p) => p.split('\n').map((l) => l.trim()).filter(Boolean).join(' '))
              .join('\n')
              .trim();
    } else if (v === '') {
      if (/^\s*-(\s|$)/.test(block.find((l) => l.trim()) ?? '')) {
        data[key] = block.filter((l) => /^\s*-(\s|$)/.test(l)).map((l) => unquote(l.replace(/^\s*-\s*/, '')));
      } // else nested map: ignored
    } else if (v.startsWith('[') && v.endsWith(']')) {
      data[key] = v.slice(1, -1).split(',').map(unquote).filter(Boolean);
    } else {
      data[key] = unquote([v, ...block.map((l) => l.trim()).filter(Boolean)].join(' '));
    }
  }
  return { data, body: text.replace(/\r\n/g, '\n').slice(m[0].length) };
}

// ---------- markdown helpers ----------

const blobUrl = (p) => BLOB + p;

// Resolves a link target found in `fromPath` (repo-relative); returns the absolute URL, or the original if external/outside.
function resolveTarget(target, fromPath, isImage) {
  if (/^[a-z][a-z0-9+.-]*:/i.test(target) || target.startsWith('//')) return target;
  if (target.startsWith('#')) return blobUrl(fromPath) + target;
  const m = /^([^?#]*)([?#].*)?$/.exec(target);
  const p = m[1].startsWith('/') ? posix.normalize(m[1].slice(1)) : posix.join(posix.dirname(fromPath), m[1]);
  if (!p || p === '.' || p.startsWith('..')) return target;
  return (isImage ? RAW : BLOB) + p + (m[2] ?? '');
}

/** Rewrites relative links/images to absolute GitHub URLs, outside fenced code blocks and inline code. */
export function rewriteLinks(md, fromPath) {
  let fence = null;
  return md
    .split('\n')
    .map((line) => {
      const f = /^\s{0,3}(`{3,}|~{3,})/.exec(line);
      if (fence) {
        if (f && f[1][0] === fence[0] && f[1].length >= fence.length) fence = null;
        return line;
      }
      if (f) {
        fence = f[1];
        return line;
      }
      return line
        .split(/(`+[^`]*`+)/)
        .map((part, idx) => (idx % 2 ? part : rewritePart(part, fromPath)))
        .join('');
    })
    .join('\n');
}

function rewritePart(s, from) {
  return s
    .replace(/(!?)\[([^\]]*)\]\(\s*(<[^>]*>|[^)\s]+)((?:\s+(?:"[^"]*"|'[^']*'))?)\s*\)/g, (_, bang, text, target, title) => {
      const raw = target.startsWith('<') ? target.slice(1, -1) : target;
      return `${bang}[${text}](${resolveTarget(raw, from, bang === '!')}${title})`;
    })
    .replace(/^(\s{0,3}\[[^\]]+\]:\s*)(\S+)/, (_, pre, target) => pre + resolveTarget(target, from, false))
    .replace(/\b(href|src)=("([^"]*)"|'([^']*)')/g, (_, attr, q, d, sq) => {
      const t = d ?? sq;
      return `${attr}=${q[0]}${resolveTarget(t, from, attr === 'src')}${q[0]}`;
    });
}

function plainText(md) {
  return md
    .replace(/^\s{0,3}(?:`{3,}|~{3,}).*$/gm, '')
    .replace(/`/g, '')
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/\[([^\]]*)\]\[[^\]]*\]/g, '$1')
    .replace(/<[^>\n]+>/g, ' ')
    .replace(/^\s{0,3}#{1,6}\s+/gm, '')
    .replace(/\*+/g, '')
    .replace(/(^|\s)_+|_+(?=\s|$)/g, '$1')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, SEARCH_MAX);
}

// ---------- semver ----------

const semverParts = (v) => v.split('-')[0].split('.').map(Number);
const cmpSemver = (a, b) => {
  const [x, y] = [semverParts(a), semverParts(b)];
  for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] - y[i];
  return a === b ? 0 : a < b ? -1 : 1; // prerelease: plain string order, good enough
};

// ---------- build ----------

const git = (root, ...args) => execFileSync('git', ['-C', root, ...args], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
const readText = (p) => readFileSync(p, 'utf8').replace(/\r\n/g, '\n');
const listDir = (p) =>
  existsSync(p) ? readdirSync(p, { withFileTypes: true }).sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0)) : [];

// Files read by name must not be symlinks (could point outside the repo).
function noLink(root, rel) {
  try {
    if (lstatSync(join(root, rel)).isSymbolicLink()) fail(`${rel}: symbolic links are not allowed`);
  } catch (e) {
    if (e instanceof Fail) throw e;
  }
}

function readJson(root, rel) {
  noLink(root, rel);
  const abs = join(root, rel);
  if (!existsSync(abs)) fail(`${rel}: file not found`);
  try {
    return JSON.parse(readFileSync(abs, 'utf8'));
  } catch (e) {
    fail(`${rel}: invalid JSON (${e.message})`);
  }
}

const asPerson = (a) => (typeof a === 'string' ? { name: a } : a && a.name ? { name: a.name, ...(a.url ? { url: a.url } : {}) } : null);

export function buildIndex(root, out) {
  const market = readJson(root, '.claude-plugin/marketplace.json');
  if (!Array.isArray(market.plugins)) fail('.claude-plugin/marketplace.json: "plugins" must be an array');
  const bodies = join(out, 'bodies');
  rmSync(bodies, { recursive: true, force: true });
  const writeBody = (rel, content) => {
    if (Buffer.byteLength(content) > BODY_MAX) fail(`${rel}: body exceeds ${BODY_MAX / 1024} KB`);
    const abs = join(bodies, rel);
    mkdirSync(dirname(abs), { recursive: true });
    writeFileSync(abs, content);
    return `bodies/${rel}`;
  };

  const plugins = [];
  const artifacts = [];
  const sources = new Map();
  const changelogReleases = [];

  for (const entry of market.plugins) {
    const name = entry?.name;
    if (typeof name !== 'string' || !SAFE_NAME.test(name)) fail(`.claude-plugin/marketplace.json: invalid plugin name ${JSON.stringify(name)}`);
    const pdir = `plugins/${name}`;
    const manifestRel = `${pdir}/.claude-plugin/plugin.json`;
    const manifest = readJson(root, manifestRel);
    if (manifest.name !== name) fail(`${manifestRel}: name "${manifest.name}" does not match marketplace entry "${name}"`);

    const doc = (file) => {
      noLink(root, `${pdir}/${file}`);
      const abs = join(root, pdir, file);
      if (!existsSync(abs)) {
        warn(`${pdir}/${file} is missing`);
        return null;
      }
      const text = readText(abs);
      return { text, path: writeBody(`plugins/${name}/${file}`, rewriteLinks(text, `${pdir}/${file}`)) };
    };
    const readme = doc('README.md');
    const changelog = doc('CHANGELOG.md');
    const compat = doc('COMPATIBILITY.md');
    const mins = compat ? [...compat.text.matchAll(/>=\s*v?(\d+\.\d+\.\d+)/g)].map((m) => m[1]).sort(cmpSemver) : [];

    if (changelog) {
      const parts = changelog.text.split(/^(?=## )/m).slice(1);
      for (const part of parts) {
        const nl = part.indexOf('\n');
        const heading = (nl < 0 ? part : part.slice(0, nl)).trim();
        const hm = /^## (\d+\.\d+\.\d+[^\s]*) - (\d{4}-\d{2}-\d{2})$/.exec(heading);
        if (!hm) {
          warn(`${pdir}/CHANGELOG.md: skipping heading "${heading}"`);
          continue;
        }
        const notes = rewriteLinks(nl < 0 ? '' : part.slice(nl + 1), `${pdir}/CHANGELOG.md`).trim();
        changelogReleases.push({ plugin: name, version: hm[1], date: hm[2], notesMarkdown: notes || null, tag: null, tagUrl: null });
      }
    }

    const artifactIds = [];
    const addArtifact = (kind, file, label) => {
      const rel = `${pdir}/${file}`;
      noLink(root, rel);
      const fm = parseFrontmatter(readText(join(root, rel)));
      const d = fm?.data ?? {};
      if (!fm) fail(`${rel}: missing frontmatter`);
      for (const k of ['name', 'description']) {
        if (typeof d[k] !== 'string' || !d[k].trim()) fail(`${rel}: frontmatter "${k}" is missing or empty`);
      }
      if (!SAFE_NAME.test(d.name)) fail(`${rel}: invalid ${label} name "${d.name}"`);
      const body = rewriteLinks(fm.body, rel);
      const isAgent = kind === 'agent';
      const tools = isAgent ? (Array.isArray(d.tools) ? d.tools : typeof d.tools === 'string' ? d.tools.split(',').map((s) => s.trim()).filter(Boolean) : null) : null;
      const id = `${name}:${kind}:${d.name}`;
      if (sources.has(id)) fail(`duplicate artifact id "${id}": ${sources.get(id)} and ${rel}`);
      sources.set(id, rel);
      artifactIds.push(id);
      artifacts.push({
        id,
        kind,
        name: d.name,
        plugin: name,
        pluginVersion: manifest.version,
        description: d.description.trim(),
        invocation: isAgent ? `${name}:${d.name}` : `/${name}:${d.name}`,
        manualOnly: !isAgent && d['disable-model-invocation'] === 'true',
        model: isAgent && typeof d.model === 'string' ? d.model : null,
        tools,
        bodyPath: writeBody(`artifacts/${name}/${kind}/${d.name}.md`, body),
        githubUrl: blobUrl(rel),
        searchText: plainText(body),
      });
    };
    for (const s of listDir(join(root, pdir, 'skills'))) {
      if (s.isDirectory() && existsSync(join(root, pdir, 'skills', s.name, 'SKILL.md'))) addArtifact('skill', `skills/${s.name}/SKILL.md`, 'skill');
    }
    for (const a of listDir(join(root, pdir, 'agents'))) {
      if ((a.isFile() || a.isSymbolicLink()) && a.name.endsWith('.md')) addArtifact('agent', `agents/${a.name}`, 'agent');
    }

    const deps = (Array.isArray(manifest.dependencies) ? manifest.dependencies : [])
      .map((x) => (typeof x === 'string' ? { name: x, range: '*' } : { name: x.name, range: x.version }))
      .filter((x) => typeof x.name === 'string');
    plugins.push({
      id: name,
      name,
      version: manifest.version,
      description: manifest.description ?? null,
      author: asPerson(manifest.author),
      keywords: Array.isArray(manifest.keywords) ? manifest.keywords : [],
      dependencies: deps,
      requiredBy: [],
      installCommand: `/plugin install ${name}@${market.name}`,
      githubUrl: `${TREE}main/${pdir}`,
      compatibilityPath: compat?.path ?? null,
      compatibilityMin: mins[0] ?? null,
      readmePath: readme?.path ?? null,
      changelogPath: changelog?.path ?? null,
      artifactIds,
      searchText: readme ? plainText(readme.text) : '',
    });
  }

  for (const p of plugins) {
    p.requiredBy = plugins.filter((o) => o.dependencies.some((d) => d.name === p.name)).map((o) => o.name).sort();
  }

  // releases: CHANGELOG entries merged with git tags
  const releases = new Map(changelogReleases.map((r) => [`${r.plugin}@${r.version}`, r]));
  let commit = null;
  try {
    commit = git(root, 'rev-parse', 'HEAD').trim() || null;
    const names = new Set(plugins.map((p) => p.name));
    const refs = git(root, 'for-each-ref', 'refs/tags', '--format=%(refname:short)%09%(creatordate:unix)');
    if (!refs.trim()) warn('no git tags found');
    for (const line of refs.split('\n').filter(Boolean)) {
      const [ref, unix] = line.split('\t');
      const tm = /^(.+)--v(\d+\.\d+\.\d+[^\s]*)$/.exec(ref);
      if (!tm || !names.has(tm[1])) continue;
      const r = releases.get(`${tm[1]}@${tm[2]}`) ?? {
        plugin: tm[1],
        version: tm[2],
        date: unix ? new Date(Number(unix) * 1000).toISOString().slice(0, 10) : null,
        notesMarkdown: null,
        tag: null,
        tagUrl: null,
      };
      r.tag = ref;
      r.tagUrl = TREE + ref;
      releases.set(`${r.plugin}@${r.version}`, r);
    }
  } catch {
    warn('git unavailable; continuing without tags/commit');
  }
  const releaseList = [...releases.values()].sort(
    (a, b) =>
      (a.date === b.date ? 0 : a.date === null ? 1 : b.date === null ? -1 : a.date < b.date ? 1 : -1) ||
      (a.plugin < b.plugin ? -1 : a.plugin > b.plugin ? 1 : 0) ||
      cmpSemver(b.version, a.version),
  );

  const order = new Map(plugins.map((p, i) => [p.name, i]));
  const kindOrder = { skill: 0, agent: 1 };
  artifacts.sort(
    (a, b) =>
      order.get(a.plugin) - order.get(b.plugin) || kindOrder[a.kind] - kindOrder[b.kind] || (a.name < b.name ? -1 : a.name > b.name ? 1 : 0),
  );

  const index = {
    schemaVersion: 1,
    marketplace: {
      name: market.name,
      owner: asPerson(market.owner),
      description: market.metadata?.description ?? market.description ?? null,
      repoUrl: REPO_URL,
    },
    plugins,
    artifacts,
  };
  const stats = {
    plugins: plugins.length,
    skills: artifacts.filter((a) => a.kind === 'skill').length,
    agents: artifacts.filter((a) => a.kind === 'agent').length,
    releases: releaseList.length,
    commit,
    generatedAt: new Date().toISOString(),
  };

  const files = { 'index.json': JSON.stringify(index), 'releases.json': JSON.stringify({ releases: releaseList }), 'stats.json': JSON.stringify(stats) };
  if (Buffer.byteLength(files['index.json']) > INDEX_MAX) fail(`index.json exceeds ${INDEX_MAX / 1024} KB`);
  mkdirSync(out, { recursive: true });
  for (const [f, c] of Object.entries(files)) writeFileSync(join(out, f), c);
  return { index, releases: releaseList, stats, sizes: Object.fromEntries(Object.entries(files).map(([f, c]) => [f, Buffer.byteLength(c)])) };
}

function main() {
  const args = process.argv.slice(2);
  let rootArg = null;
  let outArg = null;
  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--out') outArg = args[++i];
    else rootArg = args[i];
  }
  const root = resolve(rootArg ?? join(dirname(fileURLToPath(import.meta.url)), '..'));
  const out = resolve(outArg ?? join(root, 'site/public'));
  try {
    const { sizes, index } = buildIndex(root, out);
    for (const [f, n] of Object.entries(sizes)) console.log(`${f}: ${(n / 1024).toFixed(1)} KB`);
    let largest = { p: '-', n: 0 };
    const walk = (d) => {
      for (const e of listDir(d)) {
        const p = join(d, e.name);
        if (e.isDirectory()) walk(p);
        else if (statSync(p).size > largest.n) largest = { p: p.slice(out.length + 1), n: statSync(p).size };
      }
    };
    walk(join(out, 'bodies'));
    console.log(`largest body: ${largest.p} (${(largest.n / 1024).toFixed(1)} KB)`);
    console.log(`${index.plugins.length} plugins, ${index.artifacts.length} artifacts`);
  } catch (e) {
    if (!(e instanceof Fail)) throw e;
    console.error(`build-index: error: ${e.message}`);
    process.exit(1);
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();
