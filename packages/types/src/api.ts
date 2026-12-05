/** Current public API version and its base path. */
export const API_VERSION = "v1";
export const API_BASE_PATH = `/api/${API_VERSION}`;

/** Header carrying the correlation identifier across services and logs. */
export const REQUEST_ID_HEADER = "x-request-id";

/** Stable, machine-readable error codes. Clients must branch on these, never on messages. */
export const API_ERROR_CODES = [
  "BAD_REQUEST",
  "VALIDATION_FAILED",
  "NOT_FOUND",
  "PAYLOAD_TOO_LARGE",
  "UNSUPPORTED_MEDIA_TYPE",
  "RATE_LIMITED",
  "SERVICE_UNAVAILABLE",
  "INTERNAL_ERROR",
] as const;

export type ApiErrorCode = (typeof API_ERROR_CODES)[number];

/** Metadata present on every response, successful or not. */
export interface ApiResponseMeta {
  requestId: string;
}

/** Envelope for every successful response. */
export interface ApiSuccessResponse<TData> {
  data: TData;
  meta: ApiResponseMeta;
}

export type ApiIssueLocation = "params" | "query" | "body" | "headers";

/** A single validation problem. Never contains the rejected input value. */
export interface ApiIssue {
  location: ApiIssueLocation;
  path: string;
  code: string;
  message: string;
}

export interface ApiErrorBody {
  code: ApiErrorCode;
  message: string;
  issues?: ApiIssue[];
}

/** Envelope for every error response. */
export interface ApiErrorResponse {
  error: ApiErrorBody;
  meta: ApiResponseMeta;
}
