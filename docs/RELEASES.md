# Releases

## Versioning (SemVer, per plugin)

- Patch: fixes, wording.
- Minor: backward-compatible behavior change or a new component.
- Major: removed or renamed component, or breaking inputs.

## Tags

`<plugin>--v<version>`, created only by `claude plugin tag` through `scripts/release.sh`. Tags are immutable.

A released version never changes: once `<plugin>--v<version>` exists, any change to that plugin needs a version bump and a CHANGELOG entry (CI enforces this). A version that has no tag yet may still change before its release.

## Release order

Dependencies first: `engineering-standards`, `research-tools`, `architecture-review`, then `sdd-engineering`.

## Checklist

- [ ] `CHANGELOG.md` updated
- [ ] Version bump merged to `main`
- [ ] CI green
- [ ] Evals green
- [ ] Commit SHA recorded

Then run `scripts/release.sh <plugin>` (dry run) and `scripts/release.sh <plugin> --push`.

## Install and update (consumers)

```bash
claude plugin marketplace add mixua/dev-digest-ai-marketplace --scope project
claude plugin install sdd-engineering@dev-digest-ai-marketplace --scope project
claude plugin list --json
```

Update is two operations, then reload:

```bash
claude plugin marketplace update dev-digest-ai-marketplace
claude plugin update sdd-engineering@dev-digest-ai-marketplace --scope project
```

Then run `/reload-plugins` in the session.

## Channels and rollback

There is no `claude plugin rollback`. Channels are two marketplaces with different `name` values pointing at different refs of this repo:

| Channel | Marketplace name | Ref |
|---|---|---|
| latest | `dev-digest-ai-marketplace` | `main` |
| stable | `dev-digest-ai-marketplace-stable` | branch `stable` |

`stable` is the commit of the verified release tags plus one commit that renames the catalog. Only the catalog `name` in `.claude-plugin/marketplace.json` differs from the release.

### Move `stable` to a new verified release (maintainer)

```bash
git switch -C stable <plugin>--v<version>
# edit .claude-plugin/marketplace.json: name -> dev-digest-ai-marketplace-stable
git commit -am "chore(stable): stable channel at <plugin> v<version>"
git push --force-with-lease origin stable
```

### Roll back a consumer to stable

Run from the consumer project root. `scripts/rollback.sh` prints these commands (dry run) and runs them with `--apply`:

```bash
claude plugin uninstall sdd-engineering@dev-digest-ai-marketplace --scope project
claude plugin prune --scope project -y
claude plugin marketplace add mixua/dev-digest-ai-marketplace#stable --scope project
claude plugin install sdd-engineering@dev-digest-ai-marketplace-stable --scope project
claude plugin list --json   # enabled at the scope, no errors
```

Then run `/reload-plugins` (or start a new session). `--smoke` additionally runs one short session in the project (costs tokens) and passes only if the session trace shows the channel's plugin and version loaded and a `spec-creator` dispatch. (`claude plugin eval` is not used here: the eval cases load their dependency plugins by repository path, which an installed copy does not have.) Options: `--scope project|local|user`, `--plugin <name>`.

### Return to latest

`scripts/rollback.sh --back [--apply]`, or manually:

```bash
claude plugin uninstall sdd-engineering@dev-digest-ai-marketplace-stable --scope project
claude plugin prune --scope project -y
claude plugin marketplace update dev-digest-ai-marketplace
claude plugin install sdd-engineering@dev-digest-ai-marketplace --scope project
claude plugin marketplace remove dev-digest-ai-marketplace-stable   # optional
```

### Notes

- `claude plugin prune --scope <s> --dry-run` lists auto-installed dependencies that are now orphaned.
- Our plugins keep no data in `${CLAUDE_PLUGIN_DATA}` and change no external state, so switching channels loses nothing.
- A project that commits `.claude/settings.json` should commit the channel switch too (`extraKnownMarketplaces` and `enabledPlugins` change).

### Rehearsal (2026-12-25)

Run in a consumer project (`mixua/netmon`, project scope) after `sdd-engineering` 1.1.0 was installed from latest:

| Step | Result |
|---|---|
| `scripts/rollback.sh --apply --smoke` | stable channel added (`#stable`), `sdd-engineering@dev-digest-ai-marketplace-stable` 1.0.0 installed with its three dependencies at 1.0.0; `claude plugin list --json`: all enabled, no errors; smoke OK (1.0.0 loaded, `spec-creator` dispatched) |
| `claude plugin prune --scope project --dry-run` | nothing to prune |
| `scripts/rollback.sh --back --apply` | back on latest: `sdd-engineering` 1.1.0, dependencies 1.0.0, no errors |
| `claude plugin marketplace remove dev-digest-ai-marketplace-stable` | stable channel removed; the project's committed `.claude/settings.json` unchanged |
