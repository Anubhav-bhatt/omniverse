import { pino } from "pino";
import type { DestinationStream, Logger } from "pino";

import type { LogLevel } from "../../config/env.js";

/**
 * Paths removed from every log line. Request/response serializers already drop headers and
 * bodies; redaction is defence in depth for anything logged explicitly.
 */
export const REDACTED_LOG_PATHS = [
  "req.headers.authorization",
  "req.headers.cookie",
  'req.headers["x-api-key"]',
  'res.headers["set-cookie"]',
  "*.password",
  "*.passwordHash",
  "*.token",
  "*.accessToken",
  "*.refreshToken",
  "*.secret",
  "*.apiKey",
  "*.connectionString",
  "*.databaseUrl",
  "*.DATABASE_URL",
];

export interface LoggerOptions {
  level: LogLevel;
  /** Defaults to stdout. Tests inject an in-memory stream. */
  destination?: DestinationStream;
}

export function createLogger({ level, destination }: LoggerOptions): Logger {
  return pino(
    {
      level,
      base: { service: "originverse-api" },
      timestamp: pino.stdTimeFunctions.isoTime,
      formatters: { level: (label) => ({ level: label }) },
      redact: { paths: REDACTED_LOG_PATHS, censor: "[REDACTED]" },
    },
    destination,
  );
}

export type { Logger };
