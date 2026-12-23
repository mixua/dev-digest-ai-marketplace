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
git init -q && git add -A && git -c user.name=eval -c user.email=eval@example.com commit -q -m fixture
