import { createApp } from "./app.js";
import { ConfigurationError, loadConfig } from "./config/env.js";
import { createDatabaseClient } from "./infrastructure/database/database-client.js";
import { createGracefulShutdown, startHttpServer } from "./infrastructure/http/http-server.js";
import { createLogger } from "./infrastructure/logging/logger.js";

/** Process entry point: configuration → infrastructure → app → listen → shutdown hooks. */
async function main(): Promise<void> {
  let config;
  try {
    config = loadConfig();
  } catch (error) {
    if (error instanceof ConfigurationError) {
      process.stderr.write(`${error.message}\n`);
      process.exit(1);
    }
    throw error;
  }

  const logger = createLogger({ level: config.logging.level });
  const database = createDatabaseClient(config.database, logger);
  const app = createApp({ config, logger, database });
  const server = await startHttpServer(app, config.server);

  logger.info(
    { host: config.server.host, port: config.server.port, environment: config.environment },
    "Originverse API listening",
  );

  const shutdown = createGracefulShutdown({
    server,
    logger,
    timeoutMs: config.server.shutdownTimeoutMs,
    cleanup: () => database.$disconnect(),
  });

  for (const signal of ["SIGTERM", "SIGINT"] as const) {
    process.once(signal, () => {
      void shutdown(signal).then(() => process.exit(0));
    });
  }

  const fail = (event: string) => (error: unknown) => {
    logger.fatal({ err: error }, `Fatal ${event}`);
    void shutdown(event).finally(() => process.exit(1));
  };
  process.once("uncaughtException", fail("uncaughtException"));
  process.once("unhandledRejection", fail("unhandledRejection"));
}

await main();
