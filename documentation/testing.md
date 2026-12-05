# Testing

| Suite                        | Command                       | Needs                                                   | Location                                                    |
| ---------------------------- | ----------------------------- | ------------------------------------------------------- | ----------------------------------------------------------- |
| Unit and API (Supertest)     | `pnpm test:unit`              | nothing                                                 | `packages/*/tests`, `apps/api/tests/unit`, `apps/web/tests` |
| API integration              | `pnpm test:integration`       | PostgreSQL (`pnpm infra:up`), `TEST_DATABASE_URL`       | `apps/api/tests/integration`                                |
| End-to-end and accessibility | `pnpm build && pnpm test:e2e` | PostgreSQL migrated, Chromium (`pnpm test:e2e:install`) | `tests/e2e`                                                 |

## What is covered

- **Backend startup and shutdown**: the server binds, serves real HTTP traffic, lets in-flight
  requests finish, then closes and releases the database pool. Repeated signals are idempotent.
- **Health and readiness**: envelope shape, headers, readiness `ready` against real PostgreSQL,
  `not_ready` (503) against an unreachable database without leaking hosts, errors or credentials,
  and timeouts.
- **Database**: queries through Prisma and the pg adapter, the migrations table after
  `migrate deploy`, and the pool limit under concurrent load.
- **Environment validation**: API and web. Defaults, coercion, production rules, and no secret values
  in error messages.
- **Errors and validation**: AppError mapping, hidden internals with logged stacks, malformed JSON,
  oversized bodies, `validateRequest` success and failure without echoing input.
- **Unknown routes, CORS (allowed, denied, preflight), rate limiting, request-ID handling, log
  redaction, OpenAPI document, reset-guard safety rules.**
- **Frontend rendering**: status panel states, theme control, i18n helpers (negotiation, RTL
  detection, locale formatting), metadata, and the API client (contract validation, error mapping,
  timeouts).
- **Frontend-to-backend connectivity** (Playwright): the SSR status shows the real API and database
  as healthy, and the browser re-check reaches the API cross-origin under CORS.
- **Accessibility** (Playwright + axe-core): zero WCAG 2.2 AA violations in light and dark themes and
  on the 404 page. Also checks the skip link, `lang`/`dir`, theme persistence and reduced motion.
- **Production builds**: `pnpm build` in CI; e2e tests run against production builds.

## Conventions

- Tests assert behavior, not implementation details. Fakes are used only at real boundaries (injected
  repositories, injected `fetch`).
- The "database down" cases use a real unreachable address, not mocks.
- Integration tests refuse to run unless the target database name ends in `_test`. Migrations are
  applied automatically before each run.
