import type { Response } from "express";
import { pinoHttp } from "pino-http";

import type { Logger } from "../infrastructure/logging/logger.js";
import { getRequestId } from "../shared/http/request-id.js";

/**
 * Structured access log. Serializers keep only method, path (no query string) and status:
 * headers, bodies and query parameters are never logged.
 */
export function httpLogger(logger: Logger) {
  return pinoHttp({
    logger,
    genReqId: (_req, res) => getRequestId(res as Response),
    customLogLevel: (_req, res, error) => {
      if (error || res.statusCode >= 500) return "error";
      if (res.statusCode >= 400) return "warn";
      return "info";
    },
    serializers: {
      req: (req: { id: unknown; method: string; url: string }) => ({
        id: req.id,
        method: req.method,
        path: req.url.split("?")[0],
      }),
      res: (res: { statusCode: number }) => ({ statusCode: res.statusCode }),
    },
  });
}
