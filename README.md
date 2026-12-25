# dev-digest-ai-marketplace

A Claude Code plugin marketplace for spec-driven development and architecture review, extracted from DevDigest. Plugins are versioned and released independently, with dependencies resolved through git tags.

## Quick start

```bash
claude plugin marketplace add mixua/dev-digest-ai-marketplace --scope project
claude plugin install sdd-engineering@dev-digest-ai-marketplace --scope project
```

Then run `/reload-plugins` in your session.

## Plugins

| Plugin | Description | Depends on |
|---|---|---|
| [engineering-standards](plugins/engineering-standards) | Eleven stack and concern skills for TypeScript backends, React frontends, PostgreSQL, security and diagrams, loaded on demand by other agents or by hand. | none |
| [research-tools](plugins/research-tools) | Read-only research agent: finds facts in the current repository or on the public web and reports them with citations. | none |
| [architecture-review](plugins/architecture-review) | Read-only architecture reviewer that audits code against the architecture rules documented in the repository itself. | engineering-standards |
| [sdd-engineering](plugins/sdd-engineering) | Spec-driven development chain: spec-creator, implementation-planner, implementer, plan-verifier, run-plan, workflow-retro and engineering-insights. | engineering-standards, research-tools, architecture-review |

## Catalog

Browse the catalog at <https://mixua.github.io/dev-digest-ai-marketplace/>. It is deployed from `main` by the `pages` workflow (Pages source is already set to GitHub Actions; forks must enable it once in Settings -> Pages).

Local dev:

```bash
cd site && npm ci && npm run dev   # http://localhost:5173/dev-digest-ai-marketplace/
```

## Repository layout

```
.claude-plugin/marketplace.json   catalog
plugins/<name>/                   one directory per plugin
scripts/                          checker, index builder, tests, release and rollback scripts
site/                             catalog web app (Vite + React)
docs/                             guidelines, security, releases
```

## Docs

- [CONTRIBUTING.md](CONTRIBUTING.md)
- [docs/PLUGIN-GUIDELINES.md](docs/PLUGIN-GUIDELINES.md)
- [docs/RELEASES.md](docs/RELEASES.md)
- [docs/SECURITY.md](docs/SECURITY.md)
- [docs/COST-BASELINE.md](docs/COST-BASELINE.md)

## Validation

CI runs `claude plugin validate --strict` plus our own checks (`scripts/check-marketplace.mjs`). No model calls.
