import { z } from "zod";

/**
 * Environment configuration.
 *
 * Every variable the API reads is declared and validated here, once, at startup. Invalid
 * configuration aborts the process with a message that names the offending variables but never
 * echoes their values (which may be secrets).
 */

const NODE_ENVS = ["development", "test", "production"] as const;
const LOG_LEVELS = ["fatal", "error", "warn", "info", "debug", "trace", "silent"] as const;

export type NodeEnvironment = (typeof NODE_ENVS)[number];
export type LogLevel = (typeof LOG_LEVELS)[number];

const booleanString = z
  .enum(["true", "false"], { error: 'Expected "true" or "false"' })
  .transform((value) => value === "true");

const integer = (min: number, max: number) => z.coerce.number().int().min(min).max(max);

const postgresUrl = z
  .string()
  .min(1, "Required")
  .refine((value) => {
    try {
      const { protocol } = new URL(value);
      return protocol === "postgresql:" || protocol === "postgres:";
    } catch {
      return false;
    }
  }, "Must be a postgresql:// connection URL");

/** Comma-separated list of exact origins such as `https://originverse.org,http://localhost:3000`. */
const originList = z
  .string()
  .transform((value) =>
    value
      .split(",")
      .map((origin) => origin.trim())
      .filter(Boolean),
  )
  .pipe(
    z.array(
      z.string().refine((origin) => {
        if (origin === "*") return true; // rejected for production in superRefine
        try {
          const url = new URL(origin);
          return (url.protocol === "https:" || url.protocol === "http:") && url.origin === origin;
        } catch {
          return false;
        }
      }, "Each entry must be an exact origin like https://example.org (no path or trailing slash)"),
    ),
  );

const environmentSchema = z
  .object({
    NODE_ENV: z.enum(NODE_ENVS).default("development"),
    API_HOST: z.string().min(1).default("127.0.0.1"),
    API_PORT: integer(1, 65_535).default(4000),
    DATABASE_URL: postgresUrl,
    DATABASE_POOL_MAX: integer(1, 100).default(10),
    DATABASE_CONNECTION_TIMEOUT_MS: integer(100, 60_000).default(5000),
    DATABASE_IDLE_TIMEOUT_MS: integer(1000, 600_000).default(10_000),
    READINESS_TIMEOUT_MS: integer(100, 30_000).default(2000),
    CORS_ALLOWED_ORIGINS: originList.optional(),
    RATE_LIMIT_WINDOW_MS: integer(1000, 3_600_000).default(60_000),
    RATE_LIMIT_MAX_REQUESTS: integer(1, 100_000).default(300),
    REQUEST_BODY_LIMIT: z
      .string()
      .regex(/^\d+(b|kb|mb)$/, "Use a size such as 100kb or 1mb")
      .default("100kb"),
    TRUST_PROXY_HOPS: integer(0, 10).default(0),
    SHUTDOWN_TIMEOUT_MS: integer(1000, 120_000).default(10_000),
    LOG_LEVEL: z.enum(LOG_LEVELS).optional(),
    API_DOCS_ENABLED: booleanString.optional(),
  })
  .superRefine((env, context) => {
    if (env.NODE_ENV !== "production") return;
    if (!env.CORS_ALLOWED_ORIGINS || env.CORS_ALLOWED_ORIGINS.length === 0) {
      context.addIssue({
        code: "custom",
        path: ["CORS_ALLOWED_ORIGINS"],
        message: "Required in production",
      });
    } else if (env.CORS_ALLOWED_ORIGINS.includes("*")) {
      context.addIssue({
        code: "custom",
        path: ["CORS_ALLOWED_ORIGINS"],
        message: "Wildcard origins are not allowed in production",
      });
    }
  });

const DEFAULT_DEVELOPMENT_ORIGINS = ["http://localhost:3000"];
const DEFAULT_LOG_LEVEL: Record<NodeEnvironment, LogLevel> = {
  development: "debug",
  test: "silent",
  production: "info",
};

export interface AppConfig {
  environment: NodeEnvironment;
  isProduction: boolean;
  server: {
    host: string;
    port: number;
    shutdownTimeoutMs: number;
    trustProxyHops: number;
  };
  database: DatabaseConfig;
  http: {
    corsAllowedOrigins: readonly string[];
    bodyLimit: string;
    rateLimit: { windowMs: number; maxRequests: number };
  };
  logging: { level: LogLevel };
  docs: { enabled: boolean };
}

export interface DatabaseConfig {
  url: string;
  poolMax: number;
  connectionTimeoutMs: number;
  idleTimeoutMs: number;
  readinessTimeoutMs: number;
}

/** Thrown when the environment is invalid. The message lists variable names only, never values. */
export class ConfigurationError extends Error {
  readonly problems: readonly string[];

  constructor(problems: readonly string[]) {
    super(`Invalid environment configuration:\n${problems.map((p) => `  - ${p}`).join("\n")}`);
    this.name = "ConfigurationError";
    this.problems = problems;
  }
}

export function loadConfig(source: Readonly<Record<string, string | undefined>> = process.env) {
  // Treat empty strings as "unset" so that `FOO=` in an env file falls back to the default.
  const input = Object.fromEntries(
    Object.entries(source).filter(([, value]) => value !== undefined && value !== ""),
  );

  const result = environmentSchema.safeParse(input);
  if (!result.success) {
    throw new ConfigurationError(
      result.error.issues.map((issue) => `${issue.path.join(".") || "(root)"}: ${issue.message}`),
    );
  }

  const env = result.data;
  const isProduction = env.NODE_ENV === "production";

  return {
    environment: env.NODE_ENV,
    isProduction,
    server: {
      host: env.API_HOST,
      port: env.API_PORT,
      shutdownTimeoutMs: env.SHUTDOWN_TIMEOUT_MS,
      trustProxyHops: env.TRUST_PROXY_HOPS,
    },
    database: {
      url: env.DATABASE_URL,
      poolMax: env.DATABASE_POOL_MAX,
      connectionTimeoutMs: env.DATABASE_CONNECTION_TIMEOUT_MS,
      idleTimeoutMs: env.DATABASE_IDLE_TIMEOUT_MS,
      readinessTimeoutMs: env.READINESS_TIMEOUT_MS,
    },
    http: {
      corsAllowedOrigins:
        env.CORS_ALLOWED_ORIGINS ?? (isProduction ? [] : DEFAULT_DEVELOPMENT_ORIGINS),
      bodyLimit: env.REQUEST_BODY_LIMIT,
      rateLimit: { windowMs: env.RATE_LIMIT_WINDOW_MS, maxRequests: env.RATE_LIMIT_MAX_REQUESTS },
    },
    logging: { level: env.LOG_LEVEL ?? DEFAULT_LOG_LEVEL[env.NODE_ENV] },
    docs: { enabled: env.API_DOCS_ENABLED ?? !isProduction },
  } satisfies AppConfig;
}
