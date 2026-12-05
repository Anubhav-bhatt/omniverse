import { describe, expect, it } from "vitest";

import { evaluateResetRequest } from "../../src/infrastructure/database/reset-guard.js";

const local = "postgresql://originverse:pw@localhost:54329/originverse_dev";

describe("development database reset guard", () => {
  it("allows a confirmed reset of a local development database", () => {
    expect(
      evaluateResetRequest({ databaseUrl: local, nodeEnv: "development", confirmed: true }),
    ).toEqual({ allowed: true, database: "originverse_dev" });
  });

  it.each([
    ["production environment", { databaseUrl: local, nodeEnv: "production", confirmed: true }],
    ["missing URL", { databaseUrl: undefined, nodeEnv: "development", confirmed: true }],
    [
      "remote host",
      {
        databaseUrl: "postgresql://u:p@db.example.com/originverse",
        nodeEnv: undefined,
        confirmed: true,
      },
    ],
    [
      "production-like database name",
      {
        databaseUrl: "postgresql://u:p@localhost/originverse_prod",
        nodeEnv: "development",
        confirmed: true,
      },
    ],
    ["missing confirmation", { databaseUrl: local, nodeEnv: "development", confirmed: false }],
  ])("refuses: %s", (_label, input) => {
    expect(evaluateResetRequest(input).allowed).toBe(false);
  });
});
