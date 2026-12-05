import { Router } from "express";

import { buildOpenApiDocument } from "./openapi.document.js";

export { buildOpenApiDocument } from "./openapi.document.js";

/** Serves the machine-readable OpenAPI document at `/openapi.json`. */
export function createDocumentationModule(): Router {
  const document = buildOpenApiDocument();
  return Router().get("/openapi.json", (_req, res) => {
    res.json(document);
  });
}
