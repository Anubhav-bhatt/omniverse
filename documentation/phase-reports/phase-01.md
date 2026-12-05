# Phase 01 — Project foundation: implementation report

**Date:** 2026-12-06 · **Status:** PASS WITH LIMITATIONS · **Next step:** review and approval
before Phase 02

## Scope delivered

The engineering foundation only: a pnpm monorepo with an Express API (modular monolith), a Next.js
web app, shared contract, validation, UI and configuration packages, PostgreSQL through Prisma 7,
Docker infrastructure, tests, CI configuration and documentation. No product features were built.
The web app has one temporary page that checks the foundation.

## Acceptance criteria

| Criterion                        | Evidence                                                                                                                          | Result               |
| -------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- | -------------------- |
| Monorepo established             | `pnpm-workspace.yaml` (7 workspaces, catalog, lockfile)                                                                           | ✅                   |
| Frontend and backend start       | `pnpm dev` (hot reload), `pnpm start` (production builds, used by e2e), `pnpm stack:up` (containers) all served traffic           | ✅                   |
| PostgreSQL connectivity          | Integration tests against PostgreSQL 18.7 (queries, pool limit, migrations table)                                                 | ✅                   |
| Prisma configured                | Prisma 7.10.1, `prisma.config.ts`, pg adapter, `migrate deploy`/`status` verified, CLI checked after the security override        | ✅                   |
| Health and readiness accurate    | Unit and integration tests (ready, unreachable and timeout cases); container stack returned `ready`                               | ✅                   |
| Frontend → backend communication | Playwright: SSR status and browser re-check across origins under CORS                                                             | ✅                   |
| Environment validated            | Zod schemas for API and web, plus Compose `:?` guard; tests for defaults, production rules and secret-free errors                 | ✅                   |
| Foundational security controls   | See `documentation/security.md`; covered by tests (headers, CORS, limits, redaction, no-leak errors)                              | ✅                   |
| Docker infrastructure works      | `infra:up` (healthy, test DB created) and `stack:up` (migrate → API → web healthy, non-root, network isolation, graceful SIGTERM) | ✅ (arm64 only)      |
| Type checking / linting pass     | `pnpm typecheck`, `pnpm lint` exit 0                                                                                              | ✅                   |
| Implemented tests pass           | 133 tests, 0 failures (below)                                                                                                     | ✅                   |
| Production builds pass           | `pnpm build` exit 0; Docker images build                                                                                          | ✅                   |
| Documentation complete           | `README.md`, `documentation/*`, 9 ADRs, this report                                                                               | ✅                   |
| No secrets committed             | Only `*.env.example` templates with placeholders are tracked; `.env*` are git-ignored                                             | ✅ (no commits made) |
| No unauthorized features         | Only health, readiness and OpenAPI endpoints plus the foundation page                                                             | ✅                   |

## Verification results (local, macOS arm64, Node 24.19.0, pnpm 11.24.0, Docker 29.8)

| Command                                                | Result                                                     |
| ------------------------------------------------------ | ---------------------------------------------------------- |
| `pnpm format:check`                                    | pass                                                       |
| `pnpm lint`                                            | pass (0 errors, 0 warnings)                                |
| `pnpm typecheck`                                       | pass                                                       |
| `pnpm test:unit`                                       | **114 passed** (validation 16, ui 2, api 51, web 45)       |
| `pnpm test:integration`                                | **6 passed** (real PostgreSQL 18.7)                        |
| `pnpm build`                                           | pass (packages, API `tsc`, Next.js 16.5 Turbopack)         |
| `pnpm test:e2e`                                        | **13 passed** (Chromium; includes 3 axe WCAG 2.2 AA scans) |
| `pnpm audit --audit-level high`                        | no known vulnerabilities (after the `effect` override)     |
| `docker compose --profile app build` + `pnpm stack:up` | images built; all services healthy; manual probes passed   |

**Not executed:** the GitHub Actions workflow and Dependabot configuration. There is no remote, and
nothing was pushed. Each CI step runs the same commands verified locally, but the hosted run itself
(Ubuntu runners, service containers, `POSTGRES_HOST_AUTH_METHOD=trust`) is unverified.

## Decisions and deviations

All are recorded in [ADRs](../decisions/README.md). The notable ones:

- **TypeScript 6.0, not 7.0**, because of lint-toolchain compatibility. **Prisma 7.10.1, not the
  `8.0.0-rc` tagged `latest`.** **ESLint 10** with a documented peer-range exception, because ESLint 9
  is end of life.
- **Security override** of `effect` → `^3.22.6` (GHSA-7589-6fvf-x4pw) until Prisma updates its pin.
- **OpenAPI** uses Zod-native `.meta({ id })`. `extendZodWithOpenApi` broke under Vitest (dual Zod
  instance).
- **Database host port 54329** because 5432, 5433 and 55432 were already in use on the reference
  machine.
- **`output: "standalone"` only for container builds**, because `next start` does not support it.
- **No route-level `loading.tsx`**, so that unknown URLs return a real HTTP 404. Explicit `<Suspense>`
  is used instead.
- **Error boundaries use `retry()`**, the Next.js 16.3+ API that re-fetches, instead of `reset()`.

## Known limitations

- The CI workflow has not run on GitHub (see above). Docker was verified on arm64 only. End-to-end
  tests cover Chromium only.
- `pnpm db:reset` was **not executed**, because it is destructive. Only its guard logic is
  unit-tested. Prisma may additionally ask for explicit consent when an AI agent runs `migrate reset`.
- No migrations exist yet (no business schema, by design). The migration pipeline is verified with
  zero migrations.
- The web CSP allows inline scripts. The rate limiter is in memory per instance. There is no TLS
  locally (details in `documentation/security.md`).
- Readiness does not switch to `not_ready` before shutdown. The server stops accepting connections
  immediately on SIGTERM instead.
- Design tokens are provisional. The final visual identity is Phase 03.
- `pnpm` `minimumReleaseAge` (24 h) can delay an urgent fresh patch. Use a scoped exclusion if one
  is needed.
- `apps/web/AGENTS.md` is generated and re-created by Next.js 16.5 (`next dev`). It was left in place
  for you to decide whether to commit it.

## Unresolved requirements (need product decisions)

Nothing below was assumed in code.

1. **Launch languages** and their order, including whether a right-to-left language is in the first
   wave.
2. **Hosting and deployment target and budget.** This determines TLS, database hosting, backups, the
   shared rate-limit store and observability.
3. **Domain and canonical URL**, and when search-engine indexing should be enabled.
4. **Accessibility target.** WCAG 2.2 AA was used as the working target. Confirm it.
5. **Browser support.** The Next.js 16 defaults (Chrome/Edge/Firefox 111+, Safari 16.4+) were assumed.
6. **Identity model** for Phase 02+: account types, whether contributions can be anonymous, and
   free/self-hosted authentication constraints.
7. **Governance model**: roles, verification workflow, citation and source standards, appeals.
8. **Content licensing** for user contributions and **privacy/jurisdiction** requirements
   (retention, deletion).
9. **Observability**: whether to add free or self-hosted error tracking and privacy-respecting
   analytics.
10. **Backup and restore** objectives (RPO/RTO) for the production database.

## Phase 02 readiness

**Ready to start once this report is approved.** The module convention (routes → controller →
service → repository), the shared contract packages, migrations, the test harnesses
(unit/API/integration/e2e) and CI are in place for the first domain schemas. Items 1, 6 and 7 above
should be decided before the Phase 02 data model is finalized.
