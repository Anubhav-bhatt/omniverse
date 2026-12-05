import { describe, expect, it, vi } from "vitest";

import { healthResponseSchema, readinessResponseSchema } from "@originverse/validation";

import { ApiClientError, createApiClient } from "@/lib/api/client";

const health = {
  data: { status: "ok", uptimeSeconds: 5, timestamp: "2026-12-06T10:00:00.000Z" },
  meta: { requestId: "req-1" },
};

function jsonResponse(body: unknown, status = 200, headers: Record<string, string> = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json", ...headers },
  });
}

async function captureError(promise: Promise<unknown>): Promise<ApiClientError> {
  try {
    await promise;
  } catch (error) {
    if (error instanceof ApiClientError) return error;
    throw error;
  }
  throw new Error("Expected an ApiClientError");
}

describe("API client", () => {
  it("calls the versioned endpoint and returns the validated body", async () => {
    const fetchMock = vi.fn<typeof fetch>(() =>
      Promise.resolve(jsonResponse(health, 200, { "x-request-id": "req-1" })),
    );
    const client = createApiClient({ baseUrl: "http://api.test", fetch: fetchMock });

    const result = await client.get("/health", { schema: healthResponseSchema });

    expect(fetchMock).toHaveBeenCalledWith(
      "http://api.test/api/v1/health",
      expect.objectContaining({ method: "GET", cache: "no-store" }),
    );
    expect(result).toEqual({ status: 200, body: health, requestId: "req-1" });
  });

  it("rejects responses that violate the contract", async () => {
    const client = createApiClient({
      baseUrl: "http://api.test",
      fetch: () => Promise.resolve(jsonResponse({ data: { status: "maybe" }, meta: {} })),
    });
    const error = await captureError(client.get("/health", { schema: healthResponseSchema }));
    expect(error.kind).toBe("invalid_response");
  });

  it("maps API error envelopes to typed errors", async () => {
    const client = createApiClient({
      baseUrl: "http://api.test",
      fetch: () =>
        Promise.resolve(
          jsonResponse(
            {
              error: { code: "RATE_LIMITED", message: "Too many requests." },
              meta: { requestId: "r" },
            },
            429,
            { "x-request-id": "r" },
          ),
        ),
    });
    const error = await captureError(client.get("/health", { schema: healthResponseSchema }));
    expect(error).toMatchObject({
      kind: "http",
      status: 429,
      code: "RATE_LIMITED",
      requestId: "r",
    });
  });

  it("accepts additional statuses when the contract allows them (readiness 503)", async () => {
    const notReady = {
      data: {
        status: "not_ready",
        timestamp: "2026-12-06T10:00:00.000Z",
        checks: { database: { status: "down", latencyMs: 3 } },
      },
      meta: { requestId: "req-2" },
    };
    const client = createApiClient({
      baseUrl: "http://api.test",
      fetch: () => Promise.resolve(jsonResponse(notReady, 503)),
    });
    const result = await client.get("/readiness", {
      schema: readinessResponseSchema,
      acceptStatuses: [200, 503],
    });
    expect(result.status).toBe(503);
    expect(result.body.data.status).toBe("not_ready");
  });

  it("reports network failures", async () => {
    const client = createApiClient({
      baseUrl: "http://api.test",
      fetch: () => Promise.reject(new TypeError("fetch failed")),
    });
    const error = await captureError(client.get("/health", { schema: healthResponseSchema }));
    expect(error.kind).toBe("network");
  });

  it("times out slow responses", async () => {
    const client = createApiClient({
      baseUrl: "http://api.test",
      timeoutMs: 20,
      fetch: (_url, init) =>
        new Promise((_resolve, reject) => {
          init?.signal?.addEventListener("abort", () => {
            reject(init.signal?.reason as Error);
          });
        }),
    });
    const error = await captureError(client.get("/health", { schema: healthResponseSchema }));
    expect(error.kind).toBe("timeout");
  });
});
