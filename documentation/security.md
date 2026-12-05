# Security conventions

Phase 01 puts **foundational** controls in place. These controls do **not** make the application
secure on their own: there is no authentication, authorization, CSRF protection or content
sanitization yet, because there is nothing to protect with them. Each of those is listed under
[Future requirements](#future-requirements).

## Implemented controls

| Control                | Implementation                                                                                                                                                                                                                                                                   |
| ---------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Security headers (API) | Helmet: CSP `default-src 'none'; frame-ancestors 'none'`, HSTS, `nosniff`, `Referrer-Policy: no-referrer`, CORP `same-site`, no `X-Powered-By`                                                                                                                                   |
| Security headers (web) | `next.config.ts`: baseline CSP (`connect-src` limited to self + API origin, `frame-ancestors 'none'`, `object-src 'none'`), `X-Frame-Options: DENY`, `nosniff`, `Referrer-Policy`, `Permissions-Policy`, COOP, HSTS (production builds), no `X-Powered-By`                       |
| CORS                   | Exact-origin allow-list from `CORS_ALLOWED_ORIGINS`. Required in production, where `*` is rejected. Methods `GET`/`HEAD` only; credentials disabled                                                                                                                              |
| Body limits            | JSON only, `REQUEST_BODY_LIMIT` (default 100 kB), strict JSON parsing                                                                                                                                                                                                            |
| Rate limiting          | `express-rate-limit`, per client IP, standard `RateLimit` headers, consistent `RATE_LIMITED` envelope. `TRUST_PROXY_HOPS` must match the real proxy count so clients cannot spoof `X-Forwarded-For`                                                                              |
| Input validation       | Zod at every boundary (env, request params/query/body, API responses in the web client)                                                                                                                                                                                          |
| Safe errors            | Unknown errors become `INTERNAL_ERROR` with a generic message. Validation issues never echo submitted values. 404s never echo the path                                                                                                                                           |
| Readiness              | Reports only `up`/`down` plus latency. Database errors are logged, never returned                                                                                                                                                                                                |
| Secrets                | Environment variables only. All `.env*` files are git-ignored except `*.example` templates with placeholders. Compose refuses to start without `POSTGRES_PASSWORD`                                                                                                               |
| Log hygiene            | The access log records method, path (no query string), status and request ID only, never headers or bodies. Redaction covers `authorization`, `cookie`, `set-cookie`, `password`, `token`, `secret`, `apiKey`, `connectionString`, `databaseUrl`                                 |
| Configuration errors   | Name the invalid variables, never their values                                                                                                                                                                                                                                   |
| Production defaults    | `LOG_LEVEL=info`, OpenAPI disabled, CORS must be explicit, search-engine indexing disabled unless `SITE_INDEXING_ENABLED=true`                                                                                                                                                   |
| Database exposure      | Port published on `127.0.0.1` only. The web container is not on the `data` network. Only the API package depends on a database driver, and ESLint blocks database imports in the web app                                                                                         |
| Containers             | Non-root `node` user, production-only dependencies, `init: true` for signal handling, no secrets baked into images                                                                                                                                                               |
| Supply chain           | Lockfile with `--frozen-lockfile` in CI. pnpm `minimumReleaseAge: 1440` (no package versions younger than 24 h). Install scripts only for an explicit allow-list (`allowBuilds`). GitHub Actions pinned to commit SHAs. `pnpm audit --audit-level high` in CI. Dependabot weekly |

## Known gaps (accepted for Phase 01)

- **The web CSP allows inline scripts.** Next.js bootstrap scripts and the pre-paint theme script
  require `'unsafe-inline'` while pages stay statically renderable. Plan: nonce- or hash-based CSP
  once the rendering strategy is final (Phase 03).
- **The rate-limit store is per instance and in memory.** Before running more than one API instance,
  move it to a shared store (PostgreSQL first).
- **No TLS locally.** TLS terminates at the hosting edge, which will be chosen with the deployment
  phase.
- **No automated SAST.** CodeQL is free only for public repositories. Enable it if the repository is
  public.

## Future requirements

Each of these must be designed before the feature that needs it.

- **Authentication** (Phase 02+): self-hosted and free (no paid identity provider). Use HttpOnly,
  `Secure`, `SameSite=Lax` session cookies, Argon2id password hashing, account lockout and
  breach-aware password rules.
- **Authorization**: role- and permission-based checks for Community and Governance (contributor,
  moderator, editor, administrator), enforced in services rather than only in routes.
- **CSRF**: required as soon as cookie authentication exists. Use `SameSite` cookies plus
  double-submit or origin checks, and add `credentials: true` in CORS only together with CSRF.
- **Content sanitization**: user-contributed rich text must be sanitized server-side with an
  allow-list before storage and rendering. Never render untrusted HTML directly.
- **Moderation and verification**: audit logging of editorial actions, immutable revision history,
  and a separation between community signals and factual verification status.
- **Privacy**: data-retention rules, export and deletion of personal data, and legal review for
  jurisdictions served.
