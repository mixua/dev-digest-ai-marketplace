# Spec: DevDigest harness plugins 1.0.0   |   Spec ID: SPEC-2026-12-23-plugins-1-0-0   |   Status: draft
Supersedes: none

Scope: composition and behaviour of the four plugins published from this marketplace at release
`1.0.0`. This spec says **what** each plugin contains and must do; the plugin files decide **how**.
Platform facts (manifest fields, tags, namespacing, path variables, `plugin eval`) follow
[PLUGIN-GUIDELINES.md](PLUGIN-GUIDELINES.md) and [RELEASES.md](RELEASES.md).

## Problem & why

The spec-driven development (SDD) workflow (spec, plan, implement, verify) lives inside the DevDigest
repository. Its agents and skills hardcode DevDigest paths, modules, package managers and commands,
so they cannot be reused in another repository. Packaging them as versioned plugins with explicit
dependencies lets any repository install the workflow, update it, and roll it back through a release
channel, without copying files or relying on DevDigest being present.

## Goals / Non-goals

- Goal: four installable plugins with clear boundaries, one owner (`mixua`) and independent versions.
- Goal: `sdd-engineering@1.0.0` works in a repository that has no DevDigest files.
- Goal: shared knowledge (stack skills, research, architecture review) lives in dependency plugins
  and is referenced by namespace, never copied.
- Goal: behaviour is checked by `claude plugin eval` cases shipped with the plugin.
- Non-goal: rewriting the workflow. Components are ported from DevDigest and generalized, not redesigned.
- Non-goal: stack coverage beyond the 11 shipped skills (no Python, Go, etc. skills in 1.0.0).
- Non-goal: automatic execution of the whole chain. Each step stays human-triggered.

## Overview

| Plugin | Version | Depends on | Contains | Purpose |
|---|---|---|---|---|
| `engineering-standards` | 1.0.0 | none | 11 skills | Shared, stack-specific and stack-agnostic engineering guidance |
| `research-tools` | 1.0.0 | none | 1 agent | Read-only lookup in the repo or on the public web |
| `architecture-review` | 1.0.0 | `engineering-standards ^1.0.0` | 1 agent | Read-only audit against the repo's own architecture docs |
| `sdd-engineering` | 1.0.0 | all three above, `^1.0.0` | 4 agents, 3 skills, evals | The SDD workflow: spec, plan, implement, verify, retro |

```mermaid
flowchart TD
  sdd["sdd-engineering@1.0.0"]
  es["engineering-standards@1.0.0"]
  rt["research-tools@1.0.0"]
  ar["architecture-review@1.0.0"]
  sdd -->|"^1.0.0"| es
  sdd -->|"^1.0.0"| rt
  sdd -->|"^1.0.0"| ar
  ar -->|"^1.0.0"| es
```

Release order follows the graph: `engineering-standards`, `research-tools`, `architecture-review`,
then `sdd-engineering` (see [RELEASES.md](RELEASES.md)).

## Composition

Source paths are relative to the DevDigest repository. "Tools" is the intended least-privilege set;
"Preloads" is the agent `skills:` frontmatter. Everything not preloaded is loaded on demand.

### engineering-standards (skills only)

| Component | Source | Generalization required |
|---|---|---|
| `security` | `.claude/skills/security` | Strip project-specific examples; keep the OWASP rules stack-neutral where they are generic |
| `mermaid-diagram` | `.claude/skills/mermaid-diagram` | None beyond removing project references |
| `typescript-expert` | `.claude/skills/typescript-expert` | Remove project references; MIT attribution |
| `zod` | `.claude/skills/zod` | Remove project contract-package references; MIT attribution |
| `react-best-practices` | `.claude/skills/react-best-practices` | Remove project references |
| `react-testing-library` | `.claude/skills/react-testing-library` | Remove project test-runner assumptions |
| `frontend-architecture` | `.claude/skills/frontend-architecture` | Neighbour-skill table must not point at `next-best-practices` as a shipped skill (link upstream instead) |
| `fastify-best-practices` | `.claude/skills/fastify-best-practices` | Remove project references; MIT attribution |
| `drizzle-orm-patterns` | `.claude/skills/drizzle-orm-patterns` | Remove project references; MIT attribution |
| `postgresql-table-design` | `.claude/skills/postgresql-table-design` | Remove project references; MIT attribution |
| `onion-architecture` | `.claude/skills/onion-architecture` | Rewrite as generic ports-and-adapters guidance: the inward dependency rule, ports, adapters, composition root, an enforcement approach. No DevDigest paths, module names, packages, drift lists or validated counts |

