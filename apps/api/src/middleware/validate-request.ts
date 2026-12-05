import type { RequestHandler, Response } from "express";
import type { z } from "zod";

import type { ApiIssue, ApiIssueLocation } from "@originverse/types";

import { AppError } from "../shared/errors/app-error.js";

export interface RequestSchemas {
  params?: z.ZodType;
  query?: z.ZodType;
  body?: z.ZodType;
}

export type ValidatedRequest<TSchemas extends RequestSchemas> = {
  [K in keyof TSchemas]: TSchemas[K] extends z.ZodType ? z.output<TSchemas[K]> : never;
};

const LOCATIONS = ["params", "query", "body"] as const satisfies readonly ApiIssueLocation[];

/**
 * Validates request params, query and body against Zod schemas.
 * On failure responds with VALIDATION_FAILED and a list of issues (paths and messages only —
 * the rejected input is never echoed). On success the parsed values are available through
 * `getValidated(res, schemas)` in the handler.
 */
export function validateRequest(schemas: RequestSchemas): RequestHandler {
  return (req, res, next) => {
    const issues: ApiIssue[] = [];
    const validated: Partial<Record<(typeof LOCATIONS)[number], unknown>> = {};

    for (const location of LOCATIONS) {
      const schema = schemas[location];
      if (!schema) continue;
      const result = schema.safeParse(req[location]);
      if (result.success) {
        validated[location] = result.data;
      } else {
        for (const issue of result.error.issues) {
          issues.push({
            location,
            path: issue.path.map(String).join("."),
            code: issue.code,
            message: issue.message,
          });
        }
      }
    }

    if (issues.length > 0) {
      next(AppError.validationFailed(issues));
      return;
    }
    res.locals.validated = validated;
    next();
  };
}

/** Typed access to the values produced by `validateRequest` with the same schemas. */
export function getValidated<TSchemas extends RequestSchemas>(
  res: Response,
  _schemas: TSchemas,
): ValidatedRequest<TSchemas> {
  return res.locals.validated as ValidatedRequest<TSchemas>;
}
