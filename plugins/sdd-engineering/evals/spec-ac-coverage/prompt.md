Write a spec for a new `netsec export` command in this repo. There are no open questions; do not ask anything. The requirements are:

R-1: Output is CSV to stdout with the fixed header `id,rule,severity,status,first_seen,last_seen,count`.
R-2: `--since` filters by age with `h` (hours) or `d` (days) units.
R-3: An invalid `--since` value exits with status 2.
R-4: An empty result prints only the header and exits 0.
R-5: Evidence and raw logs are never exported.

Save the spec as `docs/specs/netsec-export.md` and tell me the path.
