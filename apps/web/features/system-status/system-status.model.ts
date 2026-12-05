import { healthResponseSchema, readinessResponseSchema } from "@originverse/validation";

import type { ApiClient } from "@/lib/api/client";

export type ApiState = "operational" | "unavailable";
export type DatabaseState = "ready" | "not_ready" | "unknown";

export interface SystemStatusSnapshot {
  api: ApiState;
  database: DatabaseState;
  checkedAt: string;
}

/**
 * Queries the API's health and readiness endpoints through the given client.
 * Never throws: every failure is represented in the snapshot.
 */
export async function checkSystemStatus(
  client: ApiClient,
  now: () => Date = () => new Date(),
): Promise<SystemStatusSnapshot> {
  const [health, readiness] = await Promise.allSettled([
    client.get("/health", { schema: healthResponseSchema }),
    client.get("/readiness", { schema: readinessResponseSchema, acceptStatuses: [200, 503] }),
  ]);

  return {
    api: health.status === "fulfilled" ? "operational" : "unavailable",
    database:
      readiness.status === "fulfilled"
        ? readiness.value.body.data.status === "ready"
          ? "ready"
          : "not_ready"
        : "unknown",
    checkedAt: now().toISOString(),
  };
}
