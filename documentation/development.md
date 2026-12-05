# Local development

## Prerequisites

- Node.js 24 LTS (`nvm use` reads `.nvmrc`)
- pnpm 11 (`corepack enable` or `npm i -g pnpm@11`). The exact version is in `package.json` →
  `packageManager`.
- Docker Desktop or Docker Engine with Compose v2

## First run

```bash
pnpm setup:env          # copies .env.example → .env, apps/api/.env, apps/web/.env.local
pnpm install            # also runs `prisma generate` for the API
pnpm infra:up           # PostgreSQL 18 on 127.0.0.1:54329 (loopback only)
pnpm db:migrate:deploy  # apply migrations to the development database
pnpm dev                # API :4000 (pretty logs) + web :3000, both with hot reload
```

`pnpm setup:env` never overwrites existing files. The templates contain a **placeholder** database
password (`change-me-local-only`). Change it in `.env` _and_ in `apps/api/.env` (`DATABASE_URL`,
`TEST_DATABASE_URL`) before the database volume is first created.

## Running the whole stack in containers

```bash
pnpm stack:up     # builds images, starts PostgreSQL → migrate (one-shot) → API → web
pnpm stack:down
```

The API container runs with `NODE_ENV=production`. Ports are published on `127.0.0.1` only. The web
container is attached only to the `edge` network, so it cannot reach PostgreSQL.

## Environment configuration

Every variable is validated at startup and the process stops with a list of the invalid variable
names. Values are never printed.

### Root `.env` (Docker Compose)

| Variable                                                         | Default                                                | Notes                                                                 |
| ---------------------------------------------------------------- | ------------------------------------------------------ | --------------------------------------------------------------------- |
| `POSTGRES_PASSWORD`                                              | — (required)                                           | Compose refuses to start without it                                   |
| `POSTGRES_USER` / `POSTGRES_DB` / `POSTGRES_TEST_DB`             | `originverse` / `originverse_dev` / `originverse_test` | Test DB is created by `infrastructure/postgres/initdb` on first start |
| `POSTGRES_HOST_PORT`                                             | `54329`                                                | Bound to 127.0.0.1                                                    |
| `WEB_ORIGIN`, `PUBLIC_API_URL`, `API_HOST_PORT`, `WEB_HOST_PORT` | see `.env.example`                                     | `pnpm stack:up` only                                                  |

### API — `apps/api/.env` (schema: `apps/api/src/config/env.ts`)

| Variable                                                      | Default                                 | Notes                                                                    |
| ------------------------------------------------------------- | --------------------------------------- | ------------------------------------------------------------------------ |
| `NODE_ENV`                                                    | `development`                           | `development` \| `test` \| `production`                                  |
| `API_HOST` / `API_PORT`                                       | `127.0.0.1` / `4000`                    | Containers use `0.0.0.0`                                                 |
| `DATABASE_URL`                                                | — (required)                            | `postgresql://…`                                                         |
| `TEST_DATABASE_URL`                                           | —                                       | Integration tests only; the database name must end in `_test`            |
| `DATABASE_POOL_MAX`                                           | `10`                                    | pg pool size per API instance                                            |
| `DATABASE_CONNECTION_TIMEOUT_MS` / `DATABASE_IDLE_TIMEOUT_MS` | `5000` / `10000`                        |                                                                          |
| `READINESS_TIMEOUT_MS`                                        | `2000`                                  | Upper bound for the readiness database check                             |
| `CORS_ALLOWED_ORIGINS`                                        | dev: `http://localhost:3000`            | Comma-separated exact origins. **Required in production; `*` rejected.** |
| `RATE_LIMIT_WINDOW_MS` / `RATE_LIMIT_MAX_REQUESTS`            | `60000` / `300`                         | Per client IP, per instance                                              |
| `REQUEST_BODY_LIMIT`                                          | `100kb`                                 |                                                                          |
| `TRUST_PROXY_HOPS`                                            | `0`                                     | Set to the number of reverse proxies in front of the API                 |
| `SHUTDOWN_TIMEOUT_MS`                                         | `10000`                                 | Graceful-shutdown deadline                                               |
| `LOG_LEVEL`                                                   | dev `debug`, test `silent`, prod `info` |                                                                          |
| `API_DOCS_ENABLED`                                            | `true` (prod: `false`)                  | Serves `/api/v1/openapi.json`                                            |

### Web — `apps/web/.env.local` (schema: `apps/web/lib/env/schema.ts`)

| Variable                | Required     | Notes                                                                          |
| ----------------------- | ------------ | ------------------------------------------------------------------------------ |
| `NEXT_PUBLIC_SITE_URL`  | yes          | Canonical site URL (metadata). **Compiled in at build time.**                  |
| `NEXT_PUBLIC_API_URL`   | yes          | API base URL for the browser; also used for CSP `connect-src`. **Build time.** |
| `API_INTERNAL_URL`      | no           | API base URL for server-side rendering (defaults to the public URL)            |
| `SITE_INDEXING_ENABLED` | no (`false`) | Enables `robots.txt` allow and `index` metadata                                |

## Database

- **Prisma ORM 7.** The connection URL lives in `apps/api/prisma.config.ts`, not in the schema. The
  client is generated to `apps/api/src/generated/prisma` (git-ignored) on install and on build. Run
  `pnpm db:generate` after changing the schema.
- **Connection management.** One `PrismaClient` per process uses the `pg` driver adapter and pool
  (`DATABASE_POOL_*`). Connections open lazily, so the API starts even when the database is down, and
  readiness reports the outage. The pool is closed during graceful shutdown.
- **Migrations.** `pnpm db:migrate` (development: create + apply), `pnpm db:migrate:deploy` (apply
  only; used by CI, the `migrate` container and integration tests), `pnpm db:status`.
- **Environments.** `originverse_dev` for development, `originverse_test` for integration tests
  (migrated automatically before each run), and production through `DATABASE_URL` only.
- **Safe reset.** `pnpm db:reset -- --yes` drops and re-migrates the local development database. It
  refuses to run when `NODE_ENV=production`, when the host is not local, when the database name looks
  like production, or when `--yes` is missing.
- **Start from scratch.** `docker compose down --volumes` deletes the local database volume
  (destructive).

## Troubleshooting

- **Port already allocated.** Change `POSTGRES_HOST_PORT` in `.env` and the port in
  `apps/api/.env`.
- **`Invalid environment configuration`.** The message lists the variables to fix.
- **Web shows "Unavailable".** Check that the API is running (`curl
http://127.0.0.1:4000/api/v1/health`) and that `API_INTERNAL_URL` / `NEXT_PUBLIC_API_URL` point to
  it.
