import { z } from "zod";

/**
 * Web environment schema. Kept free of Next.js and `server-only` imports so it can validate
 * the environment from next.config.ts at build time as well as at runtime.
 */

const httpUrl = z
  .url({ protocol: /^https?$/, error: "Must be an absolute http(s) URL" })
  .transform((value) => value.replace(/\/+$/, ""));

const publicEnvSchema = z.object({
  NEXT_PUBLIC_SITE_URL: httpUrl,
  NEXT_PUBLIC_API_URL: httpUrl,
});

const serverEnvSchema = z.object({
  API_INTERNAL_URL: httpUrl.optional(),
  SITE_INDEXING_ENABLED: z
    .enum(["true", "false"], { error: 'Expected "true" or "false"' })
    .default("false")
    .transform((value) => value === "true"),
});

export type PublicEnv = z.output<typeof publicEnvSchema>;

export interface ServerEnv {
  /** Base URL for server-side calls to the API (internal network address when available). */
  apiInternalUrl: string;
  siteIndexingEnabled: boolean;
}

type EnvSource = Readonly<Record<string, string | undefined>>;

export class EnvValidationError extends Error {
  constructor(scope: string, issues: readonly z.core.$ZodIssue[]) {
    super(
      `Invalid ${scope} environment configuration:\n${issues
        .map((issue) => `  - ${issue.path.join(".")}: ${issue.message}`)
        .join("\n")}`,
    );
    this.name = "EnvValidationError";
  }
}

/** Empty strings count as "unset", so `KEY=` falls back to defaults or fails as missing. */
function withoutEmptyValues(source: EnvSource): Record<string, string> {
  return Object.fromEntries(
    Object.entries(source).filter((entry): entry is [string, string] => Boolean(entry[1])),
  );
}

export function parsePublicEnv(source: EnvSource): PublicEnv {
  const result = publicEnvSchema.safeParse(withoutEmptyValues(source));
  if (!result.success) throw new EnvValidationError("public", result.error.issues);
  return result.data;
}

export function parseServerEnv(source: EnvSource, publicEnv: PublicEnv): ServerEnv {
  const result = serverEnvSchema.safeParse(withoutEmptyValues(source));
  if (!result.success) throw new EnvValidationError("server", result.error.issues);
  return {
    apiInternalUrl: result.data.API_INTERNAL_URL ?? publicEnv.NEXT_PUBLIC_API_URL,
    siteIndexingEnabled: result.data.SITE_INDEXING_ENABLED,
  };
}
