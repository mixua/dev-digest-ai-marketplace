---
name: engineering-insights
description: Captures non-obvious engineering insights into the nearest INSIGHTS.md. Use when an SDD agent finishes a task, or when the user explicitly asks to record insights or runs /sdd-engineering:engineering-insights. Reads the existing file first, never duplicates, writes only substantial file-grounded entries, and is strictly append-only (never overwrites).
---

# Engineering Insights

Capture one durable engineering insight into the **INSIGHTS.md nearest to the code the work
touched**, so the next session does not relearn it. Read what is already there, add only what is new
and substantial, never overwrite.

## Where to write (routing)

1. Take the files the work touched. Look for an `INSIGHTS.md` in their directory, then each parent
   directory up to the repo root. The **nearest one at or above** the touched code wins.
2. If none exists, use the repo-root `INSIGHTS.md`. Create it only when an insight survives the gate
   below, with a `# Insights` header, a one-line preamble, and the 7 section headings.
3. Work spanning several areas: write each part to its own nearest file.
4. Never write under a plugin directory (`${CLAUDE_PLUGIN_ROOT}`, `${CLAUDE_SKILL_DIR}`), and never
   write insights into this SKILL.md.

## What counts (the 7 sections)

Each `INSIGHTS.md` has fixed sections; append each entry under the right one:

- **What Works**: an approach that worked here.
- **What Doesn't Work**: dead ends and antipatterns. Highest-value section, most often skipped.
- **Codebase Patterns**: conventions and architectural decisions.
- **Tool & Library Notes**: dependency quirks and gotchas.
- **Recurring Errors & Fixes**: an error you would hit again, plus the fix.
- **Session Notes**: dated summaries (use a `### YYYY-MM-DD` subheading).
- **Open Questions**: what is still unresolved.

## Concrete, not banal

Test before writing: **"If this were obvious to anyone reading the code, don't write it."**

| Noise | Useful (actionable cold) |
|---|---|
| "Promises can be tricky" | "`Promise.all()` on the ingest pipeline times out after 30 items; use `Promise.allSettled()` in batches of 10" |
| "be careful with context enrichment" | "context enrichment is best-effort: on error, omit the section, never throw (`path/file:NN`)" |

## Entry format

Append a bullet under the matching `##` section:

```
- **YYYY-MM-DD** — <concrete, actionable insight>. Evidence: `path/file:NN`.
```

Session Notes group under a dated subheading:

```
### YYYY-MM-DD
- <what the session accomplished or decided, one line per point>
```

## Workflow

```
- [ ] 1. Gate check: was this task substantial?
- [ ] 2. Locate and read the nearest INSIGHTS.md
- [ ] 3. Draft <=5 candidates, ranked by signal
- [ ] 4. Dedup against what is already there
- [ ] 5. Append (append-only)
- [ ] 6. One-line summary
```

1. **Gate check.** Did the work produce something substantial: a problem solved, a decision made, a
   non-obvious discovery? If not, **write nothing** (no file created) and stop.
2. **Read first.** Open the target `INSIGHTS.md` before drafting anything.
3. **Draft up to 5 candidates**, ranked by signal (user corrections and gotchas highest). Each is the
   exact proposed line, its target section, and `file:line` evidence.
4. **Dedup.** Drop any candidate already covered. If reality contradicts an old entry, add a new dated
   note that supersedes it; never edit the old one.
5. **Append** the survivors. If nothing survives gate and dedup, write nothing.
6. **Summary.** One line: what was written, to which file, what was skipped.

## Non-destructive write contract (hard rule)

- **Re-read the target `INSIGHTS.md` immediately before writing**; its state may have changed.
- **Insert with an anchored `Edit`** that adds the bullet under the correct `##` heading. **Never use
  the `Write` tool on an existing `INSIGHTS.md`**: it replaces the whole file.
- **Preserve verbatim** the header, preamble, every section heading and every existing entry.
- **Corrections are additive**: supersede a wrong entry with a new dated note; do not rewrite or delete.
- **Idempotent**: if an equivalent entry exists, skip it.

## Maintenance (not per-session)

Append-only grows the file, so prune out of band: drop fixed-bug, duplicate and never-needed entries,
aim for about 30 high-value entries per file before splitting, and treat the file as a reviewed draft,
since an incorrect entry misleads every future session until corrected.
