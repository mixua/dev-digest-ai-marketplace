# Enforcement: an import-graph gate

The dependency rule only holds if a build fails when it is broken. Use a tool that reads the
import graph and reports every edge that violates a declared rule.

## Approach

1. **Declare layers as path patterns** and write `forbidden` rules from outer to inner violations
   (domain must not import adapters, application must not import adapters, adapters must not
   import transport, and so on).
2. **Run it in CI** and locally, scoped to the source root. Exit non-zero on any `error`.
3. **Start new rules as warnings** when an existing codebase already violates them, record the
   backlog, then **ratchet**: promote a rule from `warn` to `error` once its backlog is cleared.
4. **Document exceptions** inside the rule (path exclusions with a comment saying why), so each
   one is visible and reviewable. Do not silence a rule globally.
5. Treat warnings as a burn-down list, not as license to add more.

## Tool options per ecosystem

| Ecosystem | Tool | Notes |
|-----------|------|-------|
| JavaScript / TypeScript | dependency-cruiser | `forbidden` rules over `from`/`to` path patterns; also detects cycles |
| Python | import-linter | `layers` and `forbidden` contracts in a config file |
| JVM (Java/Kotlin) | ArchUnit | rules written as unit tests |
| Go | go-arch-lint | YAML component and dependency declarations |
| .NET | NetArchTest / ArchUnitNET | rules written as unit tests |

Install the tool as a dev dependency with the repository's own package manager and run it through
the repository's existing script mechanism; do not invent a new one.

## Config sketch (dependency-cruiser, placeholder paths)

```js
module.exports = {
  forbidden: [
    {
      name: "domain-is-pure",
      severity: "error",
      comment: "Domain must not depend on outer layers.",
      from: { path: "^src/domain" },
      to: { path: "^src/(application|adapters|transport|main)" },
    },
    {
      name: "application-not-adapters",
      severity: "error",
      comment: "Use cases depend on ports, not concrete adapters.",
      from: { path: "^src/application" },
      to: { path: "^src/adapters" },
    },
    {
      name: "adapters-not-features",
      severity: "error",
      comment: "An adapter must not know which feature calls it.",
      from: { path: "^src/adapters" },
      to: { path: "^src/(application|transport)" },
    },
    {
      name: "transport-through-application",
      severity: "warn",
      comment: "Handlers go through the application layer; ratchet to error when clean.",
      from: { path: "^src/transport" },
      to: { path: "^src/adapters" },
    },
    {
      name: "no-circular",
      severity: "warn",
      from: {},
      to: { circular: true },
    },
  ],
};
```

Notes: some engines use RE2, so avoid regex look-ahead and express exclusions with `pathNot`.
Exclude the composition root from the rules that it legitimately breaks, with a comment.

## Severity as a ratchet

- `error`: blocks the build. Use for rules the codebase already satisfies.
- `warn`: tracked drift. Use while a backlog is burned down; never add new violations.
- When a `warn` rule reaches zero hits, promote it to `error` in the same change.

## Validate the config itself

After editing rules, run the tool in its readable-report mode and, if it supports it, render the
graph to confirm that layer patterns match the files you expect. A rule whose path pattern
matches nothing silently enforces nothing.
