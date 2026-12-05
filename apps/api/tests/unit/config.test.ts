import { describe, expect, it } from "vitest";

import { ConfigurationError, loadConfig } from "../../src/config/env.js";

const DATABASE_URL = "postgresql://user:s3cret-value@localhost:5432/originverse";

function captureError(fn: () => unknown): ConfigurationError {
  try {
    fn();
  } catch (error) {
    if (error instanceof ConfigurationError) return error;
    throw error;
  }
  throw new Error("Expected a ConfigurationError");
}

describe("loadConfig", () => {
  it("applies safe development defaults", () => {
    const config = loadConfig({ DATABASE_URL });
    expect(config.environment).toBe("development");
    expect(config.server).toMatchObject({ host: "127.0.0.1", port: 4000, trustProxyHops: 0 });
    expect(config.http.corsAllowedOrigins).toEqual(["http://localhost:3000"]);
    expect(config.http.bodyLimit).toBe("100kb");
    expect(config.logging.level).toBe("debug");
    expect(config.docs.enabled).toBe(true);
  });

  it("coerces numeric values and parses origin lists", () => {
    const config = loadConfig({
      DATABASE_URL,
      API_PORT: "8080",
      DATABASE_POOL_MAX: "4",
      CORS_ALLOWED_ORIGINS: "https://originverse.org, http://localhost:3000",
    });
    expect(config.server.port).toBe(8080);
    expect(config.database.poolMax).toBe(4);
    expect(config.http.corsAllowedOrigins).toEqual([
      "https://originverse.org",
      "http://localhost:3000",
    ]);
  });

  it("treats empty strings as unset", () => {
    expect(loadConfig({ DATABASE_URL, API_PORT: "" }).server.port).toBe(4000);
  });

  it("requires DATABASE_URL", () => {
    const error = captureError(() => loadConfig({}));
    expect(error.problems).toEqual([expect.stringContaining("DATABASE_URL")]);
  });

  it.each([
    ["DATABASE_URL", "mysql://localhost/db"],
    ["API_PORT", "70000"],
    ["API_PORT", "not-a-number"],
    ["NODE_ENV", "staging"],
    ["REQUEST_BODY_LIMIT", "lots"],
    ["CORS_ALLOWED_ORIGINS", "https://originverse.org/path"],
    ["API_DOCS_ENABLED", "yes"],
  ])("rejects invalid %s=%s", (key, value) => {
    const error = captureError(() => loadConfig({ DATABASE_URL, [key]: value }));
    expect(error.problems.some((problem) => problem.startsWith(key))).toBe(true);
  });

  it("never includes variable values in error messages", () => {
    const error = captureError(() =>
      loadConfig({ DATABASE_URL: "mysql://admin:hunter2-secret@db/prod" }),
    );
    expect(error.message).toContain("DATABASE_URL");
    expect(error.message).not.toContain("hunter2-secret");
  });

  describe("production", () => {
    it("requires explicit CORS origins", () => {
      const error = captureError(() => loadConfig({ NODE_ENV: "production", DATABASE_URL }));
      expect(error.problems).toEqual(["CORS_ALLOWED_ORIGINS: Required in production"]);
    });

    it("rejects wildcard CORS origins", () => {
      const error = captureError(() =>
        loadConfig({ NODE_ENV: "production", DATABASE_URL, CORS_ALLOWED_ORIGINS: "*" }),
      );
      expect(error.problems[0]).toContain("Wildcard");
    });

    it("uses production-safe defaults", () => {
      const config = loadConfig({
        NODE_ENV: "production",
        DATABASE_URL,
        CORS_ALLOWED_ORIGINS: "https://originverse.org",
      });
      expect(config.isProduction).toBe(true);
      expect(config.logging.level).toBe("info");
      expect(config.docs.enabled).toBe(false);
    });
  });
});
