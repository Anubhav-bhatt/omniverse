# 0008 — Docker Compose infrastructure with loopback-only ports

**Status:** Accepted (Phase 01)

**Decision.** `docker-compose.yml` runs PostgreSQL 18 (UTF-8 and ICU collation, persistent volume,
health check, init script for the test database). Under the `app` profile it also runs a one-shot
`migrate` job, the API and the web app. Every published port binds to `127.0.0.1`. The database
password has no default. Two networks separate tiers: the web app joins only `edge`, so it cannot
reach the database. The default host port is 54329 so it does not collide with other local
databases.

**Consequences.** `pnpm infra:up` supports a hot-reload workflow on the host, and `pnpm stack:up`
gives a production-like containerized run. Docker is not a deployment target yet; hosting is chosen
in the deployment phase.
