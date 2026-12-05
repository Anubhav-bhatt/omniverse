import type { Router } from "express";

import type { DatabaseClient } from "../../infrastructure/database/database-client.js";
import type { Logger } from "../../infrastructure/logging/logger.js";
import { createHealthController } from "./health.controller.js";
import { createHealthRepository } from "./health.repository.js";
import { createHealthRouter } from "./health.routes.js";
import { createHealthService } from "./health.service.js";

export { registerHealthOpenApi } from "./health.openapi.js";

export interface HealthModuleDependencies {
  database: DatabaseClient;
  logger: Logger;
  readinessTimeoutMs: number;
}

/** Composes repository → service → controller → router for the health module. */
export function createHealthModule({
  database,
  logger,
  readinessTimeoutMs,
}: HealthModuleDependencies): Router {
  const repository = createHealthRepository(database);
  const service = createHealthService({ repository, logger, readinessTimeoutMs });
  return createHealthRouter(createHealthController(service));
}