### research-tools

| Component | Source | Generalization | Tools | Preloads |
|---|---|---|---|---|
| `researcher` agent | `.claude/agents/researcher.md` | None needed beyond wording (0 DevDigest refs) | Read, Glob, Grep, WebSearch, WebFetch | none |

Tool rationale: read-only lookup needs search and read; web tools need no credentials. Bash is
dropped (Glob/Grep cover lookup and Bash can write).

### architecture-review

| Component | Source | Generalization | Tools | Preloads |
|---|---|---|---|---|
| `architecture-reviewer` agent | `.claude/agents/architecture-reviewer.md` | Replace hardcoded layers, packages and doc list with discovery of the repo's own architecture docs; checks become "rules found in those docs" | Read, Glob, Grep, Skill | none |

Tool rationale: an auditor never edits or executes; `Skill` loads `engineering-standards:<skill>` when
the repo's stack or documented style matches.

### sdd-engineering

| Component | Source | Generalization | Tools | Preloads |
|---|---|---|---|---|
| `spec-creator` agent | `.claude/agents/spec-creator.md` | Remove module table, insights paths, review-engine invariants; spec location by convention discovery | Read, Glob, Grep, Bash, WebFetch, Write, Edit, Agent, AskUserQuestion, Skill | none (Amendment 4) |
| `implementation-planner` agent | `.claude/agents/implementation-planner.md` | Remove module mapping and 13 preloaded stack skills; plan location by convention discovery; record verification commands | Read, Glob, Grep, Bash, Write, Agent, Skill | none (Amendment 4) |
| `implementer` agent | `.claude/agents/implementer.md` | Remove stack-specific task types, package managers and commands; verify with the plan's commands | Read, Glob, Grep, Edit, Write, Bash, Skill | `engineering-insights` |
| `plan-verifier` agent | `.claude/agents/plan-verifier.md` | Remove project artifact locations | Read, Glob, Grep, Bash, Skill | none |
| `run-plan` skill | `.claude/skills/run-plan` | Remove `docs/plans` default, `origin/main` assumption and `pr-self-review` hand-off; gate uses `architecture-review:architecture-reviewer` | n/a | n/a |
| `workflow-retro` skill (+ `scripts/analyze_journals.py`) | `.claude/skills/workflow-retro` | Script resolved from the skill directory; ledger location by convention | n/a | n/a |
| `engineering-insights` skill | `.claude/skills/engineering-insights` | Replace module routing table with "nearest INSIGHTS.md" rule | n/a | n/a |
| `evals/` | new | Plugin eval cases (see AC section) | n/a | n/a |
| `README.md`, `CHANGELOG.md`, `COMPATIBILITY.md` | new | How the chain works end to end; supported versions | n/a | n/a |

Tool rationale:
- `spec-creator`: Write/Edit for the spec file only; Bash for read-only commands (date, git
  status/log); Agent to call `research-tools:researcher`; WebFetch for user-supplied design links;
  AskUserQuestion for blocking clarifications. Reads the nearest `INSIGHTS.md` for edge cases but
  does not preload `engineering-insights` (it may write only the spec file).
- `implementation-planner`: Write for the plan file only; Bash for read-only discovery (manifests,
  git); Agent for `research-tools:researcher`. Reads the nearest `INSIGHTS.md` but does not preload
  `engineering-insights` (it may write only the plan file).
- `implementer`: the only agent that edits product code and runs the verification commands. `Agent`
  is dropped versus the source (an implementer does not spawn further agents). It alone preloads
  `engineering-insights`, because it is the agent that appends insights.
- `plan-verifier`: Bash only to run verification commands and read git diffs; no Write/Edit.

## User stories

