import { Router } from "express";

import type { createHealthController } from "./health.controller.js";

export function createHealthRouter(controller: ReturnType<typeof createHealthController>): Router {
  return Router().get("/health", controller.health).get("/readiness", controller.readiness);
}
