import express from "express";
import request from "supertest";
import { describe, expect, it } from "vitest";
import { z } from "zod";

import { errorHandler } from "../../src/middleware/error-handler.js";
import { notFound } from "../../src/middleware/not-found.js";
import { requestId } from "../../src/middleware/request-id.js";
import { getValidated, validateRequest } from "../../src/middleware/validate-request.js";
import { AppError } from "../../src/shared/errors/app-error.js";
import { sendData } from "../../src/shared/http/responses.js";
import { createCapturingLogger } from "../helpers/test-app.js";

function buildApp() {
  const { logger, output } = createCapturingLogger();
  const app = express();
  app.use(requestId());
  app.use(express.json());

  app.get("/app-error", () => {
    throw AppError.serviceUnavailable("Search is temporarily unavailable.");
  });
  app.get("/crash", () => {
    throw new Error("connection to db-internal.example:5432 failed for user admin");
  });
  app.get("/async-crash", async () => {
    await Promise.resolve();
    throw new TypeError("Cannot read properties of undefined (reading 'secretField')");
  });

  const searchSchemas = {
    query: z.object({
      q: z.string().min(2),
      limit: z.coerce.number().int().min(1).max(50).default(10),
    }),
  };
  app.get("/search", validateRequest(searchSchemas), (_req, res) => {
    const { query } = getValidated(res, searchSchemas);
    sendData(res, 200, query);
  });

  const createSchemas = { body: z.strictObject({ title: z.string().min(1).max(200) }) };
  app.post("/items", validateRequest(createSchemas), (_req, res) => {
    sendData(res, 201, getValidated(res, createSchemas).body);
  });

  app.use(notFound());
  app.use(errorHandler(logger));
  return { app, logs: output };
}

describe("error-handling middleware", () => {
  it("renders AppErrors with their status, code and message", async () => {
    const { app } = buildApp();
    const response = await request(app).get("/app-error").expect(503);
    expect(response.body).toEqual({
      error: { code: "SERVICE_UNAVAILABLE", message: "Search is temporarily unavailable." },
      meta: { requestId: response.headers["x-request-id"] },
    });
  });

  it.each(["/crash", "/async-crash"])(
    "hides internal details of unexpected errors (%s) but logs them",
    async (path) => {
      const { app, logs } = buildApp();
      const response = await request(app).get(path).expect(500);

      expect(response.body.error).toEqual({
        code: "INTERNAL_ERROR",
        message: "An unexpected error occurred.",
      });
      const raw = JSON.stringify(response.body);
      expect(raw).not.toMatch(/db-internal|secretField|stack|admin/);

      // The original error (with stack) is in the server log, tagged with the request id.
      expect(logs()).toContain(response.headers["x-request-id"]);
      expect(logs()).toMatch(/db-internal|secretField/);
    },
  );
});

describe("validateRequest middleware", () => {
  it("passes parsed and defaulted values to the handler", async () => {
    const { app } = buildApp();
    const response = await request(app).get("/search?q=origin").expect(200);
    expect(response.body.data).toEqual({ q: "origin", limit: 10 });
  });

  it("rejects invalid query parameters with VALIDATION_FAILED issues", async () => {
    const { app } = buildApp();
    const response = await request(app).get("/search?q=a&limit=500").expect(400);

    expect(response.body.error.code).toBe("VALIDATION_FAILED");
    expect(response.body.error.issues).toEqual([
      { location: "query", path: "q", code: "too_small", message: expect.any(String) },
      { location: "query", path: "limit", code: "too_big", message: expect.any(String) },
    ]);
  });

  it("rejects invalid bodies without echoing the submitted values", async () => {
    const { app } = buildApp();
    const response = await request(app)
      .post("/items")
      .send({ title: "", injected: "<img src=x onerror=alert(1)>" })
      .expect(400);

    const paths = response.body.error.issues.map((issue: { path: string }) => issue.path);
    expect(paths).toContain("title");
    expect(JSON.stringify(response.body)).not.toContain("onerror");
  });

  it("accepts valid bodies", async () => {
    const { app } = buildApp();
    const response = await request(app).post("/items").send({ title: "Writing" }).expect(201);
    expect(response.body.data).toEqual({ title: "Writing" });
  });
});
