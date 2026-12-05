# 0006 — OpenAPI generated from the runtime Zod schemas

**Status:** Accepted (Phase 01)

**Decision.** Each module registers its paths (`*.openapi.ts`) with `@asteasolutions/zod-to-openapi`,
using the same Zod schemas that validate requests and responses. Components are named with Zod's
native `.meta({ id })` rather than prototype patching: `extendZodWithOpenApi` failed under Vitest
because the library's CommonJS entry loaded a second Zod instance. The OpenAPI 3.1 document is
served as JSON at `/api/v1/openapi.json`. It is on by default outside production and off by default
in production. Swagger UI is not bundled, which avoids extra dependencies and CSP relaxations.

**Consequences.** Documentation cannot drift from validation. Developers view the document with any
OpenAPI tool.
