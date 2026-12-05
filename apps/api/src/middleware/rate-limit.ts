import type { RequestHandler } from "express";
import { rateLimit } from "express-rate-limit";

import { AppError } from "../shared/errors/app-error.js";

export interface RateLimitOptions {
  windowMs: number;
  maxRequests: number;
}

/**
 * Basic per-client rate limiting (IETF draft-8 `RateLimit` headers).
 * Uses the in-process memory store: limits are per API instance. A shared store is required
 * before running multiple instances (see documentation/security.md).
 */
export function apiRateLimit({ windowMs, maxRequests }: RateLimitOptions): RequestHandler {
  return rateLimit({
    windowMs,
    limit: maxRequests,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    handler: (_req, _res, next) => {
      next(AppError.rateLimited());
    },
  });
}
