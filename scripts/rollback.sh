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
  # smoke: one short session in this project; the trace must show the channel's plugin and a spec-creator dispatch
  echo "# WARNING: smoke run makes model calls and costs tokens" >&2
  prompt="Use the spec-creator agent to list, without writing any file, the blocking questions it would ask before specifying a 'netsec export' command. Reply with the questions only."
  if ((apply)); then
    claude -p "$prompt" --setting-sources project,local --no-session-persistence --model sonnet \
      --allowedTools 'Read,Glob,Grep,Skill,Agent' --disallowedTools 'Bash,Write,Edit' \
      --output-format stream-json --verbose | node -e '
      const [name, mkt] = process.argv.slice(1);
      const ev = require("fs").readFileSync(0, "utf8").split("\n").filter(Boolean).map(l => JSON.parse(l));
      const p = (ev.find(e => e.subtype === "init")?.plugins ?? []).find(x => x.source === name + "@" + mkt);
      const used = ev.some(e => (e.message?.content ?? []).some(c => c.type === "tool_use" && c.name === "Agent" && String(c.input?.subagent_type).endsWith(":spec-creator")));
      if (!p || !used) { console.error("SMOKE FAIL: plugin " + (p ? p.version : "not loaded") + ", spec-creator dispatched: " + used); process.exit(1); }
      console.log("SMOKE OK: " + p.source + " " + p.version + " loaded, spec-creator dispatched");
    ' "$plugin" "$to"
  else
    echo "+ claude -p \"$prompt\" ... --output-format stream-json   # then check: $plugin@$to loaded and spec-creator dispatched"
  fi
fi

echo "Now run /reload-plugins (or start a new session)."
