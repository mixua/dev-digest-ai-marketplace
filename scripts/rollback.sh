#!/usr/bin/env bash
# Usage (run from the CONSUMER project root):
#   scripts/rollback.sh [--apply] [--back] [--smoke] [--scope project|local|user] [--plugin sdd-engineering]
# Default is a dry run: prints the commands only. --apply runs them.
# Rollback = switch to the stable channel; --back = return to latest (main).
# Our plugins keep no data in ${CLAUDE_PLUGIN_DATA} and change no external state, so nothing is lost.
set -euo pipefail

apply=0; back=0; smoke=0; scope=project; plugin=sdd-engineering
while [[ $# -gt 0 ]]; do
  case "$1" in
    --apply) apply=1 ;;
    --back) back=1 ;;
    --smoke) smoke=1 ;;
    --scope) scope="${2:?--scope needs a value}"; shift ;;
    --plugin) plugin="${2:?--plugin needs a value}"; shift ;;
    *) echo "unknown arg: $1" >&2; exit 2 ;;
  esac
  shift
done
[[ "$scope" =~ ^(project|local|user)$ ]] || { echo "bad scope: $scope" >&2; exit 2; }

latest=dev-digest-ai-marketplace
stable=dev-digest-ai-marketplace-stable
src='mixua/dev-digest-ai-marketplace#stable'
if ((back)); then from=$stable; to=$latest; else from=$latest; to=$stable; fi

# print the command; run it only with --apply
run() { echo "+ $*"; if ((apply)); then "$@"; fi; }

((apply)) || echo "# dry run (add --apply to execute)"

run claude plugin uninstall "$plugin@$from" --scope "$scope"
run claude plugin prune --scope "$scope" -y
if ((back)); then
  run claude plugin marketplace update "$latest"
else
  # read-only check, safe in dry run
  if claude plugin marketplace list 2>/dev/null | grep -qF "$stable"; then
    echo "# stable marketplace already added, skipping add"
  else
    run claude plugin marketplace add "$src" --scope "$scope"
  fi
fi
run claude plugin install "$plugin@$to" --scope "$scope"

if ((apply)); then
  claude plugin list --json | node -e '
    const [id, scope] = process.argv.slice(1);
    const rows = JSON.parse(require("fs").readFileSync(0, "utf8"));
    const p = rows.find(r => r.id === id && r.scope === scope);
    if (!p || !p.enabled || (p.errors && p.errors.length)) {
      console.error("FAIL: " + id + " not enabled at " + scope + " or has errors", p || ""); process.exit(1);
    }
    console.log("OK: " + id + " " + p.version + " enabled at " + scope);
  ' "$plugin@$to" "$scope"
else
  echo "+ claude plugin list --json   # then verify $plugin@$to is enabled at $scope without errors"
fi

if ((back)); then
  echo "# optional: claude plugin marketplace remove $stable"
fi

if ((smoke)); then
  echo "# WARNING: smoke eval makes model calls and costs tokens" >&2
  run claude plugin eval "$plugin@$to" --case spec-clarifies --scaffold --runs 1 --ablation none --trust-plugin --allow-tools Write Edit --no-publish
fi

echo "Now run /reload-plugins (or start a new session)."
