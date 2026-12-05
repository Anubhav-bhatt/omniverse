import type { RequestHandler } from "express";

import { AppError } from "../shared/errors/app-error.js";

/** Terminal handler for unmatched routes; the path is deliberately not echoed back. */
export function notFound(): RequestHandler {
  return (_req, _res, next) => {
    next(AppError.notFound());
  };
}
