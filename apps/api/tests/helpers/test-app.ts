import { Writable } from "node:stream";

import { createApp } from "../../src/app.js";
import { loadConfig } from "../../src/config/env.js";
import { createDatabaseClient } from "../../src/infrastructure/database/database-client.js";
import { createLogger } from "../../src/infrastructure/logging/logger.js";

/** A port nothing listens on: connection attempts fail immediately with ECONNREFUSED. */
export const UNREACHABLE_DATABASE_URL =
  "postgresql://originverse:not-a-real-password@127.0.0.1:1/originverse_unreachable";

export function createTestConfig(overrides: Record<string, string> = {}) {
  return loadConfig({
    NODE_ENV: "test",
    DATABASE_URL: UNREACHABLE_DATABASE_URL,
    CORS_ALLOWED_ORIGINS: "http://localhost:3000",
    READINESS_TIMEOUT_MS: "1500",
    DATABASE_CONNECTION_TIMEOUT_MS: "1000",
    ...overrides,
  });
}

/** Logger that captures JSON lines in memory so tests can assert on log output. */
export function createCapturingLogger(level: "debug" | "info" | "warn" = "debug") {
  const lines: string[] = [];
  const destination = new Writable({
    write(chunk: Buffer, _encoding, callback) {
      lines.push(...chunk.toString("utf8").split("\n").filter(Boolean));
      callback();
    },
  });
  // pino writes synchronously to a plain Writable, so `lines` is populated immediately.
  const logger = createLogger({ level, destination });
  return { logger, lines, output: () => lines.join("\n") };
}

export function createTestApp(overrides: Record<string, string> = {}) {
  const config = createTestConfig(overrides);
  const { logger, output } = createCapturingLogger();
  const database = createDatabaseClient(config.database, logger);
  const app = createApp({ config, logger, database });
  return { app, config, database, logs: output };
}
