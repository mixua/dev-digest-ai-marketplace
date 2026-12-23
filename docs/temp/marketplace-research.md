# Marketplace research (temporary)

> Working notes for bootstrapping this repository. Delete once the plugins ship.
> Checked against Claude Code 2.1.357 docs on 2026-12-23. `claude plugin <cmd> --help` is authoritative for your CLI version.

## Official docs

| Topic | URL |
|---|---|
| Plugin manifest (`plugin.json`) | https://code.claude.com/docs/en/plugins/manifest-reference.md |
| Marketplace manifest (`marketplace.json`) | https://code.claude.com/docs/en/plugins/marketplace-reference.md |
| Create a marketplace | https://code.claude.com/docs/en/plugins/create-marketplace.md |
| Host and maintain (release channels, renames, auto-update) | https://code.claude.com/docs/en/plugins/host-marketplace.md |
| Plugin dependencies | https://code.claude.com/docs/en/plugins/dependencies.md |
| CLI reference | https://code.claude.com/docs/en/plugins/cli-reference.md |
| Plugin evals | https://code.claude.com/docs/en/plugin-evals.md |
| Loading and versions | https://code.claude.com/docs/en/plugins/loading.md |
| Troubleshooting (dependency errors) | https://code.claude.com/docs/en/plugins/troubleshooting.md |
| Org settings (`extraKnownMarketplaces`, `enabledPlugins`) | https://code.claude.com/docs/en/plugins/org.md |
| Telemetry | https://code.claude.com/docs/en/monitoring-usage |

## Facts that shape this repo

- **marketplace.json** requires `name`, `owner.name`, `plugins[]`. Each entry needs `name` + `source`; relative sources must start with `./`. The entry `name` must equal the plugin manifest `name`.
- **Version lives in `plugin.json` only.** If both declare it, `plugin.json` wins and validate warns. We never set `version` in marketplace entries.
- **Dependencies** are an array of `"name"` or `{ "name", "version" }` with npm semver ranges. Ranges resolve against git tags `<plugin-name>--v<version>` in the marketplace repo; untagged relative-path plugins fall back to the current copy.
- **Namespacing:** skills `plugin:skill`, agents `plugin:agent`.
- **Paths:** `${CLAUDE_PLUGIN_ROOT}` changes on every update (never store state there); `${CLAUDE_PLUGIN_DATA}` survives updates; `${CLAUDE_SKILL_DIR}` is the skill's own directory.
- **`claude plugin validate <path> --strict`** fails on warnings: unknown fields, missing description/version/author, non-kebab names, `CLAUDE.md` in a plugin root, version mismatch, empty `plugins` array. It reads local files only and needs no API key (verified locally with an empty `HOME`).
- **`claude plugin tag [path] [--dry-run] [--push]`** creates `<name>--v<version>`, validates first, checks that `plugin.json` and the marketplace entry agree, and refuses a dirty tree or an existing tag.
- **Release channels:** two marketplaces with different `name` values pointing at different refs of the same plugins. A catalog can be pinned on add: `claude plugin marketplace add owner/repo#ref`. Versions must differ between refs, otherwise clients keep the cached copy.
- **There is no `plugin rollback`.** Rollback = switch the user to a channel/ref that serves the older version, refresh the catalog, update the plugin, reload.
- **Update is two operations:** `claude plugin marketplace update <mkt>` refreshes the catalog; `claude plugin update <plugin>@<mkt> --scope project` updates the plugin. `/reload-plugins` applies it in a running session.
- **Auto-update** is off by default for third-party marketplaces; per marketplace via `extraKnownMarketplaces.<name>.autoUpdate` or the `/plugin` toggle.
- **`claude plugin eval`** (>= 2.1.269) runs `evals/<case>/{case.yaml,prompt.md}` with graders `regex`, `tool_used`, `tool_order`, `file_exists`, `llm`, `baseline`; `--ablation with-without` adds a no-plugin arm; `--runs` defaults to 3. It makes real model calls, so in CI it is manual only.
- **Telemetry:** `claude_code.cost.usage`, `claude_code.token.usage`, `claude_code.api_request` carry `plugin.name`; third-party names are redacted unless `OTEL_LOG_TOOL_DETAILS=1`.

## CI and hosting

- Install the CLI in Actions with `npm install -g @anthropic-ai/claude-code@<pinned>`; Anthropic's own marketplace CI (`anthropics/claude-plugins-official`, `validate-plugins.yml`) does the same without an API key.
- GitHub Pages: Settings -> Pages -> Source = GitHub Actions; `actions/upload-pages-artifact` + `actions/deploy-pages`, permissions `pages: write`, `id-token: write`; Vite `base: '/<repo>/'` for a project site.
- CODEOWNERS only blocks merges when "Require review from Code Owners" is enabled in a ruleset or branch protection.

## Practices adopted

1. Validate every manifest on every PR (official marketplace does this) and fail on warnings.
2. Our own checks for what the CLI does not cover: entry/directory/name agreement, version bump on change, no absolute paths, no secrets.
3. One source of truth per fact: version in `plugin.json`, composition in the plugin directory, catalog in `marketplace.json`.
4. Release dependencies before consumers; tags are immutable release pointers.
