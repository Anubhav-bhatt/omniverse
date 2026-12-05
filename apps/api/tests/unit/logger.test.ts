import { describe, expect, it } from "vitest";

import { createCapturingLogger } from "../helpers/test-app.js";

describe("logger redaction", () => {
  it("removes credentials and secrets from structured log fields", () => {
    const { logger, output } = createCapturingLogger("info");
    logger.info(
      {
        req: { headers: { authorization: "Bearer abc.def.ghi", cookie: "session=xyz" } },
        user: { password: "hunter2", token: "tok_live_123" },
        config: { databaseUrl: "postgresql://admin:pw@db/prod" },
      },
      "audit",
    );

    const log = output();
    expect(log).toContain("[REDACTED]");
    for (const secret of ["abc.def.ghi", "session=xyz", "hunter2", "tok_live_123", "admin:pw"]) {
      expect(log).not.toContain(secret);
    }
  });

  it("emits structured JSON with level label, timestamp and service name", () => {
    const { logger, output } = createCapturingLogger("info");
    logger.info("hello");
    const entry = JSON.parse(output()) as Record<string, unknown>;
    expect(entry).toMatchObject({ level: "info", service: "originverse-api", msg: "hello" });
    expect(typeof entry.time).toBe("string");
  });
});
