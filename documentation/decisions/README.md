# Architectural decision records

Short records of decisions that shape the codebase. Status values: Accepted, Superseded, Deprecated.
Add a new record rather than rewriting an accepted one.

| ADR                                             | Decision                                                        | Status   |
| ----------------------------------------------- | --------------------------------------------------------------- | -------- |
| [0001](0001-modular-monolith-monorepo.md)       | Modular monolith in a pnpm monorepo                             | Accepted |
| [0002](0002-toolchain-versions.md)              | Toolchain version policy (TypeScript 6, Prisma 7, ESLint 10)    | Accepted |
| [0003](0003-prisma-driver-adapter.md)           | Prisma ORM 7 with the `pg` driver adapter                       | Accepted |
| [0004](0004-shared-package-strategy.md)         | Compiled contract packages, source-consumed UI package          | Accepted |
| [0005](0005-api-envelope-and-errors.md)         | Uniform response envelopes and stable error codes               | Accepted |
| [0006](0006-openapi-from-zod.md)                | OpenAPI generated from the runtime Zod schemas                  | Accepted |
| [0007](0007-locale-routing-and-translations.md) | Locale-prefixed routing; UI and content translations kept apart | Accepted |
| [0008](0008-local-infrastructure.md)            | Docker Compose infrastructure with loopback-only ports          | Accepted |
| [0009](0009-theming-and-design-tokens.md)       | Semantic CSS tokens with `light-dark()` theming                 | Accepted |
