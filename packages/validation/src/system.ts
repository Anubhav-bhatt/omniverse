import { z } from "zod";

import type { HealthReport, ReadinessReport } from "@originverse/types";

import { apiSuccessResponseSchema } from "./api.js";

export const healthReportSchema = z.object({
  status: z.literal("ok"),
  uptimeSeconds: z.number().int().nonnegative(),
  timestamp: z.iso.datetime(),
}) satisfies z.ZodType<HealthReport>;

export const dependencyCheckSchema = z.object({
  status: z.enum(["up", "down"]),
  latencyMs: z.number().int().nonnegative(),
});

export const readinessReportSchema = z.object({
  status: z.enum(["ready", "not_ready"]),
  timestamp: z.iso.datetime(),
  checks: z.object({
    database: dependencyCheckSchema,
  }),
}) satisfies z.ZodType<ReadinessReport>;

export const healthResponseSchema = apiSuccessResponseSchema(healthReportSchema);
export const readinessResponseSchema = apiSuccessResponseSchema(readinessReportSchema);
