import { OpenAPIRegistry, OpenApiGeneratorV31 } from "@asteasolutions/zod-to-openapi";

import { API_BASE_PATH } from "@originverse/types";

import { registerHealthOpenApi } from "../health/index.js";

/** Builds the OpenAPI 3.1 document from the same Zod schemas used for runtime validation. */
export function buildOpenApiDocument() {
  const registry = new OpenAPIRegistry();
  registerHealthOpenApi(registry);

  return new OpenApiGeneratorV31(registry.definitions).generateDocument({
    openapi: "3.1.0",
    info: {
      title: "Originverse API",
      version: "0.1.0",
      description:
        "Public REST API for Originverse. Every response uses the `{ data, meta }` or `{ error, meta }` envelope and carries an `X-Request-Id` header.",
    },
    servers: [{ url: API_BASE_PATH }],
  });
}