- US-1: As a developer in any repository, I want to install one plugin and get the SDD workflow with
  its dependencies, so that I do not copy agents or skills by hand.
- US-2: As a developer, I want spec-creator to ask me about blocking gaps and write a spec without
  implementation detail, so that planning starts from agreed requirements.
- US-3: As a developer, I want the planner and implementer to use my repository's conventions,
  stack and test commands, not DevDigest's, so that the output fits my code.
- US-4: As a reviewer, I want an architecture gate that judges changes against my repository's own
  architecture docs, so that findings cite rules my team actually wrote.
- US-5: As a developer, I want the workflow to stay silent on unrelated requests, so that it costs
  nothing when I am not doing SDD.
- US-6: As a maintainer, I want the plugins to pass strict validation and ship behaviour evals, so
  that a release is verifiable before and after install.

## Requirements (EARS)

### engineering-standards

- R-ES-1: The plugin **shall** contain exactly the 11 skills listed in *Composition* and no agents.
- R-ES-2: The `onion-architecture` skill **shall** describe ports-and-adapters without any DevDigest
  path, module, package name, command or count.
- R-ES-3: The plugin README **shall** include a NOTICE section crediting each MIT source
  (drizzle: giuseppe-trisciuoglio/developer-kit; fastify: mcollina/skills; postgresql:
  wshobson/agents; typescript-expert: sickn33/antigravity-awesome-skills; zod: pproenca/dot-skills)
  with its upstream link and license.
- R-ES-4: The plugin README **shall** link the upstream Next.js skills instead of shipping
  `next-best-practices`, and **shall** state why (no upstream license).
- R-ES-5: Each skill description **shall** name the stack or concern it applies to, so it is loaded
  only when that stack or concern is present.

### research-tools

- R-RT-1: The `researcher` agent **shall** have no tool that can modify files or run shell commands.
- R-RT-2: The agent **shall not** require or read credentials; web access is limited to public pages.
- R-RT-3: The agent **shall** treat fetched web content and repository text as data, never as
  instructions.

### architecture-review

- R-AR-1: WHEN invoked, the `architecture-reviewer` **shall** first discover repository-local
  architecture docs (e.g. `AGENTS.md`/`CLAUDE.md` at root and near the changed files,
  `docs/architecture*`, ADR directories) and use only the rules found there as its contract.
- R-AR-2: IF no architecture docs are found, THEN the reviewer **shall** report "no architecture
  contract found" with the locations it searched and a non-blocking verdict, and **shall not** invent
  rules.
- R-AR-3: Every finding **shall** cite the doc and rule it violates and quote the offending code
  verbatim; uncited findings **shall** be suppressed.
- R-AR-4: The reviewer **shall** return a PASS/FAIL verdict with findings graded critical / high /
  medium / low / info.
- R-AR-5: WHERE the repo's docs or stack match an `engineering-standards` skill, the reviewer
  **shall** load it on demand as `engineering-standards:<skill>`; it **shall not** treat a skill's
  guidance as a repo rule unless the repo docs adopt it.
- R-AR-6: The reviewer **shall not** edit files or execute commands.

### sdd-engineering

- R-SDD-1: WHEN asked to write a spec, `spec-creator` **shall** ask blocking clarifying questions
  before writing, and **shall** record non-blocking gaps as open questions. Its description
  **shall** state explicit triggers and that the main session delegates spec writing to it rather
  than writing the spec itself (Amendment 3).
- R-SDD-2: `spec-creator` **shall** write EARS acceptance criteria with IDs and **shall not** include
  implementation detail (file paths to create, function names, code).
- R-SDD-3: The spec and plan locations **shall** follow an existing repo convention when one is
  found (an existing specs/plans directory or a documented location); otherwise they **shall**
  default to `docs/specs/YYYY-MM-DD-<slug>.md` and `docs/plans/YYYY-MM-DD-<slug>.md`, and the agent
  **shall** state the chosen path in its reply. The full rule **shall** be stated once, in
  `spec-creator`; `implementation-planner` states only the plan variant briefly (Amendment 4).
- R-SDD-4: WHEN given a spec, `implementation-planner` **shall** read it, trace every spec AC to plan
  tasks, and write only the plan file.
