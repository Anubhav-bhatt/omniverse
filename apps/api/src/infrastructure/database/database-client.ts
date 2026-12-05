import { PrismaPg } from "@prisma/adapter-pg";

import type { DatabaseConfig } from "../../config/env.js";
import { PrismaClient } from "../../generated/prisma/client.js";
import type { Logger } from "../logging/logger.js";

export type DatabaseClient = PrismaClient;

/**
 * Creates the single Prisma client (and its pg connection pool) for the process.
 * Connections are opened lazily on first query; the API therefore starts even when the database
 * is unavailable, and the readiness endpoint reports the outage.
 */
export function createDatabaseClient(config: DatabaseConfig, logger: Logger): DatabaseClient {
  const adapter = new PrismaPg(
    {
      connectionString: config.url,
      max: config.poolMax,
      connectionTimeoutMillis: config.connectionTimeoutMs,
      idleTimeoutMillis: config.idleTimeoutMs,
      application_name: "originverse-api",
    },
    {
      onPoolError: (error) => {
        logger.error({ err: error }, "Database pool error");
      },
    },
  );

  return new PrismaClient({ adapter });
}
