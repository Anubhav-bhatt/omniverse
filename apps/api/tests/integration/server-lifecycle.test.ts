import type { AddressInfo } from "node:net";

import { describe, expect, it } from "vitest";

import {
  createGracefulShutdown,
  startHttpServer,
} from "../../src/infrastructure/http/http-server.js";
import { createTestApp } from "../helpers/test-app.js";

describe("server lifecycle", () => {
  it("starts, serves traffic end to end over HTTP, and shuts down gracefully", async () => {
    const { app, database, logs } = createTestApp({
      DATABASE_URL: process.env.TEST_DATABASE_URL ?? "",
    });
    const server = await startHttpServer(app, { host: "127.0.0.1", port: 0 });
    const { port } = server.address() as AddressInfo;
    const baseUrl = `http://127.0.0.1:${port}/api/v1`;

    const health = await fetch(`${baseUrl}/health`);
    expect(health.status).toBe(200);
    const readiness = await fetch(`${baseUrl}/readiness`);
    expect(readiness.status).toBe(200);

    let cleanedUp = false;
    const shutdown = createGracefulShutdown({
      server,
      logger: (await import("../helpers/test-app.js")).createCapturingLogger().logger,
      timeoutMs: 2000,
      cleanup: async () => {
        await database.$disconnect();
        cleanedUp = true;
      },
    });

    // Repeated signals must not trigger a second shutdown.
    await Promise.all([shutdown("SIGTERM"), shutdown("SIGINT")]);
    expect(cleanedUp).toBe(true);
    expect(server.listening).toBe(false);
    await expect(fetch(`${baseUrl}/health`)).rejects.toThrow();
    expect(logs()).not.toContain("Error while releasing resources");
  });

  it("lets in-flight requests finish before closing", async () => {
    const { app, database } = createTestApp({ DATABASE_URL: process.env.TEST_DATABASE_URL ?? "" });
    const server = await startHttpServer(app, { host: "127.0.0.1", port: 0 });
    const { port } = server.address() as AddressInfo;
    const { createCapturingLogger } = await import("../helpers/test-app.js");

    const inFlight = fetch(`http://127.0.0.1:${port}/api/v1/readiness`);
    await new Promise((resolve) => setTimeout(resolve, 5));
    const shutdown = createGracefulShutdown({
      server,
      logger: createCapturingLogger().logger,
      timeoutMs: 5000,
      cleanup: () => database.$disconnect(),
    })("SIGTERM");

    const response = await inFlight;
    expect(response.status).toBe(200);
    await shutdown;
  });
});
