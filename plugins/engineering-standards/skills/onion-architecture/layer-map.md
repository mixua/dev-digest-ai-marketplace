# Layer map (generic)

Placeholder paths; rename to match the repository. Read this when unsure where code belongs.

| Layer | Placeholder path | May import | Must NOT import |
|-------|------------------|-----------|-----------------|
| Domain / core | `src/domain` | itself; language stdlib (pure parts) | ports' implementations, adapters, frameworks, ORM/SDK/HTTP/DB drivers, filesystem, clock/env access |
| Ports | `src/ports` | domain types; other ports | adapters, frameworks, vendor SDKs |
| Application | `src/application` | domain, ports, its own helpers | adapters (concrete SDK wrappers), transport, ORM/schema |
| Adapters / infrastructure | `src/adapters` | the SDK/driver it wraps, the port it implements, domain types | application, transport, other features' internals |
| Transport | `src/transport` | its use case/application entry points, request/response schemas | adapters, ORM/schema (go through the application layer) |
| Composition root | `src/main` | everything (binds ports to adapters) | n/a, but holds no business logic |

## Per-layer notes

**Domain / core.** Pure functions and types. Its only outside contact is what is passed in or an
injected port. The same code should run unchanged in a server, a CLI or a test.

**Ports.** Named for what the application needs, not for a vendor: `PullRequestSource`, not
`GithubClient`; `Mailer`, not `SendgridApi`. If a vendor name or SDK type appears in the shape,
it is a leak.

**Application.** Orchestrates: load via a port, apply domain rules, persist via a port, emit
events. Receives ports through constructor/parameter injection.

**Adapters.** One adapter per external tool, implementing one port. Translate vendor errors and
types at the boundary; keep vendor types from escaping.

| External tool (example) | Port (example) | Adapter (example) |
|-------------------------|----------------|-------------------|
| SQL database + ORM | `ItemRepository` | `src/adapters/persistence/item-repository` |
| Third-party HTTP API | `PaymentGateway` | `src/adapters/payments/<vendor>-gateway` |
| LLM / model provider | `TextGenerator` | `src/adapters/llm/<vendor>-generator` |
| Filesystem / git / CLI | `SourceCheckout` | `src/adapters/vcs/<tool>-checkout` |
| Secrets store | `SecretStore` | `src/adapters/secrets/<store>` |

**Persistence.** Repositories are the only code that touches the schema and ORM. They return
domain types.

**Transport.** Validate input at the edge (schema), call one use case, map the result or error to
the response. No business rules.

**Composition root.** The single place where concrete adapters are constructed and injected.
Expose override hooks so tests can substitute test doubles.

## Where does it go? (cheatsheet)

| I am writing... | It goes in |
|-----------------|-----------|
| A call to a third-party API | a port + an adapter |
| A database query | a repository adapter |
| A rule about what is valid or allowed | domain |
| A workflow combining several steps | application use case |
| Parsing a request / shaping a response | transport |
| `new SomeAdapter(...)` | composition root |
| A fake for tests | next to the port, as a test double |
