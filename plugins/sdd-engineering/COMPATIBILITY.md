# Compatibility

| Feature | Claude Code |
|---|---|
| Dependency resolution (`dependencies` in `plugin.json`) | >= 2.1.110 |
| Behaviour evals (`claude plugin eval`) | >= 2.1.269 |

## Known limits

- `AskUserQuestion` is unavailable in headless (`-p`) runs. `spec-creator` then puts its blocking questions in the reply and stops without writing; eval prompts preset answers where a case needs a written artifact.
- The eval fixtures are built by `fixture.sh` scaffold scripts, so evals need `--scaffold` (it runs bash as you; only use it on the case files in this plugin).
- Cases that dispatch agents (`run-plan-dispatch-and-gate`) need the `architecture-review` and `engineering-standards` plugins loaded alongside this one; evaluate the installed `sdd-engineering@<marketplace>` target, not a bare path.
- `retro-on-request` uses the slash command `/sdd-engineering:workflow-retro no-ledger` as the case prompt. The eval docs do not say whether a slash command works as a case prompt, so this is unconfirmed: if the case fails because the command is not expanded, treat it as an eval-harness limit, not a plugin defect. The skill has `disable-model-invocation: true`, so it cannot be reached through a natural-language prompt.
- Under `--ablation with-without`, graders on `tool_used: Skill` are indicators only (`arm: with-only`); scoring relies on regex, llm and file_exists graders.
