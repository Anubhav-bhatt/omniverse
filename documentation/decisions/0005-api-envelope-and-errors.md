# 0005 — Uniform response envelopes and stable error codes

**Status:** Accepted (Phase 01)

**Decision.** Successes are `{ data, meta: { requestId } }` and errors are
`{ error: { code, message, issues? }, meta: { requestId } }`. Error codes are a closed list in
`@originverse/types`. Unknown failures become `INTERNAL_ERROR` with a generic message, and details
go only to logs, linked by request ID. Validation issues contain location, path, code and message,
never the rejected value. One documented exception: readiness returns its report with HTTP 503 when
not ready.

**Consequences.** Clients handle every endpoint the same way and can validate responses at runtime
(the web API client does). Adding an error code is a contract change and requires a minor version
review.
