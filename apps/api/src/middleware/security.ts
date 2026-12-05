import cors from "cors";
import type { RequestHandler } from "express";
import helmet from "helmet";

import { REQUEST_ID_HEADER } from "@originverse/types";

/**
 * Security headers for a JSON-only API: nothing may be framed, scripted or embedded.
 * HSTS is sent by default (browsers ignore it over plain HTTP in local development).
 */
export function securityHeaders(): RequestHandler {
  return helmet({
    contentSecurityPolicy: {
      useDefaults: false,
      directives: {
        defaultSrc: ["'none'"],
        frameAncestors: ["'none'"],
        baseUri: ["'none'"],
        formAction: ["'none'"],
      },
    },
    crossOriginResourcePolicy: { policy: "same-site" },
    referrerPolicy: { policy: "no-referrer" },
  });
}

/**
 * Environment-specific CORS. Only exact, configured origins receive CORS headers; requests
 * without an Origin header (server-to-server, curl) are unaffected because CORS is a browser
 * control. Credentials are disabled until authentication is designed (Phase 02+).
 */
export function corsPolicy(allowedOrigins: readonly string[]): RequestHandler {
  const allowAll = allowedOrigins.includes("*");
  const allowed = new Set(allowedOrigins);

  return cors({
    origin: (origin, callback) => {
      callback(null, origin !== undefined && (allowAll || allowed.has(origin)));
    },
    methods: ["GET", "HEAD"],
    allowedHeaders: ["Content-Type", REQUEST_ID_HEADER],
    exposedHeaders: [REQUEST_ID_HEADER, "RateLimit", "RateLimit-Policy", "Retry-After"],
    credentials: false,
    maxAge: 600,
  });
}

/** API responses are dynamic and may become user-specific: never store them in shared caches. */
export function noStore(): RequestHandler {
  return (_req, res, next) => {
    res.setHeader("Cache-Control", "no-store");
    next();
  };
}
