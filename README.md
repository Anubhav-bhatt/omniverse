# Originverse

**Everything has an origin.**

Originverse is an independent knowledge platform for understanding any subject from its origin, through
its historical evolution, to its present state and potential future. It will be organized into four
environments: **Explore** (public discovery), **Learn** (structured learning), **Community**
(discussion and contributions) and **Governance** (moderation and factual verification). Knowledge
stays publicly accessible without registration, and community popularity never decides factual
accuracy.

> **Status: Phase 01 — engineering foundation.** This repository contains infrastructure only. The
> web app shows a temporary page that checks the foundation; it is not the Originverse interface. See
> the [Phase 01 report](documentation/phase-reports/phase-01.md).

## Quick start

Prerequisites: **Node.js 24 LTS**, **pnpm 11**, **Docker** (with Compose v2).

```bash
pnpm setup:env          # create .env files from the *.env.example templates (never overwrites)
pnpm install            # install dependencies (also generates the Prisma client)
pnpm infra:up           # start PostgreSQL in Docker (127.0.0.1:54329) and wait until healthy
pnpm db:migrate:deploy  # apply database migrations
pnpm dev                # API on http://127.0.0.1:4000, web on http://localhost:3000
```

Open <http://localhost:3000>. The status panel should report **API: Operational** and **Database:
Ready**.

## Commands

| Command                                     | Purpose                                                              |
| ------------------------------------------- | -------------------------------------------------------------------- |
| `pnpm dev`                                  | Build shared packages, then run API and web with hot reload          |
| `pnpm build`                                | Production builds of every workspace                                 |
| `pnpm start`                                | Start the built API and web app                                      |
| `pnpm lint` / `pnpm typecheck`              | ESLint (type-aware) / TypeScript strict checks                       |
| `pnpm format` / `pnpm format:check`         | Prettier write / verify                                              |
| `pnpm test:unit`                            | Unit and API tests (no database needed)                              |
| `pnpm test:integration`                     | API tests against a real PostgreSQL test database                    |
| `pnpm test:e2e`                             | Playwright end-to-end and accessibility tests (build first)          |
| `pnpm test:e2e:install`                     | Install the Playwright browser (Chromium)                            |
| `pnpm check`                                | Format check, lint, typecheck, unit tests and build in one go        |
| `pnpm infra:up` / `pnpm infra:down`         | Start / stop local PostgreSQL                                        |
| `pnpm stack:up` / `pnpm stack:down`         | Run the whole stack in containers (PostgreSQL, migrations, API, web) |
| `pnpm db:migrate`                           | Create and apply a migration during development                      |
| `pnpm db:migrate:deploy` / `pnpm db:status` | Apply pending migrations / show migration status                     |
| `pnpm db:reset -- --yes`                    | Guarded reset of the **local** development database                  |
| `pnpm audit`                                | Dependency vulnerability audit (fails on high severity)              |

## Repository structure

```
apps/
  api/            Express REST API (modular monolith) + Prisma
  web/            Next.js App Router web application
packages/
  types/          Framework-free API contracts (TypeScript)
  validation/     Zod runtime schemas for those contracts
  ui/             Design tokens and accessible React primitives
  configuration/  Shared TypeScript, ESLint and Prettier configuration
infrastructure/   PostgreSQL init scripts, developer scripts
documentation/    Architecture, conventions, ADRs and phase reports
tests/            Cross-application Playwright end-to-end tests
```

## Documentation

- [Architecture](documentation/architecture.md) · [Technology stack](documentation/technology-stack.md)
- [Local development & configuration](documentation/development.md)
- [API conventions](documentation/api-conventions.md) · [Security](documentation/security.md)
- [Testing](documentation/testing.md) · [Multilingual strategy](documentation/multilingual.md)
- [Architectural decision records](documentation/decisions/)
- [Phase 01 implementation report](documentation/phase-reports/phase-01.md)
