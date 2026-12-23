# Security

## Threat model

- Agents with shell access read `SKILL.md` and agent prompts as instructions. Review Markdown like code.
- Plugin scripts run as the user, with the user's permissions.

## Rules

- No secrets or credentials in manifests. Describe secret slots (names only) in the plugin README.
- No absolute local paths.
- Least-privilege agent tools.
- Every script is reviewed before merge.
- CI enforces: `claude plugin validate --strict`, entry/directory/name agreement, no `version` in marketplace entries, version bump + CHANGELOG on change, no absolute paths, no secret patterns.

## After a dangerous release

- Tags are never moved or deleted. Ship a fixed patch release.
- To deprecate or remove a plugin, add a `renames` entry in `marketplace.json` (`"name": null`).
- Point users to the stable channel (see [RELEASES.md](RELEASES.md)).
- Rotate any leaked credential at the provider and remove any persistence the release installed.

## Reporting

Open a private security advisory on the GitHub repository `mixua/dev-digest-ai-marketplace`.