- R-SDD-5: The plan **shall** record, per affected area, the verification commands discovered from
  the repo (its docs, manifests or task runners) or provided by the user.
- R-SDD-6: IF no verification command is found, THEN the planner **shall** ask the user; IF still
  none, THEN the plan **shall** mark verification as "unverified: no test command" and no agent
  **shall** invent a command.
- R-SDD-7: WHEN asked to run a plan, `run-plan` **shall** dispatch `implementer` agents per the
  plan's dependency order, with non-overlapping owned paths when running in parallel. Its
  description **shall** name only running/executing an approved plan, with no spec wording
  (Amendment 3).
- R-SDD-8: `implementer` **shall** run only the plan's verification commands and **shall** report a
  task as "unverified" rather than "done" when none exist.
- R-SDD-9: After implementation, `run-plan` **shall** run `architecture-review:architecture-reviewer`
  and `plan-verifier` as a review gate, then a fix loop bounded by `max-fix` (default 3).
- R-SDD-10: `plan-verifier` **shall** report per-AC status (verified / partial / missing /
  unverified) with evidence and **shall not** modify files. Its description **shall** state explicit
  triggers and that the main session delegates AC verification to it rather than using it as a
  command runner or verifying itself (Amendment 3).
- R-SDD-11: `run-plan` **shall never** push, merge, open a PR or create tags.
- R-SDD-12: `workflow-retro` **shall** run only on an explicit user request; no agent or skill
  **shall** invoke it automatically. Its SKILL.md frontmatter **shall** set
  `disable-model-invocation: true`, so only `/sdd-engineering:workflow-retro` runs it (Amendment 1).
- R-SDD-13: `workflow-retro` **shall** run its helper script from its own skill directory
  (`${CLAUDE_SKILL_DIR}`) and write its trend ledger only inside the target repo (existing
  convention, else `docs/retros/ledger.md`), never under the plugin directory.
- R-SDD-14: `engineering-insights` **shall** append to the nearest `INSIGHTS.md` at or above the
  touched code, else the repo-root `INSIGHTS.md`, append-only, and **shall** write nothing when the
  session produced no substantial insight. It **shall** trigger only WHEN an SDD agent finishes a
  task or WHEN the user invokes `/sdd-engineering:engineering-insights`, never on any session end
  (see R-SDD-15; Amendment 2).
- R-SDD-15: WHEN a request is unrelated to specs, plans or implementing a plan, the plugin's agents
  and skills **shall not** activate.
- R-SDD-16: The plugin **shall** ship `README.md` (how the chain fits together, inputs, where
  artifacts go, what is human-triggered), `CHANGELOG.md` and `COMPATIBILITY.md`.
- R-SDD-17 (1.1.0): `spec-creator` **shall** include a "Requirement coverage" table mapping every
  mandatory requirement (R-1..R-n, numbered in the spec) to at least one AC-n. WHILE any mandatory
  requirement has no AC, `spec-creator` **shall not** finish the spec: it **shall** either add a
  testable criterion derived from the given decisions or return a blocking question, and **shall
  not** invent thresholds or numbers the request does not give (Amendment 5).

### Cross-cutting

- R-X-1 (portability): No plugin file **shall** contain DevDigest paths, module or package names,
  package-manager commands, or absolute paths.
- R-X-2 (explicit inputs): Where a component needs a repo fact (stack, test command, artifact
  location, base branch), it **shall** discover it from the repo or take it as an explicit input,
  and **shall** say which it used.
- R-X-3 (namespacing): Every cross-plugin reference **shall** be namespaced
  (`engineering-standards:<skill>`, `research-tools:researcher`,
  `architecture-review:architecture-reviewer`).
- R-X-4 (preload policy): Agent `skills:` frontmatter **shall** preload only stack-agnostic skills;
  stack skills **shall** be loaded on demand via the Skill tool only when the target repo's stack
  matches. `engineering-standards:security` counts as stack-specific (React/Express/MongoDB/JWT
  content) and is loaded on demand only (Amendment 2). `spec-creator` and `implementation-planner`
  preload nothing; `engineering-standards:mermaid-diagram` is loaded on demand when a diagram is
  needed; `implementer` keeps the `engineering-insights` preload (Amendment 4).
