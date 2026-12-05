# API conventions

## Versioning and base path

All endpoints live under **`/api/v1`** (`API_BASE_PATH` in `@originverse/types`). A breaking change
adds a new version prefix. A version is never changed in place.

## Response envelopes

Every JSON response carries `meta.requestId`, which matches the `X-Request-Id` response header.

```jsonc
// Success
{ "data": { /* payload */ }, "meta": { "requestId": "1f0c…" } }

// Error
{
  "error": {
    "code": "VALIDATION_FAILED",          // stable, machine-readable
    "message": "The request is invalid.",  // safe, human-readable
    "issues": [                            // only for VALIDATION_FAILED
      { "location": "query", "path": "limit", "code": "too_big", "message": "…" }
    ]
  },
  "meta": { "requestId": "1f0c…" }
}
```

Types: `ApiSuccessResponse<T>` and `ApiErrorResponse` (`packages/types`). Runtime schemas:
`apiSuccessResponseSchema(data)` and `apiErrorResponseSchema` (`packages/validation`). Clients
branch on `error.code`, never on `message`.

| Code                     | HTTP | When                                                                       |
| ------------------------ | ---- | -------------------------------------------------------------------------- |
| `BAD_REQUEST`            | 400  | Malformed JSON or another unprocessable request                            |
| `VALIDATION_FAILED`      | 400  | Params, query or body fail their Zod schema                                |
| `NOT_FOUND`              | 404  | Unknown route or resource (the path is not echoed back)                    |
| `PAYLOAD_TOO_LARGE`      | 413  | Body exceeds `REQUEST_BODY_LIMIT`                                          |
| `UNSUPPORTED_MEDIA_TYPE` | 415  | Unsupported content encoding or charset                                    |
| `RATE_LIMITED`           | 429  | Rate limit exceeded (see `RateLimit` and `Retry-After` headers)            |
| `SERVICE_UNAVAILABLE`    | 503  | A dependency is temporarily unavailable                                    |
| `INTERNAL_ERROR`         | 500  | Anything unexpected. Details are only in server logs, linked by request ID |

**Exception:** `GET /readiness` returns its report in the success envelope with HTTP **503** when not
ready, so that orchestrators use the status code and operators see which check failed.

## Endpoints (Phase 01)

| Method | Path                   | Description                                                                                                                                                                                                                                     |
| ------ | ---------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| GET    | `/api/v1/health`       | Liveness: `{ status: "ok", uptimeSeconds, timestamp }`. Never touches dependencies.                                                                                                                                                             |
| GET    | `/api/v1/readiness`    | Readiness: `{ status: "ready"\|"not_ready", timestamp, checks: { database: { status: "up"\|"down", latencyMs } } }`. 200 or 503. Runs `SELECT 1` with a `READINESS_TIMEOUT_MS` deadline and never exposes error messages, hosts or credentials. |
| GET    | `/api/v1/openapi.json` | OpenAPI 3.1 document (enabled by default outside production, `API_DOCS_ENABLED`).                                                                                                                                                               |

## Request validation

Validate every input at the boundary with `validateRequest({ params?, query?, body? })` and read the
parsed values with `getValidated(res, schemas)`:

```ts
const schemas = {
  query: z.object({ q: z.string().min(2), limit: z.coerce.number().max(50).default(10) }),
};
router.get("/search", validateRequest(schemas), (req, res) => {
  const { query } = getValidated(res, schemas); // typed and defaulted
});
```

Bodies are JSON only (`application/json`) and size-limited. Query strings use Express's `simple`
parser, so nested objects are not allowed.

## Headers

- `X-Request-Id`: accepted from clients when it matches `^[A-Za-z0-9][A-Za-z0-9._:-]{0,127}$`;
  otherwise a UUID is generated. Always returned, and exposed to browsers through CORS.
- `Cache-Control: no-store` on all API responses until per-route caching is designed.
- Rate-limit headers follow the IETF draft-8 `RateLimit` / `RateLimit-Policy` format.

## OpenAPI

The document is generated from the **same Zod schemas** that validate at runtime
(`*.openapi.ts` per module), so it cannot drift from the implementation. Component names use Zod's
native `.meta({ id })`. To browse it, load `http://127.0.0.1:4000/api/v1/openapi.json` into any
OpenAPI viewer.
