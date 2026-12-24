# Spec: Marketplace catalog site   |   Spec ID: SPEC-2026-12-23-marketplace-catalog-site   |   Status: draft
Supersedes: none

## Problem & why
The marketplace (`mixua/dev-digest-ai-marketplace`) has 4 plugins with 14 skills and 6 agents, but the only way to discover them is to browse the repo tree and read manifests by hand. A user asking "I need a skill for X" cannot search across plugins, skills, agents and their content, and cannot see versions, dependencies, release notes or the exact install command in one place. HW08 Phase 5 requires a static catalog on GitHub Pages that answers this with no backend.

## Goals / Non-goals
- Goal: full-text search over every plugin, skill and agent (name, description, keywords, README, SKILL.md / agent body) returning cards.
- Goal: detail pages for plugins and artifacts whose version, dependencies and composition match the manifests exactly.
- Goal: one-click copy of the correct install command; a What's new feed and a Getting started page.
- Goal: built and deployed automatically from `main`; validated on every PR.
- Non-goal: backend, accounts, ratings, reviews, download/install counters, analytics.
- Non-goal: light theme (dark-only this release), localisation beyond English (but every UI string lives in one translations file so a locale can be added later).
- Non-goal: search facets, sort controls, a ⌘K command palette.
- Non-goal: any prototype/sample data. Only entries derived from this repo are shown.

## Out of scope
- Plugin content, manifests, `scripts/check-marketplace.mjs`, `scripts/release.sh` — read, never changed by this feature.
- Rollback / stable-channel tooling — Getting started only links to `docs/RELEASES.md`.
- Hooks, commands, MCP servers as artifact kinds — no plugin ships them today (see Open questions).
- Custom domain, PR preview deployments — not needed for HW; follow-ups.
- Enabling Pages in repo Settings (source = GitHub Actions) — a manual one-time owner step, documented, not automated.

