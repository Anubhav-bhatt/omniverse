# Architecture

Originverse is a **modular monolith in a pnpm monorepo**: one deployable API, one web application and
a small set of shared packages. Module boundaries are drawn now so that a module can be extracted into
its own service later. Nothing is split into services before there is a reason to.

## System overview

```
Browser ──HTTPS──▶ apps/web (Next.js, SSR) ──HTTP (internal URL)──▶ apps/api (Express) ──▶ PostgreSQL
   └───────────────────── HTTP + CORS (public API URL) ─────────────────▲
```

- The **web app** renders on the server and calls the API through its typed client. Client
  components may call the public API URL directly, which goes through CORS.
- The **web app never touches the database.** This is enforced in three places: ESLint
  (`no-restricted-imports` for `@prisma/client`, `pg` and the API package), dependencies (the web app
  has no database driver) and the network (in Docker the web container is not on the `data` network).
- The **API** is the only process that talks to PostgreSQL.

## Layers

| Layer          | Where                                                                | Responsibility                                         |
| -------------- | -------------------------------------------------------------------- | ------------------------------------------------------ |
| Presentation   | `apps/web/app`, `components`, `features`, `packages/ui`              | Rendering, accessibility, i18n, theming                |
| API            | `apps/api/src/modules/*/*.routes.ts`, `*.controller.ts`              | HTTP mapping only; no business logic                   |
| Business logic | `apps/api/src/modules/*/*.service.ts`                                | Rules and orchestration; framework-free where possible |
| Data access    | `apps/api/src/modules/*/*.repository.ts`                             | All Prisma usage, behind interfaces                    |
| Validation     | `packages/validation`, `apps/api/src/middleware/validate-request.ts` | Zod schemas at every trust boundary                    |
| Infrastructure | `apps/api/src/infrastructure`, `docker-compose.yml`                  | Database client, logging, HTTP server lifecycle        |
| Contracts      | `packages/types`, `packages/validation`                              | Shared request/response shapes                         |

### API module convention

Each module in `apps/api/src/modules/<name>/` contains:

```
<name>.routes.ts      Express router (paths → controller methods)
<name>.controller.ts  Reads validated input, calls the service, sends the envelope
<name>.service.ts     Business logic; dependencies injected
<name>.repository.ts  Data access through Prisma; nothing else imports Prisma
<name>.openapi.ts     OpenAPI registration from the shared Zod schemas
index.ts              Composition (repository → service → controller → router) and public exports
```

Modules talk to each other only through their `index.ts` exports. `createApp()` in `src/app.ts` is the
composition root; `src/server.ts` is the process entry point. It loads config, creates the
infrastructure, starts listening and registers the graceful-shutdown hooks.

### Request pipeline (API)

`request id → access log → security headers (Helmet) → CORS → Cache-Control: no-store → rate limit →
JSON body parser (size-limited) → /api/v1 routes → 404 → error handler`

## Shared packages and dependency rules

```
packages/types ◀── packages/validation ◀── apps/api
      ▲                    ▲                  (never imported by web)
      └────────────────────┴───── apps/web ──▶ packages/ui
packages/configuration ◀── every workspace (dev only)
```

- Packages never import applications. Applications never import each other.
- Imports go through package entry points only. Deep `src/` and `dist/` paths are lint errors.
- Circular imports are lint errors (`import-x/no-cycle`).
- `types` and `validation` are **compiled** to `dist/` because Node runs them in production.
  `ui` is consumed **as source** by Next.js (`transpilePackages`) because only a bundler uses it. See
  [ADR 0004](decisions/0004-shared-package-strategy.md).

## Repository structure (actual)

```
apps/api/      src/{config,infrastructure,middleware,modules,shared}, prisma/, scripts/, tests/
apps/web/      app/[locale]/, components/, features/, hooks/, lib/, styles/, tests/, proxy.ts
packages/      types/, validation/, ui/, configuration/
infrastructure/postgres/initdb/, infrastructure/scripts/
tests/         Playwright end-to-end tests (workspace package @originverse/e2e)
.github/       CI workflow and Dependabot configuration
```

## Future architectural boundaries

These are recorded so later phases fit the structure. None of them is implemented yet.

- **Explore, Learn, Community, Governance** will each be one or more API modules with their own
  repositories and services. Governance (fact verification) must stay independent of Community
  ranking so that popularity cannot decide accuracy.
- **Signature experiences** (Origin Journey, Knowledge Universe, Deep Dive, Living History, Discovery
  Mode) are presentation features under `apps/web/features/` that use API modules.
- **Service extraction path:** a module that needs to scale on its own moves behind the same REST
  contract (`packages/types` and `packages/validation` stay the contract source), and its repository
  gets its own database schema first.
- **Search** starts in PostgreSQL (full-text search, `pg_trgm`) before any dedicated search cluster.
  **Graph-like data** (knowledge relationships) starts in relational tables before any graph database.
- **Shared state for scaling** (rate-limit store, caches) uses PostgreSQL first. Redis is added only if
  measurements require it.
