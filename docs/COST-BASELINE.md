# Cost baseline: sdd-engineering

Cost of one successful SDD workflow (spec, then plan) before and after one optimization, with the quality gate that decides whether the optimization is accepted.

## Setup

| Item | Value |
|---|---|
| Plugins | `engineering-standards`, `research-tools`, `architecture-review`, `sdd-engineering`, all 1.0.0 (unreleased), loaded with `--plugin-dir` |
| Baseline commit | `c8a39f8b08e4983ba0e8b118e47a40a73438e47a` |
| After commit | `a8f3784632c885781d61964551a632d239884bb1` |
| Claude Code | 2.1.357 |
| Models | main session `claude-sonnet-5-5`; `spec-creator` and `implementation-planner` run on `claude-opus-5-5` (their `model: opus`) |
| Runs | 3 before, 3 after, identical prompt, repo fixture and flags |
| Tools | `Read, Glob, Grep, Write, Edit, Skill, Agent`; Bash disallowed (the measuring machine cannot sandbox Bash, see `plugins/sdd-engineering/COMPATIBILITY.md`) |
| Isolation | `--setting-sources project --strict-mcp-config --no-session-persistence`; fresh repo per run. User-level skills (20) and built-in Claude Code plugins still load; they are identical in both series |
| Prices checked | 2026-12-24, https://platform.claude.com/docs/en/about-claude/pricing (USD per MTok: Sonnet 5.5 input 2, output 10, 5m cache write 2.50, 1h cache write 4, cache read 0.10; Opus 5.5 input 4, output 20, 5m cache write 5, 1h cache write 8, cache read 0.20) |

**Scenario.** In a small Python CLI repo (the `spec-writes` eval fixture: `pytest`, `ruff`, `AGENTS.md`, `docs/architecture.md`), the user asks for a spec and a plan for `netsec export` using the SDD workflow, with five decisions given up front (CSV header, `--since` with `h`/`d` and exit 2 on invalid input, header-only empty result, no evidence or raw logs, `pytest` + `ruff` as done criteria). Spec goes to `docs/specs/netsec-export.md`, plan to `docs/plans/netsec-export.md`.

**Success** (all must hold, checked on the written files): spec exists with AC-1 to AC-5 and EARS criteria, no code blocks; plan exists, references AC-1 to AC-5 and `pytest`; both agents were dispatched (`Agent` calls >= 2).

**Source of numbers.** `claude -p --output-format stream-json`: `total_cost_usd` and `modelUsage` from the result event (includes subagents), tool calls counted from the stream, latency as wall-clock between the first and last event. These are Claude Code's list-price **estimates**; the runs were billed to a subscription, so reconcile with provider billing before treating them as spend.

## Baseline (`c8a39f8`)

| run | success | cost USD | wall s | input | output | cache read | cache write | turns | tool calls | agents | retries |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | yes | 0.805 | 168 | 22 | 19536 | 200820 | 81015 | 3 | 17 | 2 | 0 |
| 2 | yes | 0.690 | 149 | 30 | 18465 | 273797 | 60853 | 5 | 17 | 2 | 0 |
| 3 | yes | 0.714 | 164 | 32 | 19539 | 297493 | 61595 | 6 | 18 | 2 | 0 |

Pass rate 3/3. Total $2.209. Median cost $0.714, p95 $0.805. Median latency 164 s, p95 168 s. No critical errors or false negatives. Opus (the two agents) is 89% of the cost; its output tokens (the spec and plan text) are the largest single part.

**Cost per successful workflow: $0.736** ($2.209 / 3).

## The one change

Remove duplicated instructions and keep each detail in one place that loads on demand (`docs/PLUGINS-SPEC.md`, Amendment 4). Model, routing, tools and triggers unchanged.

- `spec-creator` and `implementation-planner` no longer preload `engineering-standards:mermaid-diagram`; one line tells them to load it when a diagram is needed.
- The artifact-location rule is stated once in full (spec-creator); the planner keeps a three-line plan variant.
- `implementer` and `run-plan` refer to the planner's plan template instead of repeating its fields.
- The `run-plan` and `workflow-retro` READMEs became short pointers to their `SKILL.md` (no runtime effect).

