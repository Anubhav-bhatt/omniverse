/**
 * Safe development database reset: drops the local database, re-applies all migrations.
 * Refuses production, non-local hosts and suspicious database names; requires --yes.
 *
 *   pnpm db:reset -- --yes
 */
import { spawnSync } from "node:child_process";

import { evaluateResetRequest } from "../src/infrastructure/database/reset-guard.js";

const verdict = evaluateResetRequest({
  databaseUrl: process.env.DATABASE_URL,
  nodeEnv: process.env.NODE_ENV,
  confirmed: process.argv.includes("--yes"),
});

if (!verdict.allowed) {
  process.stderr.write(`db:reset aborted. ${verdict.reason}\n`);
  process.exit(1);
}

process.stdout.write(`Resetting local database "${verdict.database}"...\n`);
const result = spawnSync("prisma", ["migrate", "reset", "--force"], {
  stdio: "inherit",
  shell: process.platform === "win32",
});
process.exit(result.status ?? 1);
