import { existsSync } from "node:fs";

import { defineConfig } from "vitest/config";

// Local runs read TEST_DATABASE_URL from apps/api/.env; CI provides it as an environment variable.
if (existsSync(".env")) {
  process.loadEnvFile(".env");
}

export default defineConfig({
  test: {
    projects: [
      {
        test: {
          name: "unit",
          include: ["tests/unit/**/*.test.ts"],
          environment: "node",
        },
      },
      {
        test: {
          name: "integration",
          include: ["tests/integration/**/*.test.ts"],
          environment: "node",
          globalSetup: ["tests/integration/global-setup.ts"],
          env: { TEST_DATABASE_URL: process.env.TEST_DATABASE_URL ?? "" },
          fileParallelism: false,
          testTimeout: 20_000,
          hookTimeout: 60_000,
        },
      },
    ],
  },
});
