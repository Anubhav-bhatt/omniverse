import type { ErrorRequestHandler } from "express";

import type { Logger } from "../infrastructure/logging/logger.js";
import { normalizeError } from "../shared/errors/normalize-error.js";
import { getRequestId } from "../shared/http/request-id.js";
import { sendError } from "../shared/http/responses.js";

/**
 * Converts every error into the standard error envelope.
 * Server errors are logged with their stack; clients only ever see the safe message.
 */
export function errorHandler(logger: Logger): ErrorRequestHandler {
  return (error: unknown, _req, res, next) => {
    if (res.headersSent) {
      next(error);
      return;
    }

    const appError = normalizeError(error);
    const context = { requestId: getRequestId(res), code: appError.code };
    if (appError.statusCode >= 500) {
      logger.error({ ...context, err: error }, "Request failed");
    } else {
      logger.debug(context, "Request rejected");
    }

    sendError(res, appError);
  };
}
