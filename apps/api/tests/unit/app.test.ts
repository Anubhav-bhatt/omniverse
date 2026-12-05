import request from "supertest";
import { afterAll, describe, expect, it } from "vitest";

import { createTestApp } from "../helpers/test-app.js";

const { app, database } = createTestApp();
afterAll(() => database.$disconnect());

describe("GET /api/v1/health", () => {
  it("reports availability in the standard envelope", async () => {
    const response = await request(app).get("/api/v1/health").expect(200);

    expect(response.headers["content-type"]).toMatch(/application\/json/);
    expect(response.body).toEqual({
      data: { status: "ok", uptimeSeconds: expect.any(Number), timestamp: expect.any(String) },
      meta: { requestId: response.headers["x-request-id"] },
    });
  });

  it("sets security and caching headers", async () => {
    const response = await request(app).get("/api/v1/health").expect(200);

    expect(response.headers["x-powered-by"]).toBeUndefined();
    expect(response.headers["x-content-type-options"]).toBe("nosniff");
    expect(response.headers["x-frame-options"]).toBe("SAMEORIGIN");
    expect(response.headers["content-security-policy"]).toContain("default-src 'none'");
    expect(response.headers["strict-transport-security"]).toContain("max-age=");
    expect(response.headers["referrer-policy"]).toBe("no-referrer");
    expect(response.headers["cache-control"]).toBe("no-store");
  });
});

describe("request correlation", () => {
  it("reuses a well-formed incoming X-Request-Id", async () => {
    const response = await request(app)
      .get("/api/v1/health")
      .set("X-Request-Id", "web-1234.abcd")
      .expect(200);
    expect(response.headers["x-request-id"]).toBe("web-1234.abcd");
    expect(response.body.meta.requestId).toBe("web-1234.abcd");
  });

  it("replaces malformed request ids with a generated UUID", async () => {
    const response = await request(app)
      .get("/api/v1/health")
      .set("X-Request-Id", "bad id with spaces <script>")
      .expect(200);
    expect(response.headers["x-request-id"]).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/,
    );
  });
});

describe("GET /api/v1/readiness without a database", () => {
  it("returns 503 and does not leak infrastructure details", async () => {
    const response = await request(app).get("/api/v1/readiness").expect(503);

    expect(response.body.data).toEqual({
      status: "not_ready",
      timestamp: expect.any(String),
      checks: { database: { status: "down", latencyMs: expect.any(Number) } },
    });
    const raw = JSON.stringify(response.body);
    for (const secret of ["127.0.0.1", "ECONNREFUSED", "not-a-real-password", "postgresql"]) {
      expect(raw).not.toContain(secret);
    }
  });
});

describe("unknown routes", () => {
  it.each(["/api/v1/does-not-exist", "/api/v2/health", "/"])(
    "returns the 404 error envelope for %s",
    async (path) => {
      const response = await request(app).get(path).expect(404);
      expect(response.body).toEqual({
        error: { code: "NOT_FOUND", message: "The requested resource was not found." },
        meta: { requestId: expect.any(String) },
      });
    },
  );

  it("returns 404 for unsupported methods on known paths", async () => {
    const response = await request(app).delete("/api/v1/health").expect(404);
    expect(response.body.error.code).toBe("NOT_FOUND");
  });
});

describe("request body handling", () => {
  it("rejects malformed JSON with BAD_REQUEST", async () => {
    const response = await request(app)
      .post("/api/v1/health")
      .set("Content-Type", "application/json")
      .send('{"broken":')
      .expect(400);
    expect(response.body.error).toEqual({
      code: "BAD_REQUEST",
      message: "The request body is not valid JSON.",
    });
  });

  it("rejects bodies over the configured limit with PAYLOAD_TOO_LARGE", async () => {
    const { app: smallLimitApp, database: db } = createTestApp({ REQUEST_BODY_LIMIT: "1kb" });
    const response = await request(smallLimitApp)
      .post("/api/v1/health")
      .set("Content-Type", "application/json")
      .send(JSON.stringify({ text: "x".repeat(2048) }))
      .expect(413);
    expect(response.body.error.code).toBe("PAYLOAD_TOO_LARGE");
    await db.$disconnect();
  });
});

describe("CORS", () => {
  it("allows configured origins", async () => {
    const response = await request(app)
      .get("/api/v1/health")
      .set("Origin", "http://localhost:3000")
      .expect(200);
    expect(response.headers["access-control-allow-origin"]).toBe("http://localhost:3000");
    expect(response.headers["access-control-expose-headers"]).toContain("x-request-id");
  });

  it("omits CORS headers for other origins", async () => {
    const response = await request(app)
      .get("/api/v1/health")
      .set("Origin", "https://evil.example")
      .expect(200);
    expect(response.headers["access-control-allow-origin"]).toBeUndefined();
  });

  it("answers preflight requests for allowed origins only", async () => {
    const allowed = await request(app)
      .options("/api/v1/health")
      .set("Origin", "http://localhost:3000")
      .set("Access-Control-Request-Method", "GET");
    expect(allowed.status).toBe(204);
    expect(allowed.headers["access-control-allow-methods"]).toBe("GET,HEAD");

    const denied = await request(app)
      .options("/api/v1/health")
      .set("Origin", "https://evil.example")
      .set("Access-Control-Request-Method", "GET");
    expect(denied.headers["access-control-allow-origin"]).toBeUndefined();
  });
});

describe("rate limiting", () => {
  it("returns RATE_LIMITED with standard headers once the limit is exceeded", async () => {
    const { app: limitedApp, database: db } = createTestApp({ RATE_LIMIT_MAX_REQUESTS: "2" });
    await request(limitedApp).get("/api/v1/health").expect(200);
    const second = await request(limitedApp).get("/api/v1/health").expect(200);
    expect(second.headers.ratelimit).toMatch(/r=0/);

    const blocked = await request(limitedApp).get("/api/v1/health").expect(429);
    expect(blocked.body.error.code).toBe("RATE_LIMITED");
    expect(blocked.headers["retry-after"]).toBeDefined();
    await db.$disconnect();
  });
});

describe("OpenAPI document", () => {
  it("documents the system endpoints", async () => {
    const response = await request(app).get("/api/v1/openapi.json").expect(200);
    expect(response.body.openapi).toBe("3.1.0");
    expect(Object.keys(response.body.paths)).toEqual(["/health", "/readiness"]);
    expect(response.body.paths["/readiness"].get.responses).toHaveProperty("503");
    expect(response.body.components.schemas).toHaveProperty("ErrorResponse");
  });

  it("is not served when documentation is disabled", async () => {
    const { app: noDocsApp, database: db } = createTestApp({ API_DOCS_ENABLED: "false" });
    await request(noDocsApp).get("/api/v1/openapi.json").expect(404);
    await db.$disconnect();
  });
});
