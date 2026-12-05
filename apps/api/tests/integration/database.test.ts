import request from "supertest";
import { afterAll, describe, expect, it } from "vitest";

import { createTestApp } from "../helpers/test-app.js";

const testDatabaseUrl = process.env.TEST_DATABASE_URL ?? "";
const { app, database } = createTestApp({ DATABASE_URL: testDatabaseUrl });

afterAll(() => database.$disconnect());

describe("PostgreSQL connectivity (real database)", () => {
  it("executes queries through Prisma and the pg driver adapter", async () => {
    const rows = await database.$queryRaw<{ version: string }[]>`SELECT version() AS version`;
    expect(rows[0]?.version).toMatch(/^PostgreSQL \d+/);
  });

  it("has the Prisma migrations table after migrate deploy", async () => {
    const rows = await database.$queryRaw<{ exists: boolean }[]>`
      SELECT to_regclass('public._prisma_migrations') IS NOT NULL AS exists`;
    expect(rows[0]?.exists).toBe(true);
  });

  it("honours the configured connection pool limit", async () => {
    const queries = Array.from(
      { length: 25 },
      () => database.$queryRaw`SELECT 1 AS ok FROM pg_sleep(0.01)`,
    );
    await expect(Promise.all(queries)).resolves.toHaveLength(25);

    const rows = await database.$queryRaw<{ count: bigint }[]>`
      SELECT count(*) AS count FROM pg_stat_activity
      WHERE application_name = 'originverse-api' AND datname = current_database()`;
    expect(Number(rows[0]?.count)).toBeLessThanOrEqual(10);
  });
});

describe("GET /api/v1/readiness (real database)", () => {
  it("reports ready with the database check up", async () => {
    const response = await request(app).get("/api/v1/readiness").expect(200);
    expect(response.body).toEqual({
      data: {
        status: "ready",
        timestamp: expect.any(String),
        checks: { database: { status: "up", latencyMs: expect.any(Number) } },
      },
      meta: { requestId: response.headers["x-request-id"] },
    });
  });
});
