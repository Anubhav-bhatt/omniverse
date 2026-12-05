import { randomUUID } from "node:crypto";

import type { Response } from "express";

import { requestIdSchema } from "@originverse/validation";

/** Reuses a well-formed incoming correlation id, otherwise generates a fresh UUID. */
export function resolveRequestId(incoming: string | undefined): string {
  return incoming !== undefined && requestIdSchema.safeParse(incoming).success
    ? incoming
    : randomUUID();
}

export function setRequestId(res: Response, requestId: string): void {
  res.locals.requestId = requestId;
}

export function getRequestId(res: Response): string {
  const value: unknown = res.locals.requestId;
  return typeof value === "string" ? value : "unknown";
}
