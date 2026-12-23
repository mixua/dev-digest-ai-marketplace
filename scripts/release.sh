#!/usr/bin/env bash
# Usage: scripts/release.sh <plugin-name> [--push]   (default: dry run)
set -euo pipefail

name="${1:-}"; push="${2:-}"
[[ -n "$name" ]] || { echo "usage: $0 <plugin-name> [--push]" >&2; exit 2; }
[[ -z "$push" || "$push" == "--push" ]] || { echo "unknown flag: $push" >&2; exit 2; }
cd "$(dirname "$0")/.."
dir="plugins/$name"

[[ -d "$dir" ]] || { echo "no such plugin: $dir" >&2; exit 1; }
[[ -z "$(git status --porcelain)" ]] || { echo "working tree is not clean" >&2; exit 1; }

# must release from main, in sync with origin
git fetch origin
[[ "$(git rev-parse --abbrev-ref HEAD)" == "main" ]] || { echo "not on main" >&2; exit 1; }
[[ "$(git rev-parse HEAD)" == "$(git rev-parse origin/main)" ]] || { echo "main differs from origin/main" >&2; exit 1; }

claude plugin validate . --strict
claude plugin validate "$dir" --strict
node scripts/check-marketplace.mjs

version="$(node -p "require('./$dir/.claude-plugin/plugin.json').version")"
grep -qF "$version" "$dir/CHANGELOG.md" || { echo "CHANGELOG.md does not mention $version" >&2; exit 1; }
echo "Releasing $name v$version at commit $(git rev-parse HEAD)"

# simplification: only checks that some <dep>--v* tag exists, not that it satisfies the range
deps="$(node -p "(require('./$dir/.claude-plugin/plugin.json').dependencies||[]).map(d=>typeof d==='string'?d:d.name).join(' ')")"
for dep in $deps; do
  [[ -n "$(git tag -l "${dep}--v*")" ]] || echo "WARNING: no ${dep}--v* tag found; release dependencies first" >&2
done

if [[ "$push" == "--push" ]]; then
  claude plugin tag "$dir" --push -m "$name v%s"
else
  claude plugin tag "$dir" --dry-run
fi
