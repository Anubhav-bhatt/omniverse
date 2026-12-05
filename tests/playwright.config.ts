import { defineConfig, devices } from "@playwright/test";

/**
 * End-to-end tests run against PRODUCTION builds of the web app and API (`pnpm build` first)
 * with a migrated database. Locally, already-running servers on the same ports are reused.
 */
const WEB_URL = process.env.E2E_WEB_URL ?? "http://localhost:3000";
const API_URL = process.env.E2E_API_URL ?? "http://127.0.0.1:4000";
const isCI = Boolean(process.env.CI);

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  forbidOnly: isCI,
  retries: isCI ? 1 : 0,
  reporter: isCI ? [["github"], ["html", { open: "never" }]] : [["list"]],
  use: {
    baseURL: WEB_URL,
    trace: "retain-on-failure",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: [
    {
      command: "pnpm --filter @originverse/api start",
      url: `${API_URL}/api/v1/health`,
      cwd: "..",
      reuseExistingServer: !isCI,
      timeout: 60_000,
    },
    {
      command: "pnpm --filter @originverse/web start",
      url: `${WEB_URL}/robots.txt`,
      cwd: "..",
      reuseExistingServer: !isCI,
      timeout: 120_000,
    },
  ],
});
