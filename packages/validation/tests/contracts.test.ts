import { describe, expect, it } from "vitest";

import {
  apiErrorResponseSchema,
  healthResponseSchema,
  readinessResponseSchema,
  requestIdSchema,
} from "../src/index.js";

const meta = { requestId: "req-123" };
const timestamp = "2026-12-06T10:00:00.000Z";

describe("requestIdSchema", () => {
  it.each(["abc", "0b1f2c3d-4e5f-4a6b-8c7d-9e0f1a2b3c4d", "trace.id:42_x"])(
    "accepts %s",
    (value) => {
      expect(requestIdSchema.safeParse(value).success).toBe(true);
    },
  );

  it.each(["", "-leading-dash", "has space", "line\nbreak", "x".repeat(129), "<script>"])(
    "rejects %j",
    (value) => {
      expect(requestIdSchema.safeParse(value).success).toBe(false);
    },
  );
});

describe("healthResponseSchema", () => {
  it("accepts a well-formed health envelope", () => {
    const result = healthResponseSchema.safeParse({
      data: { status: "ok", uptimeSeconds: 12, timestamp },
      meta,
    });
    expect(result.success).toBe(true);
  });

  it("rejects an envelope without meta.requestId", () => {
    const result = healthResponseSchema.safeParse({
      data: { status: "ok", uptimeSeconds: 12, timestamp },
      meta: {},
    });
    expect(result.success).toBe(false);
  });

  it("rejects an unexpected status value", () => {
    const result = healthResponseSchema.safeParse({
      data: { status: "degraded", uptimeSeconds: 12, timestamp },
      meta,
    });
    expect(result.success).toBe(false);
  });
});

describe("readinessResponseSchema", () => {
  it("accepts both ready and not_ready reports", () => {
    for (const [status, database] of [
      ["ready", "up"],
      ["not_ready", "down"],
    ] as const) {
      const result = readinessResponseSchema.safeParse({
        data: { status, timestamp, checks: { database: { status: database, latencyMs: 3 } } },
        meta,
      });
      expect(result.success).toBe(true);
    }
  });

  it("rejects negative latency", () => {
    const result = readinessResponseSchema.safeParse({
      data: { status: "ready", timestamp, checks: { database: { status: "up", latencyMs: -1 } } },
      meta,
    });
    expect(result.success).toBe(false);
  });
});

describe("apiErrorResponseSchema", () => {
  it("accepts a known error code with issues", () => {
    const result = apiErrorResponseSchema.safeParse({
      error: {
        code: "VALIDATION_FAILED",
        message: "The request is invalid.",
        issues: [{ location: "query", path: "limit", code: "too_big", message: "Too big" }],
      },
      meta,
    });
    expect(result.success).toBe(true);
  });

  it("rejects unknown error codes", () => {
    const result = apiErrorResponseSchema.safeParse({
      error: { code: "TEAPOT", message: "I'm a teapot" },
      meta,
    });
    expect(result.success).toBe(false);
  });
});