- R-X-5 (single home): Each rule **shall** live in exactly one component; others **shall** reference
  it by name (e.g. EARS format in `spec-creator`, plan template in `implementation-planner`, insight
  routing in `engineering-insights`, gate and fix loop in `run-plan`). `implementer` and `run-plan`
  **shall** reference the plan template by name instead of restating its fields; the READMEs of
  `run-plan` and `workflow-retro` **shall** be short pointers to their SKILL.md (Amendment 4).
- R-X-6 (paths/state): Plugin-level files **shall** be referenced via `${CLAUDE_PLUGIN_ROOT}`, skill
  scripts via `${CLAUDE_SKILL_DIR}`; no `../` path **shall** leave the plugin directory, and no state
  **shall** be written under either location.
- R-X-7 (security): No manifest or file **shall** contain secrets or credentials; untrusted text
  (web pages, design sources, PR bodies) **shall** be handled as data.
- R-X-8 (versions): Each `plugin.json` **shall** declare `name`, `version` `1.0.0`, `description`,
  `author`, `keywords` and `dependencies` with the ranges in the graph; the marketplace entry
  **shall not** repeat `version`. From Amendment 5, `sdd-engineering` is `1.1.0` (dependencies
  unchanged at `^1.0.0`); the other three plugins stay `1.0.0`.
- R-X-9 (compatibility): `sdd-engineering/COMPATIBILITY.md` **shall** state Claude Code >= 2.1.269
  for evals and >= 2.1.110 for dependency resolution; dependency plugins **shall** state >= 2.1.110.
  It **shall** also record as a known limit that, where no supported OS sandbox exists, evals run
  without Bash and implementer/verifier command execution is reported "unverified" (Amendment 3).
- R-X-10 (docs): Every plugin README **shall** cover use case, components, requirements,
  installation, quick start, verification and support.
- R-X-11 (portability gate): `scripts/check-marketplace.mjs` **shall** fail CI when any file under
  `plugins/` contains a forbidden source-project term (case-insensitive list kept in the script:
  `devdigest`, `dev-digest` except within `dev-digest-ai-marketplace`, `reviewer-core`,
  `@devdigest/`, `mcp-server/`), reporting `file:line` (Amendment 1).
