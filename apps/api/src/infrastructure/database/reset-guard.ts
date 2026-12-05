/**
 * Safety checks for destructive development database operations (`pnpm db:reset`).
 * A reset is only allowed for a local database, outside production, with an explicit flag.
 */

const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "::1", "[::1]", "postgres"]);

export interface ResetGuardInput {
  databaseUrl: string | undefined;
  nodeEnv: string | undefined;
  confirmed: boolean;
}

export type ResetGuardResult =
  { allowed: true; database: string } | { allowed: false; reason: string };

export function evaluateResetRequest({
  databaseUrl,
  nodeEnv,
  confirmed,
}: ResetGuardInput): ResetGuardResult {
  if (nodeEnv === "production") {
    return { allowed: false, reason: "Refusing to reset a database when NODE_ENV=production." };
  }
  if (!databaseUrl) {
    return { allowed: false, reason: "DATABASE_URL is not set." };
  }

  let url: URL;
  try {
    url = new URL(databaseUrl);
  } catch {
    return { allowed: false, reason: "DATABASE_URL is not a valid URL." };
  }

  if (!LOCAL_HOSTS.has(url.hostname)) {
    return {
      allowed: false,
      reason: `Refusing to reset non-local database host "${url.hostname}".`,
    };
  }

  const database = decodeURIComponent(url.pathname.replace(/^\//, ""));
  if (!database || /prod/i.test(database)) {
    return { allowed: false, reason: `Refusing to reset database "${database || "(none)"}".` };
  }

  if (!confirmed) {
    return {
      allowed: false,
      reason: `This permanently deletes all data in "${database}". Re-run with --yes to confirm.`,
    };
  }

  return { allowed: true, database };
}
