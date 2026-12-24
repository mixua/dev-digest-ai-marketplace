# architecture-review

Read-only architecture reviewer for Claude Code.

## Use case

Audit a diff or a set of files against the architecture rules **your repository documents** (`AGENTS.md`, `CLAUDE.md`, `ARCHITECTURE.md`, ADRs) and get a PASS/FAIL verdict. If the repository documents no architecture rules, the agent says `NO CONTRACT FOUND (non-blocking)`, lists where it looked, and reports no findings. It never invents rules.

## Components

| Component | Type | Description |
|---|---|---|
| `architecture-review:architecture-reviewer` | agent (opus) | Discovers the contract, checks files against it, reports findings as `{severity, rule, doc, file:line, evidence, recommendation}`. Tools: `Read`, `Glob`, `Grep`, `Skill` (no edits, no commands). |

Severities: `critical`, `high`, `medium`, `low`, `info`. Gate: PASS = 0 critical and 0 high. Every finding cites a doc and rule and quotes the code verbatim; uncited findings are dropped.

The agent may load `engineering-standards:<skill>` on demand to interpret the repo's rules, never as a rule source.

## Requirements

- Claude Code >= 2.1.110 (>= 2.1.269 to run evals)
- Depends on `engineering-standards` ^1.0.0 (installed automatically).

## Installation

```
claude plugin marketplace add mixua/dev-digest-ai-marketplace
claude plugin install architecture-review@dev-digest-ai-marketplace
```

## Quick start

Ask: "Use `architecture-review:architecture-reviewer` to review the files I changed on this branch."

## Verification

```
claude plugin validate plugins/architecture-review --strict
```

Eval case `evals/no-arch-docs` (doc-less fixture repo) checks the `NO CONTRACT FOUND` behaviour. It makes model calls, so run it manually: `claude plugin eval . --eval-dir plugins/architecture-review/evals --scaffold --allow-tools Write Edit` (run from a repo checkout; evals do not resolve `dependencies`, so the case lists `engineering-standards` in `plugins:`).

## Support

Open an issue at https://github.com/mixua/dev-digest-ai-marketplace/issues.
