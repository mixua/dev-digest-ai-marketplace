# onion-architecture: provenance and sources

Generic ports-and-adapters guidance, adapted for any language. It distills the practices below;
it is not a copy of any one source.

## Files

- `SKILL.md`: the inward rule, ring diagram, decision framework, "add a dependency" recipe.
- `layer-map.md`: allowed/forbidden imports per layer, with placeholder paths.
- `enforcement.md`: import-graph gate approach, per-ecosystem tools, ratchet, config sketch.

## Reading list

- Jeffrey Palermo, The Onion Architecture: https://jeffreypalermo.com/2008/07/the-onion-architecture-part-1/
- Alistair Cockburn, Hexagonal Architecture (ports and adapters): https://alistair.cockburn.us/hexagonal-architecture/
- Robert C. Martin, The Clean Architecture: https://blog.cleancoder.com/uncle-bob/2012/08/13/the-clean-architecture.html
- Herberto Graca, Onion Architecture: https://medium.com/the-software-architecture-chronicles/onion-architecture-79529d127f85
- Cosmic Python, Repository Pattern: https://www.cosmicpython.com/book/chapter_02_repository
- Microsoft Learn, infrastructure persistence layer design: https://learn.microsoft.com/en-us/dotnet/architecture/microservices/microservice-ddd-cqrs-patterns/infrastructure-persistence-layer-design
- dependency-cruiser: https://github.com/sverweij/dependency-cruiser
- import-linter: https://github.com/seddonym/import-linter
- ArchUnit: https://www.archunit.org/
- go-arch-lint: https://github.com/fe3dback/go-arch-lint

## Out of scope

Frontend file organization: use `frontend-architecture`.
