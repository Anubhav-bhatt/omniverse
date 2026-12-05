import type { Response } from "express";

import type { ApiErrorResponse, ApiSuccessResponse } from "@originverse/types";

import type { AppError } from "../errors/app-error.js";
import { getRequestId } from "./request-id.js";

/** Sends the standard success envelope: `{ data, meta: { requestId } }`. */
export function sendData(res: Response, statusCode: number, data: unknown): void {
  const body: ApiSuccessResponse<unknown> = { data, meta: { requestId: getRequestId(res) } };
  res.status(statusCode).json(body);
}

/** Sends the standard error envelope: `{ error: { code, message, issues? }, meta }`. */
export function sendError(res: Response, error: AppError): void {
  const body: ApiErrorResponse = {
    error: {
      code: error.code,
      message: error.message,
      ...(error.issues ? { issues: error.issues } : {}),
    },
    meta: { requestId: getRequestId(res) },
  };
  res.status(error.statusCode).json(body);
}
