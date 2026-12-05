import { z } from "zod";

import { API_ERROR_CODES } from "@originverse/types";
import type { ApiErrorResponse, ApiIssue, ApiResponseMeta } from "@originverse/types";

/**
 * Accepted correlation identifiers: 1–128 URL-safe characters starting with an alphanumeric.
 * Anything else (control characters, whitespace, oversized values) is rejected and replaced.
 */
export const requestIdSchema = z
  .string()
  .regex(/^[A-Za-z0-9][A-Za-z0-9._:-]{0,127}$/, "Invalid request identifier");

export const apiErrorCodeSchema = z.enum(API_ERROR_CODES);

export const apiResponseMetaSchema = z.object({
  requestId: z.string().min(1),
}) satisfies z.ZodType<ApiResponseMeta>;

export const apiIssueSchema = z.object({
  location: z.enum(["params", "query", "body", "headers"]),
  path: z.string(),
  code: z.string(),
  message: z.string(),
}) satisfies z.ZodType<ApiIssue>;

export const apiErrorResponseSchema = z.object({
  error: z.object({
    code: apiErrorCodeSchema,
    message: z.string().min(1),
    issues: z.array(apiIssueSchema).optional(),
  }),
  meta: apiResponseMetaSchema,
}) satisfies z.ZodType<ApiErrorResponse>;

/** Builds the success envelope schema `{ data, meta }` for a given payload schema. */
export function apiSuccessResponseSchema<TData extends z.ZodType>(data: TData) {
  return z.object({
    data,
    meta: apiResponseMetaSchema,
  });
}
