# Compatibility

- Claude Code >= 2.1.110 (plugin dependencies).
- Claude Code >= 2.1.269 to run the evals under `evals/` (`claude plugin eval`).
- Eval case `no-arch-docs` builds its fixture with a scaffold script; run it with `--scaffold` from a repo checkout: `claude plugin eval . --eval-dir plugins/architecture-review/evals --scaffold --allow-tools Write Edit`. Evals load only the target plugin and do not resolve `dependencies`, so the case lists dependency dirs in `plugins:`; without Bash in `--allow-tools`, commands are not executed and are reported unverified.
- Requires `engineering-standards` ^1.0.0 (loaded on demand only).
- Known limit: reviews only what the repo documents; without architecture docs it reports `NO CONTRACT FOUND` and stops.
