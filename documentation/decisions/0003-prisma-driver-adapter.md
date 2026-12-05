# 0003 — Prisma ORM 7 with the `pg` driver adapter

**Status:** Accepted (Phase 01)

**Decision.** Use the `prisma-client` generator (ESM output to `src/generated/prisma`, git-ignored and
generated on install and build) with `@prisma/adapter-pg`. The connection URL lives in
`prisma.config.ts`, as Prisma 7 requires, and the file loads `.env` only when present. The pool
(`max`, connection and idle timeouts) is configured explicitly, because pg's defaults include
_no connection timeout_. A single client per process connects lazily; readiness checks it with
`SELECT 1` under a deadline, and graceful shutdown disconnects it.

**Consequences.** No native query engine ships with the API runtime, which keeps images small.
Migrations use the Prisma CLI, so the container image has a separate `migrator` stage. Raw queries
must avoid column types the adapter cannot map (for example `void`).
