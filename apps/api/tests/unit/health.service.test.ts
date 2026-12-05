import { describe, expect, it } from "vitest";

import { createHealthService } from "../../src/modules/health/health.service.js";
import { createCapturingLogger } from "../helpers/test-app.js";

const fixedNow = () => new Date("2026-12-06T12:00:00.000Z");

function serviceWith(pingDatabase: () => Promise<void>, readinessTimeoutMs = 1000) {
  const { logger, output } = createCapturingLogger();
  const service = createHealthService({
    repository: { pingDatabase },
    logger,
    readinessTimeoutMs,
    now: fixedNow,
    uptimeSeconds: () => 42,
  });
  return { service, logs: output };
}

describe("health service", () => {
  it("reports liveness without touching dependencies", () => {
    const { service } = serviceWith(() => Promise.reject(new Error("must not be called")));
    expect(service.getHealth()).toEqual({
      status: "ok",
      uptimeSeconds: 42,
      timestamp: "2026-12-06T12:00:00.000Z",
    });
  });

  it("is ready when the database answers", async () => {
    const { service } = serviceWith(() => Promise.resolve());
    const report = await service.getReadiness();
    expect(report).toMatchObject({ status: "ready", checks: { database: { status: "up" } } });
  });

  it("is not ready when the database query fails, and logs the cause", async () => {
    const { service, logs } = serviceWith(() => Promise.reject(new Error("ECONNREFUSED")));
    const report = await service.getReadiness();
    expect(report).toMatchObject({ status: "not_ready", checks: { database: { status: "down" } } });
    expect(logs()).toContain("ECONNREFUSED");
  });

  it("is not ready when the database does not answer within the timeout", async () => {
    const { service, logs } = serviceWith(() => new Promise(() => undefined), 50);
    const report = await service.getReadiness();
    expect(report.status).toBe("not_ready");
    expect(report.checks.database.latencyMs).toBeGreaterThanOrEqual(45);
    expect(logs()).toContain("timed out");
  });
});
