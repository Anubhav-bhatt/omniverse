import type { Server } from "node:http";

import type { Express } from "express";

import type { Logger } from "../logging/logger.js";

export interface ListenOptions {
  host: string;
  port: number;
}

/** Starts listening and resolves once the socket is bound (port 0 picks a free port). */
export function startHttpServer(app: Express, { host, port }: ListenOptions): Promise<Server> {
  return new Promise((resolve, reject) => {
    const server = app.listen(port, host);
    server.once("listening", () => {
      server.off("error", reject);
      resolve(server);
    });
    server.once("error", reject);
  });
}

export interface GracefulShutdownOptions {
  server: Server;
  logger: Logger;
  timeoutMs: number;
  /** Releases resources (database pool, ...) after HTTP traffic has drained. */
  cleanup: () => Promise<void>;
}

/**
 * Returns an idempotent shutdown routine:
 * stop accepting connections → let in-flight requests finish → force-close after the timeout →
 * release resources.
 */
export function createGracefulShutdown({
  server,
  logger,
  timeoutMs,
  cleanup,
}: GracefulShutdownOptions): (reason: string) => Promise<void> {
  let shutdown: Promise<void> | undefined;

  return (reason) => {
    shutdown ??= (async () => {
      logger.info({ reason }, "Shutting down");

      const forceClose = setTimeout(() => {
        logger.warn({ timeoutMs }, "Shutdown timeout reached; closing remaining connections");
        server.closeAllConnections();
      }, timeoutMs);
      forceClose.unref();

      await new Promise<void>((resolve) => {
        server.close(() => {
          resolve();
        });
        server.closeIdleConnections();
      });
      clearTimeout(forceClose);

      try {
        await cleanup();
      } catch (error) {
        logger.error({ err: error }, "Error while releasing resources during shutdown");
      }
      logger.info("Shutdown complete");
    })();
    return shutdown;
  };
}
