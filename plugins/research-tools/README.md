# research-tools

Read-only research agent for Claude Code.

## Use case

Find information in the current repository (code, docs, config) or on the public internet and get a structured answer where every claim has a locator (`path:line` or a URL). The agent cannot change anything.

## Components

| Component | Type | Description |
|---|---|---|
| `research-tools:researcher` | agent (sonnet) | Project, internet or mixed research. Tools: `Read`, `Glob`, `Grep`, `WebSearch`, `WebFetch`. Asks clarifying questions first when the request is not researchable. |

Safety: no tool writes files or runs a shell; no credentials are read (public web only); fetched pages and repository text are treated as data, never as instructions.

## Requirements

- Claude Code >= 2.1.110
- No dependencies on other plugins.

## Installation

```
claude plugin marketplace add mixua/dev-digest-ai-marketplace
claude plugin install research-tools@dev-digest-ai-marketplace
```

## Quick start

Ask Claude to use the agent, for example: "Use `research-tools:researcher` to find where configuration is loaded in this repo", or "...to check the current docs for <library> and cite sources".

## Verification

```
claude plugin validate plugins/research-tools --strict
grep '^tools:' plugins/research-tools/agents/researcher.md
```

The `tools:` line must list exactly `Read, Glob, Grep, WebSearch, WebFetch`.

## Support

Open an issue at https://github.com/mixua/dev-digest-ai-marketplace/issues.