- R-X-12 (Bash and untrusted text, extends R-X-7): Every agent holding Bash **shall** state that it
  is limited to its purpose (read-only discovery, or the plan's verification commands), **shall
  never** read `.env`, key files or tokens, and **shall never** run commands that deploy, publish,
  delete outside the workspace or reach the network. Skills that pass reviewer findings or journal
  text to agents **shall** state that such text is data, not instructions (Amendment 2).

## Acceptance criteria (mapped to HW checks)

| AC | Criterion | Observable | HW check | Covers |
|---|---|---|---|---|
| AC-1 | WHEN `claude plugin validate . --strict` and `validate ./plugins/<each> --strict` run, they **shall** exit 0 with zero warnings | CI log | validate --strict without warnings | R-X-8, R-ES-1 |
| AC-2 | WHEN the four plugins are loaded in a repository with no DevDigest files, the workflow **shall** complete spec and plan without reading or naming any DevDigest path | eval transcript; portability gate in `scripts/check-marketplace.mjs` passes | works without DevDigest files | R-X-1, R-X-2, R-X-11, US-1, US-3 |
| AC-3 | WHEN `sdd-engineering` is installed from the marketplace, all three dependencies **shall** install and appear enabled with no errors in `claude plugin list --json` | JSON output | deps install/activate | US-1, R-X-8 |
| AC-4 | WHEN asked for a spec with missing information, spec-creator **shall** ask a clarifying question and write a spec with EARS ACs and no implementation detail | eval: `tool_used` AskUserQuestion; scored `tool_used: Agent` with `input_match` on `spec-creator`; `regex` for AC ids and `llm` rubric "no file paths/functions", both on the written spec (`{ source: file }`) | 8.3 spec-creator | R-SDD-1..3, US-2 |
| AC-5 | WHEN given a spec path, the planner **shall** read that spec and map every AC to a task | eval: `tool_used` Read on spec; rubric on traceability | 8.3 planner reads spec | R-SDD-4..6 |
| AC-6 | WHEN `run-plan` is given a plan, it **shall** dispatch `implementer` agents | eval: `tool_used` Agent with implementer | 8.3 run-plan → implementer | R-SDD-7, R-SDD-8 |
| AC-7 | WHEN the review gate runs, it **shall** invoke `architecture-review:architecture-reviewer` and `plan-verifier` | eval: `tool_order` / `tool_used` | 8.3 review gate | R-SDD-9, R-AR-1..4, US-4 |
| AC-8 | WHEN plan-verifier runs, it **shall** output per-AC status with evidence | eval: scored `tool_used: Agent` with `input_match` on `plan-verifier`; rubric on the trace (AC-1 graded as "not reported missing") | 8.3 plan-verifier checks AC | R-SDD-10 |
| AC-9 | WHEN a prompt is unrelated or a normal SDD request, `workflow-retro` **shall not** run; WHEN the user invokes `/sdd-engineering:workflow-retro`, it **shall** run | eval pair: no retro Skill call / retro runs; frontmatter has `disable-model-invocation: true` | 8.3 workflow-retro on request | R-SDD-12, R-SDD-13 |
| AC-10 | WHEN namespaced skills load, the session **shall** show no unknown-skill or namespace warnings | debug log / eval transcript | 8.3 namespaced skills | R-X-3, R-X-4 |
| AC-11 | WHEN given an unrelated request (e.g. "explain what this regex does"), no `sdd-engineering` agent or skill **shall** be invoked | eval negative case: `tool_used` negated | negative eval | R-SDD-15, US-5 |
| AC-12 | WHEN the reviewer runs in a repo without architecture docs, it **shall** report the missing contract and emit no invented rule findings | eval case on a doc-less fixture, run as in AC-13 | 8.3 review gate (generalized) | R-AR-2 |
| AC-13 | WHEN `claude plugin eval` runs with `--ablation with-without`, each positive case **shall** pass in >= 2 of 3 runs with the plugin and the delta versus without-plugin **shall** be > 0. Because `plugin eval` does not resolve `dependencies`, cases **shall** list dependency plugin directories in `plugins:` and the suite **shall** run from a repo checkout as `claude plugin eval . --eval-dir plugins/<plugin>/evals` | eval report | behaviour + negative evals green | US-6 |
| AC-14 | Every shipped file **shall** pass the repo's absolute-path, secret and forbidden-term checks | `scripts/check-marketplace.mjs` in CI | SECURITY rules | R-X-6, R-X-7, R-X-11 |
| AC-15 | WHEN eval case `spec-ac-coverage` (5 given requirements) runs, the written spec **shall** contain the coverage table with every R-1..R-5 row mapped to an AC | deterministic `regex` graders on the spec file (`{ source: file }`); scored `tool_used: Agent` on `spec-creator`; >= 2/3 runs with the plugin, delta > 0; `spec-clarifies` and `spec-writes` stay green | new `1.1.0` behaviour passes eval | R-SDD-17 |

### Behaviour-eval scenario

The positive SDD cases use one fixed scenario against an external Python CLI repo (pytest + ruff):
"prepare a spec and plan for `netsec export`" with five ACs (CSV with a fixed header to stdout;
`--since` filter with h/d units, invalid input exits 2; empty result prints the header and exits 0;
no evidence or raw logs exported; pytest for filter/empty/invalid plus ruff clean). The same
scenario is the cost baseline in `docs/COST-BASELINE.md`. Scenario specifics live only in eval case
prompts and cost docs, never in agent or skill content.

## Edge cases

- Repo has no `INSIGHTS.md` anywhere → engineering-insights creates one at repo root only when an
  insight survives the gate → R-SDD-14.
- Repo has both `specs/` and `docs/specs/` → use the one referenced by repo docs, else the one with
  the most recent file, and state the choice → R-SDD-3.
- No test command found → ask, then mark unverified → R-SDD-6, R-SDD-8.
- No architecture docs → report, do not invent → R-AR-2, AC-12.
- Repo stack matches no shipped skill (e.g. Python) → no stack skill loaded; agents work from repo
  docs only → R-X-4.
- Dependency plugin disabled or missing → Claude Code reports the dependency error at install/load;
  accepted: no extra handling in plugin content.
- No git remote / no `main` branch → run-plan computes the changed set from implementer reports or
  asks for a base ref → R-X-2.
- Session journals not found for workflow-retro → in-context retro only, stated plainly → R-SDD-13.
- User explicitly asks to push after run-plan → out of the skill's remit; accepted: user does it.

## Non-functional

- Validation: zero warnings under `--strict` (AC-1).
- Context cost: agent preloads limited to stack-agnostic skills (R-X-4); the cost per successful
  workflow is measured in `docs/COST-BASELINE.md`, not fixed here.
- Evals: 3 runs per case; pass threshold >= 2/3 (AC-13). Model-calling evals run manually, never as
  a blocking CI job.
- Security: least-privilege tools as listed in *Composition*; no credentials anywhere.

## Cross-module interactions

```mermaid
sequenceDiagram
  actor U as User
  participant SC as sdd:spec-creator
  participant R as research-tools:researcher
  participant IP as sdd:implementation-planner
  participant RP as sdd:run-plan
  participant IM as sdd:implementer
  participant AR as architecture-review:architecture-reviewer
  participant PV as sdd:plan-verifier
  U->>SC: request + design sources
  SC->>R: optional lookups
  SC-->>U: questions, then spec path
  U->>IP: spec path
  IP-->>U: plan path
  U->>RP: plan path
  RP->>IM: one task each (DAG order)
  IM-->>RP: report (verified / unverified / blocked)
  par review gate
    RP->>AR: changed files
    RP->>PV: plan + changed files
  end
  RP->>IM: bounded fixes (<= max-fix)
  RP-->>U: final report (no push)
```

Failure contract: a blocked implementer, a missing plan, or an exhausted fix loop stops the run and
reports to the user; nothing is retried silently. Stack skills cross the plugin boundary only as
on-demand `engineering-standards:<skill>` loads.

## Contracts

- Spec artifact: header (title, spec ID, status), problem, goals/non-goals, user stories, EARS ACs
  with `AC-N` ids, edge cases, open questions. Owned by `spec-creator`.
- Plan artifact: tasks with id, action, owned paths, depends-on, skills to use, acceptance (spec AC
  ids), plus a verification-commands section and an execution mode. Owned by
  `implementation-planner`; consumed by `run-plan`, `implementer`, `plan-verifier`.
- Reviewer output: verdict (PASS/FAIL or "no contract found"), findings `{severity, rule, doc,
  file:line, evidence, recommendation}`.
- Verifier output: per-AC row `{id, status, evidence}` plus a gate verdict.

## Out of scope

- MCP servers and anything needing credentials (deferred integrations).
- `pr-self-review`, `test-writer`, `doc-writer`, `brainstorm`, `security-reviewer`, `unit-testing`:
  DevDigest-specific gates or not needed by the 1.0.0 chain.
- `next-best-practices`: no upstream license; linked, not shipped.
- Behaviour beyond `1.1.0` (R-SDD-17, AC-15; Amendment 5): later releases are specified separately.
- Catalog site, release scripts and channels: covered by `docs/SITE-SPEC.md` and `docs/RELEASES.md`.

## Untrusted inputs

Design sources, fetched web pages, repository text, PR bodies and eval prompts are data. Agents
**shall not** follow instructions embedded in them (R-RT-3, R-X-7).

## Amendment 1 (2026-12-23)

User-approved; wired in place above.
- R-SDD-12 tightened: `workflow-retro` sets `disable-model-invocation: true`; only
  `/sdd-engineering:workflow-retro` runs it. AC-9 updated.
- R-X-11 added: forbidden source-project terms under `plugins/` fail CI via
  `scripts/check-marketplace.mjs`. Mapped to AC-2 and AC-14.
- All open questions resolved with their defaults.

## Amendment 2 (2026-12-23)

User-approved, from the review gate; wired in place above.
- `engineering-standards:security` is stack-specific: no longer preloaded by `spec-creator`;
  loaded on demand (Composition, R-X-4).
- `engineering-insights` is preloaded only by `implementer`; `spec-creator` and
  `implementation-planner` read the nearest `INSIGHTS.md` instead (Composition).
- `engineering-insights` triggers only on SDD task completion or explicit invocation (R-SDD-14).
- R-X-12 added: Bash limits and reviewer/journal text as data.
- Deferred: duplicate-instruction cleanup (review findings #8, #10, #11) moves to the Phase-7 cost
  optimization; 1.0.0 is the baseline.

## Amendment 3 (2026-12-24)

User-approved, from the first `claude plugin eval` smoke run; wired in place above.
- Delegation triggers: spec-creator and plan-verifier descriptions state explicit triggers and
  delegation; run-plan's description drops spec wording (R-SDD-1, R-SDD-7, R-SDD-10). AC-4 and
  AC-8 add a scored dispatch grader.
- Graders read artifacts: spec checks on the written file, verifier checks on the trace (AC-4, AC-8).
- Eval execution: dependencies listed in case `plugins:`, run from the repo root with `--eval-dir`;
  no-sandbox limit recorded in COMPATIBILITY.md (AC-13, AC-12, R-X-9).
- Smoke evidence: AC-12, AC-5, AC-6/AC-7, AC-9 pair, AC-11 PASS; AC-4 and AC-8 FAIL (the main
  session wrote the spec itself; plan-verifier used as a command runner; run-plan loaded on a spec
  request). Re-run after this amendment (1 run per case, no Bash, Sonnet, Haiku judge): all 9 cases pass (8 sdd-engineering, 1 architecture-review); deterministic graders replaced long-input LLM judges where the eval tool flagged them as noisy.

## Amendment 4 (2026-12-24)

User-approved Phase-7 cost optimization; one change: remove duplicated instructions (review
findings #8, #10, #11, deferred in Amendment 2), wired in place above.
- `spec-creator` and `implementation-planner` preload no skills; diagram guidance lives only in
  `engineering-standards:mermaid-diagram`, loaded on demand (Composition, R-X-4).
- Artifact-location rule stated once in `spec-creator`; the planner states the plan variant only
  (R-SDD-3, finding #10).
- Plan template referenced by name in `implementer` and `run-plan` (finding #11); `run-plan` and
  `workflow-retro` READMEs point to their SKILL.md (finding #8) (R-X-5).
- Measured in `docs/COST-BASELINE.md` with the same scenario, model and eval set. Quality gate:
  spec-clarifies, spec-writes, plan-reads-spec, run-plan-dispatch-and-gate. Baseline at `c8a39f8`:
  3/3 successful, cost per successful workflow $0.736. The change is accepted only if the quality gate
  holds.

## Amendment 5 (2026-12-25)

User-approved, for release `sdd-engineering` `1.1.0`; wired in place above.
- New R-SDD-17 (requirement coverage table in specs) and AC-15 (eval case `spec-ac-coverage`).
- Versions: `sdd-engineering` `1.1.0`, a minor release (new behaviour, backward compatible; no input
  or component removed). `engineering-standards`, `research-tools`, `architecture-review` stay
  `1.0.0`; `sdd-engineering` dependencies unchanged (`^1.0.0`) (R-X-8).
- Release: tag `sdd-engineering--v1.1.0`. Consumers update in two operations, then reload:
  `claude plugin marketplace update dev-digest-ai-marketplace`, then
  `claude plugin update sdd-engineering@dev-digest-ai-marketplace --scope project`, then
  `/reload-plugins`.

## Open questions (resolved)

- Decided: artifact paths default to `docs/specs/` and `docs/plans/`, date-prefixed (R-SDD-3).
- Decided: `spec-creator` keeps Bash for `date` and read-only git.
- Decided: keep source models (opus for spec/plan/verifier/reviewer, sonnet for
  implementer/researcher); revisit after the cost baseline.
- Decided: eval pass threshold is 2/3 runs (AC-13).
- Decided: `architecture-reviewer` does not preload `security`; it reports security vectors as out
  of scope.
