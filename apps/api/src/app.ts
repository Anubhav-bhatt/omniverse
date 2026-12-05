import express, { Router } from "express";
import type { Express } from "express";

import { API_BASE_PATH } from "@originverse/types";

import type { AppConfig } from "./config/env.js";
import type { DatabaseClient } from "./infrastructure/database/database-client.js";
import type { Logger } from "./infrastructure/logging/logger.js";
import { errorHandler } from "./middleware/error-handler.js";
import { httpLogger } from "./middleware/http-logger.js";
import { notFound } from "./middleware/not-found.js";
import { apiRateLimit } from "./middleware/rate-limit.js";
import { requestId } from "./middleware/request-id.js";
import { corsPolicy, noStore, securityHeaders } from "./middleware/security.js";
import { createDocumentationModule } from "./modules/documentation/index.js";
import { createHealthModule } from "./modules/health/index.js";

export interface AppDependencies {
  config: AppConfig;
  logger: Logger;
  database: DatabaseClient;
}

/**
 * Application factory. Builds a fully wired Express app without binding a port, so tests and
 * the server entry point share exactly the same middleware pipeline.
 */
export function createApp({ config, logger, database }: AppDependencies): Express {
  const app = express();

  app.disable("x-powered-by");
  app.set("trust proxy", config.server.trustProxyHops);
  app.set("query parser", "simple");

  // Order matters: correlation id → logging → security → limits → parsing → routes → errors.
  app.use(requestId());
  app.use(httpLogger(logger));
  app.use(securityHeaders());
  app.use(corsPolicy(config.http.corsAllowedOrigins));
  app.use(noStore());
  app.use(apiRateLimit(config.http.rateLimit));
  app.use(express.json({ limit: config.http.bodyLimit, strict: true }));

  const v1 = Router();
  v1.use(
    createHealthModule({
      database,
      logger,
      readinessTimeoutMs: config.database.readinessTimeoutMs,
    }),
  );
  if (config.docs.enabled) {
    v1.use(createDocumentationModule());
  }
  app.use(API_BASE_PATH, v1);

  app.use(notFound());
  app.use(errorHandler(logger));

  return app;
}
