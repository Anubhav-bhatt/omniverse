import type { HealthReport, ReadinessReport } from "@originverse/types";

import type { Logger } from "../../infrastructure/logging/logger.js";
import { withTimeout } from "../../shared/async/with-timeout.js";
import type { HealthRepository } from "./health.repository.js";

export interface HealthServiceDependencies {
  repository: HealthRepository;
  logger: Logger;
  readinessTimeoutMs: number;
  /** Injectable for tests. */
  now?: () => Date;
  uptimeSeconds?: () => number;
}

export interface HealthService {
  getHealth(): HealthReport;
  getReadiness(): Promise<ReadinessReport>;
}

/** Business logic for liveness and readiness. */
export function createHealthService({
  repository,
  logger,
  readinessTimeoutMs,
  now = () => new Date(),
  uptimeSeconds = () => Math.floor(process.uptime()),
}: HealthServiceDependencies): HealthService {
  return {
    getHealth() {
      return { status: "ok", uptimeSeconds: uptimeSeconds(), timestamp: now().toISOString() };
    },

    async getReadiness() {
      const startedAt = performance.now();
      let databaseUp = true;
      try {
        await withTimeout(repository.pingDatabase(), readinessTimeoutMs);
      } catch (error) {
        databaseUp = false;
        // Details stay in the server log; the response only states that the check failed.
        logger.warn({ err: error }, "Readiness check failed: database unavailable");
      }
      const latencyMs = Math.round(performance.now() - startedAt);

      return {
        status: databaseUp ? "ready" : "not_ready",
        timestamp: now().toISOString(),
        checks: { database: { status: databaseUp ? "up" : "down", latencyMs } },
      };
    },
  };
}