## After (`a8f3784`)

| run | success | cost USD | wall s | input | output | cache read | cache write | turns | tool calls | agents | retries |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | yes | 1.044 | 235 | 34 | 29501 | 304283 | 86468 | 5 | 19 | 2 | 0 |
| 2 | yes | 0.649 | 157 | 30 | 18491 | 252886 | 53158 | 5 | 17 | 2 | 0 |
| 3 | yes | 0.671 | 174 | 24 | 19461 | 230711 | 53180 | 3 | 18 | 2 | 0 |

Pass rate 3/3. Total $2.364. Median cost $0.671, p95 $1.044. Median latency 174 s, p95 235 s. No critical errors or false negatives.

**Cost per successful workflow: $0.788** ($2.364 / 3).

## Comparison

| Metric | Before | After | Change |
|---|---|---|---|
| Pass rate | 3/3 | 3/3 | none |
| Cost per successful workflow | $0.736 | $0.788 | +7% |
| Median cost | $0.714 | $0.671 | -6% |
| p95 cost | $0.805 | $1.044 | +30% (one long run) |
| Median latency | 164 s | 174 s | +6% |
| Median cache write tokens | 61,595 | 53,180 | -14% |
| Median output tokens | 19,536 | 19,461 | none |

After-run 1 wrote a longer spec and plan (29.5k output tokens against about 19k in the other five runs); that single run drives the higher total, p95 and latency.

## Quality gate

| Check | Result |
|---|---|
| Scenario success, both series | 6/6; all six plans follow the planner template (`## Verification commands` with a `source` column, `AC -> task -> verification` rows for AC-1 to AC-5) |
| `spec-clarifies` (after, 3 runs) | 1.00 / 1.00 / 1.00 |
| `spec-writes` (after, 3 runs) | 1.00 / 1.00 / 1.00 |
| `run-plan-dispatch-and-gate` (after, 3 runs) | 1.00 / 1.00 / 1.00 |
| `plan-reads-spec` (after, 3 runs) | Not a clean gate. Its LLM judge only saw the main session's summary, so it was replaced by deterministic checks on the plan file. Those checks then showed the main session often writes the plan itself instead of dispatching `implementation-planner` when the prompt names no agent. This is independent of this change (both series delegated and followed the template); the trigger is fixed separately |
| Critical false negatives added | none |

## Verdict

**Not accepted as a cost optimization.** The structural effect is real: dropping the preloaded diagram skill cuts the agents' cache-write tokens by about 14% (about 8k Opus tokens, about $0.04 per run). But with three runs the cost and latency differences are inside run-to-run noise, driven by how long the agents' output is, and cost per successful workflow rose because of one long run. The change is kept for maintainability (one home per instruction, smaller prompts) because the quality gate shows no regression.

**Where the money goes.** About 90% of the cost is the two Opus agents, and the largest part of that is their output (the documents themselves). The next lever is model routing (for example `implementation-planner` on Sonnet), which is a separate experiment with its own quality gate; it was deliberately not combined with this change.

## Reproduce

Run from a checkout of this repository on the commit under test, 3 times each:

```bash
# fresh fixture repo per run
WORK=$(mktemp -d) && (cd "$WORK" && bash <repo>/plugins/sdd-engineering/evals/spec-writes/fixture.sh)
cd "$WORK" && claude -p "<scenario prompt>" \
  --plugin-dir <repo>/plugins/engineering-standards --plugin-dir <repo>/plugins/research-tools \
  --plugin-dir <repo>/plugins/architecture-review --plugin-dir <repo>/plugins/sdd-engineering \
  --setting-sources project --strict-mcp-config --no-session-persistence --model sonnet \
  --allowedTools 'Read,Glob,Grep,Write,Edit,Skill,Agent' --disallowedTools Bash --permission-mode acceptEdits \
  --output-format stream-json --verbose > run.jsonl
```

The scenario prompt is the paragraph under *Setup*, with the spec and plan paths above. Quality gate: `claude plugin eval . --eval-dir plugins/sdd-engineering/evals --case <case> --scaffold --allow-tools Write Edit --runs 3 --ablation none --model sonnet --judge-model haiku`.
