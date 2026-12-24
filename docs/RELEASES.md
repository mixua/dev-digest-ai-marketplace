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

- There is no `claude plugin rollback`.
- Official pattern: two marketplaces with different names pointing at different refs. `latest` = `main`; `stable` = pinned to a verified release.
- Planned: exact stable-channel setup and `scripts/rollback.sh` arrive with the first rollback rehearsal.
