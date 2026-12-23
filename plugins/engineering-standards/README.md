# engineering-standards

Stack and concern skills that other plugins (and you) load on demand. No agents: nothing runs until a skill is invoked.

## Use case

Give any agent or session vetted guidance for a stack (TypeScript, Zod, Fastify, Drizzle, PostgreSQL, React, Next.js layout) or a concern (security, layering, diagrams). `architecture-review` and `sdd-engineering` load these by namespaced id, for example `engineering-standards:security`.

## Components

| Skill | Applies to |
|---|---|
| `drizzle-orm-patterns` | Drizzle ORM schemas, queries, relations, migrations |
| `fastify-best-practices` | Fastify servers, plugins, routes, validation, testing |
| `frontend-architecture` | Where React / Next.js code lives and how to split it |
| `mermaid-diagram` | Mermaid diagrams in markdown |
| `onion-architecture` | Ports-and-adapters layering and the inward dependency rule, any language |
| `postgresql-table-design` | PostgreSQL schema, types, indexes, constraints |
| `react-best-practices` | React components, hooks, state anti-patterns |
| `react-testing-library` | React component and hook tests |
| `security` | OWASP Top 10:2025 review and secure coding |
| `typescript-expert` | TypeScript types, tooling, migration |
| `zod` | Zod schema validation |

## Requirements

- Claude Code >= 2.1.110 (see [COMPATIBILITY.md](COMPATIBILITY.md)).
- No dependencies on other plugins.

## Installation

```bash
claude plugin marketplace add mixua/dev-digest-ai-marketplace
claude plugin install engineering-standards@dev-digest-ai-marketplace
```

## Quick start

Ask for a task that names the stack, for example "review this Fastify route for validation issues", or call a skill directly: `/engineering-standards:security`.

## Verification

```bash
claude plugin validate plugins/engineering-standards --strict
```

## Support

Open an issue at https://github.com/mixua/dev-digest-ai-marketplace/issues.

## Next.js skills are not shipped

The upstream Next.js skills ([vercel-labs/next-skills](https://github.com/vercel-labs/next-skills): `next-best-practices`, `vercel-react-best-practices`) are linked, not copied: the upstream repository publishes no license, so redistribution is not permitted. Install them from upstream if you need them. `frontend-architecture` mentions them as optional companions.

## NOTICE

Five skills are copied from MIT-licensed upstream repositories (license verified on each repository), with small generalizing edits:

| Skill | Source | License |
|---|---|---|
| `drizzle-orm-patterns` | [giuseppe-trisciuoglio/developer-kit](https://github.com/giuseppe-trisciuoglio/developer-kit) | MIT |
| `fastify-best-practices` | [mcollina/skills](https://github.com/mcollina/skills) | MIT |
| `postgresql-table-design` | [wshobson/agents](https://github.com/wshobson/agents) | MIT |
| `typescript-expert` | [sickn33/antigravity-awesome-skills](https://github.com/sickn33/antigravity-awesome-skills) | MIT |
| `zod` | [pproenca/dot-skills](https://github.com/pproenca/dot-skills) | MIT |

Changes from upstream: the tool pre-approval frontmatter removed from `drizzle-orm-patterns`, an unreferenced diagnostic script removed from `typescript-expert`, cross-skill pointers reworded in `zod`.
