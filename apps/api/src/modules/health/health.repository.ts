import type { DatabaseClient } from "../../infrastructure/database/database-client.js";

/** Data-access layer for the health module. */
export interface HealthRepository {
  /** Resolves when the database accepts and answers a trivial query. */
  pingDatabase(): Promise<void>;
}

export function createHealthRepository(database: DatabaseClient): HealthRepository {
  return {
    async pingDatabase() {
      await database.$queryRaw`SELECT 1`;
    },
  };
}
