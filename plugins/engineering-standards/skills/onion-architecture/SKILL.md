---
name: onion-architecture
description: Ports-and-adapters (onion / hexagonal / clean) layering for backend code in any language. Use when placing code across layers, putting an external dependency behind a port, wiring a composition root, or enforcing the inward dependency rule. Not for frontend file organization (see frontend-architecture).
---

# Onion Architecture (ports and adapters)

Language-neutral layering guidance for backend code. Paths below are placeholders: map them to
the target repository's real layout, and prefer the repository's own architecture docs when they
exist (they win over this skill). Provenance: [README.md](README.md).

## The one rule

**All dependencies point inward.** A file may depend on layers more central than itself, never on
a layer further out. Inner layers declare interfaces (ports); outer layers implement them; the
composition root wires the two together (Dependency Inversion).

```
  +-------------------------------------------------------+
  |  Transport (HTTP/CLI/queue handlers)       outermost  |
  |   +-----------------------------------------------+   |
  |   |  Adapters / Infrastructure (DB, SDKs, I/O)    |   |
  |   |   +---------------------------------------+   |   |
  |   |   |  Application (use cases, services)    |   |   |
  |   |   |   +-------------------------------+   |   |   |
  |   |   |   |  Ports (interfaces)           |   |   |   |
  |   |   |   |   +-----------------------+   |   |   |   |
  |   |   |   |   |  Domain / core (pure) |   |   |   |   |
  |   |   |   |   +-----------------------+   |   |   |   |
  |   |   |   +-------------------------------+   |   |   |
  |   |   +---------------------------------------+   |   |
  |   +-----------------------------------------------+   |
  |  Composition root: the only place that sees both      |
  |  a port and its concrete adapter, because it binds    |
  +-------------------------------------------------------+
```

## Layers at a glance

Full allowed/forbidden import table: [layer-map.md](layer-map.md).

| Layer | Placeholder path | Holds |
|-------|------------------|-------|
| Domain / core | `src/domain` | Entities, value objects, pure rules. No I/O. |
| Ports | `src/ports` | Interfaces in the application's language. No vendor names. |
| Application | `src/application` | Use cases that orchestrate domain + ports. |
| Adapters / infrastructure | `src/adapters` | Implementations of ports: DB, HTTP clients, SDKs, filesystem. |
| Transport | `src/transport` | Request/response mapping and validation only. |
| Composition root | `src/main` (or the app bootstrap) | Builds adapters and injects them. |

## Decision framework (placing a change)

Apply in order:

1. **External call** (network, DB, filesystem, process, clock, a third-party SDK)? Put it behind a
   **port**; implement it in an **adapter**. Never call an SDK from application or transport code.
2. **Persistence query?** It lives in a repository adapter, the only code that touches the schema
   or the ORM. Return domain types, not query builders or driver rows.
3. **Business orchestration?** Application layer. It depends on port interfaces, never on a
   concrete adapter class.
4. **Request/response wiring?** Transport only: validate input, call the use case, map the result.
   No business rules, no persistence, no SDK calls.
5. **Pure domain logic** (rules, calculations, invariants)? Domain layer, with no outside contact
   except values passed in or ports injected in.
6. **Needs another feature's capability?** Go through that feature's public interface or a port,
   never through its internal files.

## Adding an external dependency (the canonical move)

1. **Define the port first**: an interface that speaks the application's language ("send a
   notification", "fetch a pull request") and names no vendor.
2. **Implement the adapter** that wraps the SDK or driver and translates errors/types at the border.
3. **Add a test double** (fake or in-memory implementation) of the port for tests.
4. **Wire it in the composition root**, with an override hook so tests can inject the double.
5. Application code consumes the port only; it never sees the SDK.

## Enforcement

Do not rely on memory: gate the rule in CI with an import-graph checker, start new rules as
warnings, then ratchet to errors. Tool options per ecosystem and a config sketch:
[enforcement.md](enforcement.md).

## Common mistakes

- Vendor types in a port signature (a port that exposes an SDK class is a leak).
- Services constructing their own adapters instead of receiving them.
- Repositories returning ORM query objects.
- Business rules in transport handlers because "it was quicker".
- Cross-feature imports of internal files instead of a public interface.
