# Plugin guidelines

## Layout

```
plugins/<name>/
├── .claude-plugin/plugin.json
├── agents/                  # <agent>.md
├── skills/<skill>/
│   ├── SKILL.md
│   ├── references/
│   └── scripts/
├── evals/                   # optional: <case>/{case.yaml,prompt.md}
├── README.md
├── CHANGELOG.md
└── COMPATIBILITY.md         # supported Claude Code versions, known limits
```

## Manifest

Required fields: `name`, `version`, `description`, `author`, `keywords`, `dependencies` (semver ranges).

```json
{
  "name": "architecture-review",
  "version": "1.0.0",
  "description": "Read-only architecture reviewer.",
  "author": { "name": "mixua", "url": "https://github.com/mixua" },
  "keywords": ["architecture", "review"],
  "dependencies": [{ "name": "engineering-standards", "version": "^1.0.0" }]
}
```

The version lives in `plugin.json` only; never in the `marketplace.json` entry.

## Naming

kebab-case. Plugin name == directory name == marketplace entry name.

## Dependencies

- Declare them in `plugin.json` with semver ranges.
- Reference other plugins' components namespaced: `plugin:skill`, `plugin:agent`.
- No `../` paths that leave the plugin directory.
- No dependencies on other marketplaces.

## Paths and state

- `${CLAUDE_PLUGIN_ROOT}`: plugin files; changes on every update.
- `${CLAUDE_PLUGIN_DATA}`: persistent state; survives updates.
- `${CLAUDE_SKILL_DIR}`: the skill's own directory.
- Never store state in the plugin root.

## Agent tools

Least privilege: give agents only the tools they need, read-only where possible.

## Never in a plugin

- Secrets or credentials
- Personal memory
- Caches
- Absolute paths
- Local experiments
- Single-feature specs
- Product-specific module names
- A `CLAUDE.md` in the plugin root

## README sections

Use case, components, requirements, installation, quick start, verification, support.
