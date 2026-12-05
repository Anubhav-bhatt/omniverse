import { execFileSync } from "node:child_process";

/**
 * Applies all migrations to the dedicated test database before integration tests run.
 * This also verifies that the migration infrastructure works end to end.
 */
export default function setup(): void {
  const testDatabaseUrl = process.env.TEST_DATABASE_URL;
  if (!testDatabaseUrl) {
    throw new Error(
      "TEST_DATABASE_URL is not set. Start the database (pnpm infra:up) and copy apps/api/.env.example to apps/api/.env.",
    );
  }
  if (!new URL(testDatabaseUrl).pathname.endsWith("_test")) {
    throw new Error("TEST_DATABASE_URL must point to a database whose name ends with _test.");
  }

  execFileSync("pnpm", ["exec", "prisma", "migrate", "deploy"], {
    env: { ...process.env, DATABASE_URL: testDatabaseUrl },
    stdio: "pipe",
  });
}
