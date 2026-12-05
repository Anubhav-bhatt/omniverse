import type { RequestHandler } from "express";

import { REQUEST_ID_HEADER } from "@originverse/types";

import { resolveRequestId, setRequestId } from "../shared/http/request-id.js";

/** Assigns a correlation id to every request and echoes it in the `X-Request-Id` header. */
export function requestId(): RequestHandler {
  return (req, res, next) => {
    const id = resolveRequestId(req.get(REQUEST_ID_HEADER));
    setRequestId(res, id);
    res.setHeader(REQUEST_ID_HEADER, id);
    next();
  };
}
