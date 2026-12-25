# Changelog

## 1.1.0 - 2026-12-25

- Added: `spec-creator` writes a "Requirement coverage" table mapping every mandatory requirement `R-n` to at least one `AC-n` and does not finish a spec with an uncovered requirement (adds an AC or asks a blocking question); backward compatible.

## 1.0.0 - 2026-12-23

- Initial release: `spec-creator`, `implementation-planner`, `implementer`, `plan-verifier` agents.
- Skills: `run-plan`, `workflow-retro` (manual only), `engineering-insights`.
- Behaviour evals under `evals/`; each case builds its repo with its own `fixture.sh` (requires `--scaffold`).
- Trigger descriptions: `spec-creator`, `implementation-planner` and `plan-verifier` say to delegate to them from the main session; `run-plan` triggers only on running an approved plan.
