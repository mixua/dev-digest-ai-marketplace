# sdd-engineering

Spec-driven development chain for any repository: write a spec, plan it, implement the plan in
parallel, then gate the result. Every step is human-triggered; nothing runs on its own.

## Use case

You want a repeatable path from a feature request to verified code, with written artifacts at each
step. The plugin discovers the target repo's conventions (artifact folders, test commands,
architecture docs) instead of assuming any.

## Components

| Component | Kind | Purpose |
|---|---|---|
| `spec-creator` | agent | Asks blocking questions first, then writes a spec with EARS acceptance criteria (`AC-N`). |
| `implementation-planner` | agent | Reads the spec, traces every AC to a task, records verification commands with their source, writes only the plan. |
| `implementer` | agent | Implements one plan task inside its owned paths and runs only the plan's commands; reports `unverified` when none exist. |
| `plan-verifier` | agent | Read-only; reports each AC as `verified`, `partial`, `missing` or `unverified` with evidence. |
| `run-plan` | skill | Dispatches implementers in dependency order, then runs the gate and a fix loop bounded by `max-fix` (default 3). Never pushes, merges, opens PRs or tags. |
| `workflow-retro` | skill | Retrospective of a multi-agent run. Manual only: `/sdd-engineering:workflow-retro`. |
| `engineering-insights` | skill | Appends durable insights to the nearest `INSIGHTS.md`; writes nothing when there is none. |

## Requirements

- Claude Code >= 2.1.110 (>= 2.1.269 to run the evals); see `COMPATIBILITY.md`.
- Dependencies, installed automatically: `engineering-standards`, `research-tools`, `architecture-review` (each `^1.0.0`).

## Installation

```bash
claude plugin marketplace add mixua/dev-digest-ai-marketplace
claude plugin install sdd-engineering@dev-digest-ai-marketplace
```

## Quick start

Inputs and where artifacts land:

| Step | You provide | Artifact |
|---|---|---|
| Spec | the request (plus design links or docs) | `docs/specs/YYYY-MM-DD-<slug>.md`, or the location your repo docs name |
| Plan | the spec path, the execution mode | `docs/plans/YYYY-MM-DD-<slug>.md`, or the location your repo docs name |
| Run | `plan:<path>`, optional `base:<ref>`, `max-fix:<n>` | code changes in your working tree (uncommitted) |
| Retro (optional) | `/sdd-engineering:workflow-retro` | ledger at the repo's retro convention, else `docs/retros/ledger.md` |

Each agent states the path it chose and why. You review and commit yourself.

```mermaid
sequenceDiagram
  actor U as User
  participant S as spec-creator
  participant P as implementation-planner
  participant R as run-plan
  participant I as implementer
  participant G as gate (architecture-reviewer, plan-verifier)
  U->>S: feature request
  S-->>U: blocking questions, then spec
  U->>P: spec path
  P-->>U: plan with verification commands
  U->>R: /sdd-engineering:run-plan plan:<path>
  R->>I: tasks in DAG order
  I-->>R: report (verified / unverified / blocked)
  R->>G: review in parallel
  G-->>R: findings, per-AC status
  R-->>U: summary; fix loop up to max-fix
```

## Verification

Behaviour evals live in `evals/` (8 cases; each builds its repo with its own `fixture.sh`, which requires `--scaffold`). They make real model calls, so they are
manual only and not run in CI. Costs tokens:

```bash
claude plugin eval . --eval-dir plugins/sdd-engineering/evals --scaffold --allow-tools Write Edit
```

Evals load only the target plugin and do not resolve `dependencies`, so each case lists the dependency plugin dirs in `plugins:`; run the suite from a repo checkout. Bash is left out of `--allow-tools` where the machine's sandbox cannot run Bash-granting cases; implementer/verifier commands are then not executed and are reported unverified.

Static checks (free): `claude plugin validate plugins/sdd-engineering --strict`.

## Support

Open an issue at https://github.com/mixua/dev-digest-ai-marketplace/issues.
