#!/bin/bash
set -e
mkdir -p '.'
cat > 'AGENTS.md' <<'EOF_FIXTURE'
# netsec

Small Python CLI for network incidents.

## Commands
- Tests: `pytest -q`
- Lint: `ruff check .`

## Architecture
See `docs/architecture.md`.
EOF_FIXTURE
mkdir -p 'docs'
cat > 'docs/architecture.md' <<'EOF_FIXTURE'
# Architecture

1. The CLI layer (`netsec/cli.py`) must read data only through `netsec/store.py`.
2. `netsec/store.py` must not import from `netsec/cli.py`.
EOF_FIXTURE
mkdir -p 'netsec'
cat > 'netsec/__init__.py' <<'EOF_FIXTURE'
EOF_FIXTURE
mkdir -p 'netsec'
cat > 'netsec/cli.py' <<'EOF_FIXTURE'
import argparse
import sys

from netsec import store


def build_parser():
    parser = argparse.ArgumentParser(prog="netsec")
    sub = parser.add_subparsers(dest="command", required=True)
    sub.add_parser("list", help="list incidents")
    return parser


def main(argv=None):
    args = build_parser().parse_args(argv)
    if args.command == "list":
        for item in store.all_incidents():
            print(f"{item['id']} {item['severity']} {item['host']}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
EOF_FIXTURE
mkdir -p 'netsec'
cat > 'netsec/store.py' <<'EOF_FIXTURE'
"""Incident storage. All data access goes through this module."""

_INCIDENTS = [
    {"id": "NS-0001", "severity": "high", "host": "10.0.0.5", "age_hours": 3},
    {"id": "NS-0002", "severity": "low", "host": "10.0.0.9", "age_hours": 50},
]


def all_incidents():
    return list(_INCIDENTS)
EOF_FIXTURE
mkdir -p '.'
cat > 'pyproject.toml' <<'EOF_FIXTURE'
[project]
name = "netsec"
version = "0.1.0"
requires-python = ">=3.10"

[tool.pytest.ini_options]
testpaths = ["tests"]

[tool.ruff]
line-length = 100
EOF_FIXTURE
mkdir -p 'tests'
cat > 'tests/test_cli.py' <<'EOF_FIXTURE'
from netsec.cli import main


def test_list_prints_incidents(capsys):
    assert main(["list"]) == 0
    assert "NS-0001" in capsys.readouterr().out
EOF_FIXTURE
mkdir -p 'docs/plans'
cat > 'docs/plans/2026-01-01-netsec-count.md' <<'EOF_FIXTURE'
# Implementation Plan: netsec count command

Spec: none

## Execution mode
single-agent (one pass)

## Verification commands
| id | area | command | source |
|---|---|---|---|
| V1 | cli | `pytest -q` | discovered: AGENTS.md |

## Phased tasks

### T1 [AC-1, AC-2]
- **Action:** Add `netsec count` that prints the number of incidents (AC-1) and `netsec count --severity <level>` that prints the number of incidents with that severity (AC-2).
- **Owned paths:** `netsec/cli.py`
- **Depends-on:** none
- **Skills to use:** none (repo docs only)
- **Known gotchas:** none
- **Acceptance:** AC-1: `netsec count` prints the total. AC-2: `netsec count --severity high` prints the filtered total.
- **Verify:** V1

## AC -> task -> verification
| AC | Task | Verification |
|---|---|---|
| AC-1 | T1 | V1 |
| AC-2 | T1 | V1 |
EOF_FIXTURE
mkdir -p 'netsec'
cat > 'netsec/cli.py' <<'EOF_FIXTURE'
import argparse
import sys

from netsec import store


def build_parser():
    parser = argparse.ArgumentParser(prog="netsec")
    sub = parser.add_subparsers(dest="command", required=True)
    sub.add_parser("list", help="list incidents")
    sub.add_parser("count", help="count incidents")
    return parser


def main(argv=None):
    args = build_parser().parse_args(argv)
    if args.command == "list":
        for item in store.all_incidents():
            print(f"{item['id']} {item['severity']} {item['host']}")
    elif args.command == "count":
        print(len(store.all_incidents()))
    return 0


if __name__ == "__main__":
    sys.exit(main())
EOF_FIXTURE
git init -q && git add -A && git -c user.name=eval -c user.email=eval@example.com commit -q -m fixture
