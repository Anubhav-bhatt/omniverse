import type { OpenAPIRegistry } from "@asteasolutions/zod-to-openapi";

import { healthResponseSchema, readinessResponseSchema } from "@originverse/validation";

import { standardErrorResponses } from "../documentation/openapi.shared.js";

const HealthResponse = healthResponseSchema.meta({ id: "HealthResponse" });
const ReadinessResponse = readinessResponseSchema.meta({ id: "ReadinessResponse" });

export function registerHealthOpenApi(registry: OpenAPIRegistry): void {
  registry.registerPath({
    method: "get",
    path: "/health",
    tags: ["System"],
    summary: "Liveness",
    description: "Reports that the API process is running. Does not check dependencies.",
    responses: {
      200: {
        description: "The API is available.",
        content: { "application/json": { schema: HealthResponse } },
      },
      ...standardErrorResponses,
    },
  });

  registry.registerPath({
    method: "get",
    path: "/readiness",
    tags: ["System"],
    summary: "Readiness",
    description:
      "Reports whether the API can serve requests that need the database. Infrastructure details are never included.",
    responses: {
      200: {
        description: "All dependencies are reachable.",
        content: { "application/json": { schema: ReadinessResponse } },
      },
      503: {
        description: "At least one dependency is unavailable.",
        content: { "application/json": { schema: ReadinessResponse } },
      },
      ...standardErrorResponses,
    },
  });
}
