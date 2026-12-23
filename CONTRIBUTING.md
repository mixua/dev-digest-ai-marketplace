# Contributing

## Layout

- `.claude-plugin/marketplace.json`: the catalog
- `plugins/<name>/`: one directory per plugin
- `scripts/`: checker (`check-marketplace.mjs`), its tests, `release.sh`
- `docs/`: guidelines, security, releases
- `.github/`: CI and PR template

## Add a plugin

1. Create `plugins/<name>/` (kebab-case).
2. Add `.claude-plugin/plugin.json` (see [docs/PLUGIN-GUIDELINES.md](docs/PLUGIN-GUIDELINES.md)).
3. Add `README.md`, `CHANGELOG.md`, `COMPATIBILITY.md`.
4. Add an entry to `.claude-plugin/marketplace.json`: `name` and `source: "./plugins/<name>"`, no `version`.
5. Run the checks below.

## Local checks

```bash
claude plugin validate . --strict
claude plugin validate plugins/<name> --strict
node --test 'scripts/*.test.mjs'
node scripts/check-marketplace.mjs
BASE_REF=origin/main node scripts/check-marketplace.mjs
```

## Load locally without installing

```bash
claude --plugin-dir ./plugins/<name> --plugin-dir ./plugins/<other>
```

Repeat `--plugin-dir` per plugin.

## Release

See [docs/RELEASES.md](docs/RELEASES.md).

## PR checklist

- [ ] validate --strict green
- [ ] Version bumped + CHANGELOG for changed plugins
- [ ] No secrets, absolute paths or personal memory
- [ ] Cross-plugin references namespaced
- [ ] English only
- [ ] Markdown reviewed as code

## Review

CODEOWNERS owner approval is required.
