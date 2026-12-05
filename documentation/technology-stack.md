# Technology stack

Versions were checked against the npm registry and official documentation on **2026-12-06** and are
pinned exactly in `pnpm-lock.yaml`. Version ranges are defined once, in the `catalog:` section of
`pnpm-workspace.yaml`.

| Area               | Technology                                                            | Version (locked)      |
| ------------------ | --------------------------------------------------------------------- | --------------------- |
| Runtime            | Node.js (LTS)                                                         | 24.x (`.nvmrc`)       |
| Package manager    | pnpm workspaces + catalogs                                            | 11.24.0               |
| Language           | TypeScript (strict)                                                   | 6.0.3                 |
| Frontend           | Next.js (App Router, Turbopack) / React                               | 16.5.0 / 19.3.1       |
| Styling            | Tailwind CSS (CSS-first config) + `@tailwindcss/postcss`              | 4.3.5                 |
| Backend            | Express                                                               | 5.3.0                 |
| Database           | PostgreSQL (Docker `postgres:18-alpine`)                              | 18.x                  |
| ORM                | Prisma ORM + `@prisma/adapter-pg` + `pg`                              | 7.10.1 / 8.23.1       |
| Validation         | Zod                                                                   | 4.6.7                 |
| API documentation  | OpenAPI 3.1 via `@asteasolutions/zod-to-openapi`                      | 9.1.0                 |
| Security           | Helmet / cors / express-rate-limit                                    | 8.3.0 / 2.8.6 / 8.7.5 |
| Logging            | pino / pino-http (pino-pretty in development)                         | 10.4.0 / 11.0.0       |
| Unit testing       | Vitest (+ Testing Library, jsdom)                                     | 5.1.2                 |
| API testing        | Supertest                                                             | 7.3.2                 |
| End-to-end testing | Playwright (+ axe-core for accessibility)                             | 1.65.2 / 4.14.1       |
| Linting            | ESLint (flat config), typescript-eslint, import-x, eslint-config-next | 10.16.0 / 8.74.0      |
| Formatting         | Prettier (+ Tailwind class sorting)                                   | 3.10.2                |
| Containers         | Docker Engine / Compose                                               | 29.x / v5             |
| CI                 | GitHub Actions (actions pinned to commit SHAs)                        | —                     |

## Deliberate version choices

| Choice                          | Why                                                                                                                                                                                                                                                                                                                                                |
| ------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **TypeScript 6.0**, not 7.0     | TypeScript 7 (the native port) is outside the supported range of `typescript-eslint` 8.74 and `eslint-config-next` 16.5 (`<6.1.0`). Upgrade when the lint toolchain supports it.                                                                                                                                                                   |
| **Prisma 7.10.1**, not 8.0.0-rc | The `prisma` package's `latest` tag points to a release candidate (`8.0.0-rc.40`). The stable line is 7.10.1, which matches `@prisma/client`.                                                                                                                                                                                                      |
| **ESLint 10**                   | ESLint 9 reached end of life on 2026-08-06. Next.js documents ESLint 10 support for `eslint-config-next` 16.4 and later. Three plugins bundled by `eslint-config-next` (`react`, `jsx-a11y`, `import`) have not widened their peer ranges yet. This exception is recorded in `pnpm-workspace.yaml` (`peerDependencyRules`), and lint runs cleanly. |
| **Node.js 24 LTS**              | Supported LTS line installed on the reference machine, and supported by every dependency above. Node 26 LTS is a later upgrade.                                                                                                                                                                                                                    |
| **`effect` override**           | `prisma@7.10.1` pins `effect@3.20.0` (GHSA-7589-6fvf-x4pw, high). A scoped override pins the semver-compatible patched `^3.22.6`. Remove it when Prisma updates.                                                                                                                                                                                   |

## What is deliberately not used

No paid services, Kubernetes, microservices, Redis, search clusters, graph databases, or
authentication or AI providers, as the Phase 01 cost rules require. Swagger UI is not bundled: the
OpenAPI document is served as JSON (see [ADR 0006](decisions/0006-openapi-from-zod.md)).