## Inputs and provenance
| Input | Provenance | If absent |
|---|---|---|
| Plugin list | `[deterministic: .claude-plugin/marketplace.json plugins[]]` | build fails (AC-3) |
| name, version, description, author, keywords, dependencies | `[deterministic: plugins/<p>/.claude-plugin/plugin.json]` — the single version source | missing/unparseable file or name mismatch → build fails (AC-3); missing optional field → shown as "—" |
| Owner | `[deterministic: marketplace.json owner]` | shown as "—" |
| README | `[deterministic: plugins/<p>/README.md]` | build warns; page shows "No README" (AC-21) |
| CHANGELOG | `[deterministic: plugins/<p>/CHANGELOG.md`, headings `## <semver> - <YYYY-MM-DD>`]` | build warns; no release entries from it (AC-29) |
| Compatibility | `[deterministic: plugins/<p>/COMPATIBILITY.md]` | section shows "Not documented" |
| Skills | `[deterministic: plugins/<p>/skills/*/SKILL.md` frontmatter + body]` | plugin has no skills group |
| Agents | `[deterministic: plugins/<p>/agents/*.md` frontmatter (name, description, model, tools) + body]` | plugin has no agents group |
| Release tags | `[deterministic: git tags matching <plugin>--v<semver>` + tag date]` | none / git unavailable → feed uses CHANGELOG only, no tag links (AC-28) |
| Commit SHA, build time | `[deterministic: git HEAD, clock at build]` | SHA omitted |

No model calls anywhere (build or runtime).

## User stories
- US-1: As a Claude Code user, I want to describe what I need and get matching plugins, skills and agents, so that I find the right artifact without reading the repo.
- US-2: As a user, I want a plugin page with version, owner, compatibility, dependencies and contents, so that I know what I install and what it pulls in.
- US-3: As a user, I want a skill/agent page with its invocation and full instructions, so that I know how to call it.
- US-4: As a user, I want to copy the exact install command, so that installation is one paste.
- US-5: As a user, I want a release feed, so that I see what changed and which tag it maps to.
- US-6: As a new user, I want copyable setup/update steps, so that I can add the marketplace and update safely.
- US-7: As the maintainer, I want the catalog rebuilt from the repo and deployed on every merge to `main`, and checked on every PR, so that it never drifts from the manifests.
- US-8: As a keyboard or screen-reader user, I want every action reachable and announced.

## Acceptance criteria (EARS)

### Index builder (US-7)
- AC-1: WHEN the index build runs, the system **shall** produce `index.json`, `releases.json`, `stats.json` and a `bodies/` tree in the site's public assets, derived only from repository files and git tags.   _(observable: clean checkout → files exist; no file outside `plugins/`, `.claude-plugin/`, git is read)_
- AC-2: The index **shall** contain exactly one plugin entry per `marketplace.json` entry, one skill entry per `skills/*/SKILL.md`, one agent entry per `agents/*.md`, and no other entries.   _(observable: today 4 / 14 / 6; test compares counts with the filesystem)_
- AC-3: IF a listed plugin's `plugin.json` is missing or unparseable, its `name` differs from the marketplace entry, or an artifact lacks frontmatter `name` or `description`, THEN the build **shall** exit non-zero naming the file.   _(observable: fixture test per case)_
- AC-4: The plugin entry's `version` and `dependencies` (name + range) **shall** equal the values in that plugin's `plugin.json` byte-for-byte.   _(observable: test diffs index vs manifests)_
- AC-5: The builder **shall** parse frontmatter including folded/literal block scalars (`>` / `|`) and list values, and store the body without frontmatter.   _(observable: `run-plan` description is a single non-empty string, not `">"`)_
- AC-6: WHEN Markdown is written to `bodies/`, the builder **shall** rewrite relative links and image sources to absolute GitHub URLs on `main` at the file's own location.   _(observable: `[layer-map.md](layer-map.md)` in `onion-architecture` resolves to `.../blob/main/plugins/engineering-standards/skills/onion-architecture/layer-map.md`)_
- AC-7: The builder **shall** compute `requiredBy` for each plugin as the plugins that list it in `dependencies`.   _(observable: `engineering-standards.requiredBy` = `architecture-review`, `sdd-engineering`)_
- AC-8: The builder **shall** be deterministic: two runs on the same commit produce identical files except `stats.generatedAt`.   _(observable: run twice, diff)_
- AC-9: WHEN `npm run dev` or `npm run build` is run in the site directory, the system **shall** run the index build first.   _(observable: fresh clone, `npm run build` succeeds with no manual step)_

### Search (US-1)
- AC-10: The system **shall** index name, plugin name, description, keywords and body (README for plugins, SKILL.md / agent body for artifacts) with MiniSearch, weighting name > keywords > description > body, with prefix and fuzzy matching.   _(observable: query "spec" ranks `spec-creator` above entries that only mention it in body)_
- AC-11: WHEN the user searches a plugin name, the results **shall** include that plugin and every skill and agent it contains.   _(observable: `sdd-engineering` → plugin + 3 skills + 4 agents; `engineering-standards` → plugin + 11 skills — HW check)_
- AC-12: WHEN a query is submitted from the header or hero search, the system **shall** navigate to `#/search?q=<url-encoded query>` and render results; reloading that URL **shall** reproduce the same results.   _(observable: e2e reload test)_
- AC-13: Each result card **shall** show kind badge (plugin / skill / agent, colour-coded), name, version (of the plugin for artifacts), owning plugin for artifacts, description (clamped to 2 lines), and actions "Copy install" and "Open".   _(observable: card snapshot)_
- AC-14: IF the query is empty or whitespace, THEN the system **shall** list all entries grouped by kind (plugins, skills, agents) in name order.   _(observable: `#/search?q=` shows 24 cards)_
- AC-15: IF a query yields no results, THEN the system **shall** show an empty state with the query echoed, a hint to try fewer or other words, and a link to browse all.   _(observable: query `zzzqqq`)_
- AC-16: WHILE the user types, results **shall** update without a full page reload, at most once per 150 ms.   _(observable: manual / timer test)_

### Home (US-1, US-5)
- AC-17: The Home screen **shall** show a hero search, stat tiles for plugins, skills, agents and releases read from `stats.json`, the newest 5 release-feed items, a dependency graph of all plugins, and links to What's new and Getting started.   _(observable: tiles read 4 / 14 / 6 / N)_
- AC-18: Stat-tile numbers **shall** use the primary text colour with ≥ 4.5:1 contrast against the tile background.   _(observable: contrast check; fixes prototype bug of invisible numbers)_
- AC-19: The dependency graph **shall** draw one node per plugin and one directed edge per declared dependency, each node linking to its plugin page, with an equivalent text list for assistive technology.   _(observable: 4 nodes, 4 edges; screen reader reads the list)_

### Plugin detail `#/plugin/<name>` (US-2, US-4)
- AC-20: The plugin page **shall** show name, version, description, owner/author, compatibility (rendered COMPATIBILITY.md), dependencies with their ranges (each linking to that plugin), "Required by" (reverse), composition grouped by kind with counts and invocation, README, CHANGELOG, a Copy install control and a "View on GitHub" link to `plugins/<name>` on `main`.   _(observable: `sdd-engineering` page shows 3 deps with `^1.0.0`)_
- AC-21: IF the plugin has no README or CHANGELOG, THEN the page **shall** show "No README" / "No changelog yet" in that section instead of hiding it.   _(observable: fixture)_
- AC-22: Invocation **shall** be `/<plugin>:<skill>` for skills and `<plugin>:<agent>` for agents.   _(observable: `/sdd-engineering:run-plan`, `sdd-engineering:spec-creator`)_

### Artifact detail `#/artifact/<id>` (US-3)
- AC-23: The artifact page **shall** show a breadcrumb `Catalog / <plugin> / <name>`, kind badge, plugin version, description, invocation (copyable), for agents the `model` and `tools` frontmatter, the rendered body, and the owning plugin's install command with Copy install.   _(observable: `sdd-engineering:agent:spec-creator`)_
- AC-24: WHERE a skill declares `disable-model-invocation: true`, the page **shall** state that it runs only when invoked manually.   _(observable: `workflow-retro`)_

### Copy install (US-4)
- AC-25: WHEN the user activates Copy install, the system **shall** write exactly `/plugin install <plugin>@dev-digest-ai-marketplace` to the clipboard (no prompt char, no trailing newline) and show "Copied" for ≥ 2 s, announced via a polite live region.   _(observable: clipboard read in e2e — HW check)_
- AC-26: IF the clipboard API is unavailable or rejects, THEN the system **shall** select the command text and show "Press Ctrl+C / ⌘C to copy" instead of a silent failure.   _(observable: stub rejecting clipboard)_
- AC-27: Every copyable command (install, invocation, Getting started steps) **shall** use the same copy behaviour (AC-25, AC-26), copying the shown text exactly.

### What's new `#/whats-new` (US-5)
- AC-28: The feed **shall** list one item per (plugin, version) from CHANGELOG headings, merged with git tags `<plugin>--v<version>`; items with a tag **shall** link to `https://github.com/mixua/dev-digest-ai-marketplace/tree/<tag>`, items without a tag **shall** show an "untagged" marker and no link.   _(observable: today no tags → all 4 items untagged)_
- AC-29: IF a tag exists with no CHANGELOG entry, THEN the feed **shall** still show it with the tag date and "No changelog notes".   _(observable: fixture tag)_
- AC-30: The feed **shall** be ordered by date descending, ties by plugin name ascending, each item showing plugin (linked), version, date and rendered notes.

### Getting started `#/getting-started` (US-6)
- AC-31: The page **shall** show, as copyable steps in order: (1) `claude plugin marketplace add mixua/dev-digest-ai-marketplace --scope project`, (2) `claude plugin install sdd-engineering@dev-digest-ai-marketplace --scope project`, (3) run `/reload-plugins`; an Update section with `claude plugin marketplace update dev-digest-ai-marketplace`, then `claude plugin update sdd-engineering@dev-digest-ai-marketplace --scope project`, then `/reload-plugins`; and a short channels/rollback note linking to `docs/RELEASES.md` on GitHub.   _(observable: text matches RELEASES.md commands)_
- AC-32: The header **shall** link to Getting started and What's new from every screen.

### Routing (all)
- AC-33: The site **shall** use hash routes `#/`, `#/search?q=`, `#/plugin/<name>`, `#/artifact/<id>`, `#/whats-new`, `#/getting-started`, supporting back/forward and deep links under base path `/dev-digest-ai-marketplace/`.   _(observable: open each deep link directly on Pages)_
- AC-34: IF the route is unknown or names a plugin/artifact not in the index, THEN the system **shall** render a "Not found" view with links to Home and search, never a blank page.   _(observable: `#/plugin/nope`, `#/xyz`)_
- AC-35: WHEN the route changes, the system **shall** move focus to the new view's main heading and update `document.title`.
- AC-36: IF `index.json` fails to load or parse, THEN the system **shall** show an error view with a retry action.

### i18n
- AC-37: All user-visible UI strings **shall** come from a single English translations file; components **shall** contain no user-visible string literals.   _(observable: automated check in `site-build` fails on literal JSX text; content from the index is exempt)_

### Markdown safety
- AC-38: All Markdown (README, CHANGELOG, COMPATIBILITY, bodies, release notes) **shall** be rendered with marked and sanitized with DOMPurify before insertion; raw HTML that survives **shall** contain no scripts, event handlers, `javascript:`/`data:` URLs, iframes, or forms.   _(observable: fixture body with `<img onerror>` and `[x](javascript:alert(1))` renders inert)_
- AC-39: Every link to another origin **shall** open with `rel="noopener noreferrer"` (and `target="_blank"`).
- AC-40: IF a body file is missing or fails to load, THEN that section **shall** show "Content unavailable" with a GitHub link to the source file, and the rest of the page **shall** render.   _(observable: delete one body file)_
- AC-41: WHEN a body is very long, the system **shall** render it in full inside the page flow (no inner scroll trap), wrapping or horizontally scrolling code blocks and tables within their own container.   _(observable: longest SKILL.md, 360 px viewport, no page-level horizontal scroll)_

### CI / deploy (US-7)
- AC-42: The `validate` workflow **shall** have a separate job `site-build` that runs on every PR and installs locked site deps, builds the index and the site, and fails on any builder error, type error, i18n check failure or budget breach (AC-46).   _(observable: separate status check "site-build" on PRs)_
- AC-43: WHEN a commit lands on `main`, a Pages workflow **shall** build index + site with full git history/tags and deploy `site/dist` to GitHub Pages, with permissions limited to `contents: read`, `pages: write`, `id-token: write`, and non-cancelling per-branch concurrency.   _(observable: Actions run; site live at `https://mixua.github.io/dev-digest-ai-marketplace/`)_
- AC-44: The Pages workflow **shall** also be runnable manually (workflow_dispatch) so a new tag can be reflected without a commit.
- AC-45: Generated `index.json`, `releases.json`, `stats.json`, `bodies/` and `site/dist/` **shall not** be committed.   _(observable: `.gitignore` already covers them; `git status` clean after build)_

### Performance budget
- AC-46: The build **shall** fail if `index.json` exceeds 400 KB uncompressed, the entry JS exceeds 200 KB gzip, or any single body exceeds 256 KB.   _(observable: build script prints sizes)_
- AC-47: Search over the full index **shall** return results in < 50 ms per query (p95) on a mid-range laptop; Home **shall** be interactive in < 2.5 s on a "Fast 3G"-throttled cold load.   _(observable: Lighthouse / performance.now() log; measured results and method in Amendment 1)_
- AC-48: Bodies **shall** be fetched lazily, only when a detail page needs them.

### Accessibility (US-8)
- AC-49: All text and UI component colours **shall** meet WCAG 2.1 AA contrast (4.5:1 text, 3:1 large text and non-text UI) in the dark theme, including `faint` (#5f6672) only for non-essential decoration.   _(observable: axe run with 0 contrast violations)_
- AC-50: Every interactive element **shall** be keyboard-reachable in DOM order with a visible focus indicator of ≥ 3:1 contrast; icon-only buttons **shall** have an accessible name.   _(observable: tab-through; axe 0 serious/critical)_
- AC-51: Kind **shall** be conveyed by text in the badge, not colour alone.

### Visual design
- AC-52: The site **shall** use the approved dark palette (bg #0b0c0f, elev #101217, elev2 #161920, border #23262f, text #e8eaef, dim #98a0ae, faint #5f6672; plugin blue, skill green, agent violet) and IBM Plex Sans / Mono self-hosted with the site, falling back to system sans/mono; no fonts or scripts from third-party origins at runtime.   _(observable: network panel shows only same-origin requests)_

## Edge cases
- No git tags yet (true today) → feed from CHANGELOG only, all "untagged" → AC-28.
- git unavailable / shallow clone without tags in CI → treated as no tags with a build warning; Pages workflow fetches full history → AC-28, AC-43.
- Tag without CHANGELOG entry → AC-29. CHANGELOG entry whose heading does not match `## <semver> - <date>` → skipped with build warning → AC-28.
- Plugin without CHANGELOG / README / COMPATIBILITY → AC-21, Inputs table.
- Empty / whitespace search → AC-14. No results → AC-15. Query with regex or special chars → treated as text (MiniSearch tokenizes; no regex built from input) → AC-10.
- Unknown route / unknown plugin / unknown artifact id → AC-34.
- Missing body file at runtime (partial deploy) → AC-40. Index load failure → AC-36.
- Very long README / SKILL.md, wide tables, long code lines → AC-41, AC-46.
- Relative links and images inside Markdown → AC-6. Hostile HTML in Markdown → AC-38.
- Folded YAML descriptions (`description: >`) → AC-5. Extra frontmatter keys (`metadata`, `category`, `risk`, `version`) → ignored, not shown → accepted: no handling.
- Same name for a skill and an agent in one plugin → distinct ids include kind → Contracts.
- Dependency range not satisfied by the in-repo version → shown verbatim; the CI checker owns validity → accepted: no handling.
- Plugin directory not listed in marketplace.json → not indexed (checker already fails CI) → AC-2.
- Clipboard blocked → AC-26.
- Direct load of a deep link on Pages → hash routing means the server always serves `index.html` → AC-33.

## Non-functional
- Performance: AC-46, AC-47, AC-48.
- Security: AC-38, AC-39, AC-52 (no third-party runtime origins); no secrets or tokens in the site or workflows beyond the built-in `GITHUB_TOKEN`/OIDC; site deps installed from a committed lockfile; recommended CSP via meta tag `default-src 'self'; img-src 'self' https: data:; style-src 'self' 'unsafe-inline'; object-src 'none'; base-uri 'self'` (see Open questions).
- Accessibility: WCAG 2.1 AA (AC-49–AC-51), focus management (AC-35), copy feedback announced (AC-25).

## Cross-module interactions
Repository content → index builder (Node, build time) → static assets → browser app (runtime). CI runs the same build; Pages serves the result. Failure contract: builder errors fail CI and block deploy (the previous deployment stays live); runtime load failures degrade per section (AC-36, AC-40).

```mermaid
flowchart LR
  repo[(marketplace.json · plugin.json · README · CHANGELOG · COMPATIBILITY · SKILL.md · agents)] --> builder[Index builder]
  tags[(git tags plugin--vX.Y.Z)] --> builder
  builder -->|index.json, releases.json, stats.json, bodies/| vite[Site build]
  vite -->|site/dist| pr{Event}
  pr -->|PR| check[validate: site-build status]
  pr -->|push main / manual| pages[pages workflow → GitHub Pages]
  pages --> browser[Browser: hash router, MiniSearch, marked+DOMPurify]
  browser -->|lazy fetch| bodies[bodies/*]
```

## Contracts
All JSON is UTF-8, produced at build time, read-only at runtime. Paths are relative to the site base.

`index.json`
- `schemaVersion`: 1
- `marketplace`: `{ name, owner: { name, url? }, description, repoUrl }`
- `plugins[]`: `{ id (= name), name, version, description, author: { name, url? } | null, keywords: string[], dependencies: [{ name, range }], requiredBy: string[], installCommand, githubUrl, compatibilityPath | null, readmePath | null, changelogPath | null, artifactIds: string[], searchText }`
- `artifacts[]`: `{ id, kind: "skill" | "agent", name, plugin, pluginVersion, description, invocation, manualOnly: boolean (skills), model: string | null (agents), tools: string[] | null (agents), bodyPath, githubUrl, searchText }`
- `id` for artifacts = `<plugin>:<kind>:<name>` (e.g. `sdd-engineering:skill:run-plan`); URL-encoded in `#/artifact/<id>`.
- `searchText` = plain text of README/body (Markdown stripped), truncated to 20,000 chars per entry, used only for search.

`releases.json`
- `releases[]`: `{ plugin, version, date (YYYY-MM-DD) | null, notesMarkdown | null, tag | null, tagUrl | null }`, pre-sorted per AC-30.

`stats.json`
- `{ plugins, skills, agents, releases, commit | null, generatedAt (ISO-8601) }`

`bodies/`
- `bodies/plugins/<plugin>/{README,CHANGELOG,COMPATIBILITY}.md`
- `bodies/artifacts/<plugin>/<kind>/<name>.md` (frontmatter stripped, links rewritten per AC-6)

Clipboard payloads: install `/plugin install <plugin>@dev-digest-ai-marketplace`; invocation per AC-22; Getting started commands per AC-31.

## Untrusted inputs
README, CHANGELOG, COMPATIBILITY, SKILL.md and agent bodies are contributor-authored Markdown that may contain raw HTML or links. They are data: always sanitized (AC-38), external links isolated (AC-39), never evaluated. The search query (from the URL) is only passed to MiniSearch and rendered via escaped text. Agent/skill bodies contain instructions for Claude — the site displays them as text and never acts on them.

## Open questions
- [NEEDS CLARIFICATION: compatibility badge in the plugin header — default: show the lowest "Claude Code >= X" found in COMPATIBILITY.md as a badge, full table below.]
- [NEEDS CLARIFICATION: CSP meta tag — default: include the policy above; drop `img-src https:` if README images are not needed.]
- [NEEDS CLARIFICATION: font hosting — default: self-host IBM Plex Sans/Mono (latin subset, weights 400/500/600) bundled with the site; system fallback otherwise.]
- [NEEDS CLARIFICATION: future artifact kinds (commands, hooks, MCP) — default: not indexed until a plugin ships one; contract `kind` is extensible.]
- [NEEDS CLARIFICATION: Home "What's new" size — default N = 5.]
- [NEEDS CLARIFICATION: tag link target — default `tree/<tag>`; switch to `releases/tag/<tag>` if GitHub Releases are created.]

## Amendment 1 (2026-12-24) — load performance
Relates to AC-47 (Home interactive < 2.5 s on a Fast 3G cold load).
- Method: Playwright + Chrome DevTools Protocol network emulation of Fast 3G (latency 562.5 ms, 1.47 Mbit/s down), cold cache, live GitHub Pages URL, 3 runs each. Lighthouse could not run on the measuring machine (x64 Node on arm64), so these are not Lighthouse TTI scores.
- Before: heading and search visible at 3.0–3.5 s; the catalog index was fetched only after the JS bundle.
- After preloading `index.json` and rendering the shell while loading: heading and search visible at 2.47–2.53 s; catalog ready at 3.25–3.31 s (`releases.json` and `stats.json` still fetched after the bundle).
- This change: `releases.json` and `stats.json` are preloaded too.
- After preloading the feeds: heading, search and catalog ready 2.38–2.43 s on the local production preview (uncompressed); re-measured on the live site after deploy
- Remaining critical path: the 112 KB (gzip) entry bundle. Lazy-loading the Markdown libraries is the next lever, deferred.
