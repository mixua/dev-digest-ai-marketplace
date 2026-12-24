# Changelog

## 1.0.0 - 2026-12-23

- Initial release: `spec-creator`, `implementation-planner`, `implementer`, `plan-verifier` agents.
- Skills: `run-plan`, `workflow-retro` (manual only), `engineering-insights`.
- Behaviour evals under `evals/`; each case builds its repo with its own `fixture.sh` (requires `--scaffold`).
- Trigger descriptions: `spec-creator`, `implementation-planner` and `plan-verifier` say to delegate to them from the main session; `run-plan` triggers only on running an approved plan.
