import type { RequestHandler } from "express";

import { sendData } from "../../shared/http/responses.js";
import type { HealthService } from "./health.service.js";

/** HTTP layer: translates service results into responses. No business logic here. */
export function createHealthController(service: HealthService) {
  const health: RequestHandler = (_req, res) => {
    sendData(res, 200, service.getHealth());
  };

  const readiness: RequestHandler = async (_req, res) => {
    const report = await service.getReadiness();
    sendData(res, report.status === "ready" ? 200 : 503, report);
  };

  return { health, readiness };
}
