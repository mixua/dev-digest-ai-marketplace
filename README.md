# dev-digest-ai-marketplace

A Claude Code plugin marketplace for spec-driven development and architecture review, extracted from DevDigest. Plugins are versioned and released independently, with dependencies resolved through git tags.

## Quick start

```bash
claude plugin marketplace add mixua/dev-digest-ai-marketplace --scope project
claude plugin install sdd-engineering@dev-digest-ai-marketplace --scope project
```

Then run `/reload-plugins` in your session.

## Plugins

| Plugin | Description |
|---|---|

No plugins published yet.

## Repository layout

```
.claude-plugin/marketplace.json   catalog
plugins/<name>/                   one directory per plugin
scripts/                          checker, tests, release script
docs/                             guidelines, security, releases
```

## Docs

- [CONTRIBUTING.md](CONTRIBUTING.md)
- [docs/PLUGIN-GUIDELINES.md](docs/PLUGIN-GUIDELINES.md)
- [docs/RELEASES.md](docs/RELEASES.md)
- [docs/SECURITY.md](docs/SECURITY.md)

## Validation

CI runs `claude plugin validate --strict` plus our own checks (`scripts/check-marketplace.mjs`). No model calls.
