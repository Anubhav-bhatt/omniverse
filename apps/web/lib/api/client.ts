import type { z } from "zod";

import { API_BASE_PATH, REQUEST_ID_HEADER } from "@originverse/types";
import type { ApiErrorCode } from "@originverse/types";
import { apiErrorResponseSchema } from "@originverse/validation";

export type ApiClientErrorKind = "network" | "timeout" | "http" | "invalid_response";

/** Every failure of the API client is reported as an ApiClientError with a stable `kind`. */
export class ApiClientError extends Error {
  readonly kind: ApiClientErrorKind;
  readonly status: number | undefined;
  readonly code: ApiErrorCode | undefined;
  readonly requestId: string | undefined;

  constructor(
    kind: ApiClientErrorKind,
    message: string,
    details: { status?: number; code?: ApiErrorCode; requestId?: string; cause?: unknown } = {},
  ) {
    super(message, { cause: details.cause });
    this.name = "ApiClientError";
    this.kind = kind;
    this.status = details.status;
    this.code = details.code;
    this.requestId = details.requestId;
  }
}

export interface ApiClientOptions {
  /** Origin of the API, e.g. http://127.0.0.1:4000 (the versioned base path is added). */
  baseUrl: string;
  timeoutMs?: number;
  /** Injectable for tests. */
  fetch?: typeof fetch;
}

export interface ApiGetOptions<TSchema extends z.ZodType> {
  /** Runtime contract for the response body; responses that do not match are rejected. */
  schema: TSchema;
  /** HTTP statuses whose body matches `schema` (default: [200]). */
  acceptStatuses?: readonly number[];
  signal?: AbortSignal;
  timeoutMs?: number;
}

export interface ApiResult<TData> {
  status: number;
  body: TData;
  requestId: string | undefined;
}

/**
 * The single, centralised way the web app talks to the Originverse REST API.
 * Responses are validated against the shared Zod contracts before they reach UI code.
 */
export function createApiClient({
  baseUrl,
  timeoutMs: defaultTimeoutMs = 5000,
  fetch: fetchImpl = globalThis.fetch,
}: ApiClientOptions) {
  async function get<TSchema extends z.ZodType>(
    path: `/${string}`,
    { schema, acceptStatuses = [200], signal, timeoutMs }: ApiGetOptions<TSchema>,
  ): Promise<ApiResult<z.output<TSchema>>> {
    const timeoutSignal = AbortSignal.timeout(timeoutMs ?? defaultTimeoutMs);
    const signals = signal ? [timeoutSignal, signal] : [timeoutSignal];

    let response: Response;
    try {
      response = await fetchImpl(`${baseUrl}${API_BASE_PATH}${path}`, {
        method: "GET",
        headers: { Accept: "application/json" },
        cache: "no-store",
        signal: AbortSignal.any(signals),
      });
    } catch (error) {
      // Checking our own signal is realm-independent (unlike `instanceof DOMException`).
      const timedOut = timeoutSignal.aborted;
      throw new ApiClientError(
        timedOut ? "timeout" : "network",
        timedOut ? "The API did not respond in time." : "The API could not be reached.",
        { cause: error },
      );
    }

    const requestId = response.headers.get(REQUEST_ID_HEADER) ?? undefined;
    const body: unknown = await response.json().catch(() => undefined);

    if (!acceptStatuses.includes(response.status)) {
      const apiError = apiErrorResponseSchema.safeParse(body);
      throw new ApiClientError(
        "http",
        apiError.success
          ? apiError.data.error.message
          : `Unexpected HTTP status ${response.status}.`,
        {
          status: response.status,
          ...(apiError.success ? { code: apiError.data.error.code } : {}),
          ...(requestId ? { requestId } : {}),
        },
      );
    }

    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      throw new ApiClientError("invalid_response", "The API response did not match its contract.", {
        status: response.status,
        ...(requestId ? { requestId } : {}),
        cause: parsed.error,
      });
    }
    return { status: response.status, body: parsed.data, requestId };
  }

  return { get };
}

export type ApiClient = ReturnType<typeof createApiClient>;
