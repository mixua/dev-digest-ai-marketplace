# Run Plan skill

Implementation Plan executor. One command takes an **already-approved** plan and drives it to
reviewed code: it dispatches the implementer and reviewer agents, keeps its own context lean (only
short agent reports), and resolves review comments in a bounded fix loop.

Spec authoring (`spec-creator`) and planning (`implementation-planner`) are run **separately and
manually** beforehand. This command starts from the plan.

## What it does

Runs in the main session as the **orchestrator**. It never implements or reviews itself: it spawns
the agents, runs independent ones concurrently, and resolves architecture-review and traceability
comments through a bounded fix loop. It never pushes, merges, opens a PR or creates a tag.

```
args: plan:<path>  [base:<ref>]  [mode:multi|single]  [max-fix:N]
  └─ read plan (tasks, DAG, owned paths, execution mode, verification commands)
       └─ sdd-engineering:implementer xN   (multi-agent by DAG / non-overlapping owned paths, or single-agent)
            └─ architecture-review:architecture-reviewer ‖ sdd-engineering:plan-verifier   (parallel, read-only)
                 └─ fix loop x<=max-fix   (implementer fixes critical/high + missing/partial, then re-review changed files)
                      └─ final report  +  "review the diff and commit yourself"
```

## When to invoke

- `/sdd-engineering:run-plan plan:<path-to-plan>` (optionally `base:main`, `mode:single`, `max-fix:2`)
- Phrases: "run the plan", "execute the plan", "implement this plan".

## Inputs

| Token | Meaning | Default |
|-------|---------|---------|
| `plan:<path>` | Approved Implementation Plan. **Required.** | none |
| `base:<ref>` | Ref for the changed-file diff | discovered from `refs/remotes/origin/HEAD`, else implementer reports |
| free-text prose | Notes/constraints for this run | none |
| `mode:multi` / `mode:single` | Override the plan's Execution mode | read from plan |
| `max-fix:<n>` | Cap on the fix loop | `3` |

## Agents orchestrated

| Stage | Agent | Role |
|-------|-------|------|
| Build | `sdd-engineering:implementer` xN | One task each; parallel by non-overlapping owned paths; self-verifies with the plan's commands |
| Review | `architecture-review:architecture-reviewer` | Structural rules from the repo's own architecture docs (read-only) |
| Review | `sdd-engineering:plan-verifier` | Requirement traceability / completeness (read-only) |
| Fix | `sdd-engineering:implementer` xN | Resolve critical/high + missing/partial findings |

Models are set in each agent's frontmatter. `spec-creator` and `implementation-planner` are not
invoked here.

## Guardrails

- Starts from a plan; never authors a spec or a plan.
- Never pushes, merges, opens a PR or creates tags; the human reviews the diff and commits.
- The fix loop is bounded by `max-fix`; remaining findings are reported for a human.
- A reviewer verdict of `NO CONTRACT FOUND` is non-blocking; `unverified` ACs are reported, not looped.
- Concurrent implementers must own non-overlapping paths.
- The orchestrator keeps only short agent reports in context.

## File structure

```
run-plan/
├── SKILL.md     orchestrator: phased execution algorithm + bounded fix loop
└── README.md    this file
```
