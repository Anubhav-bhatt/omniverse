/** Liveness report: the process is running and able to serve HTTP. */
export interface HealthReport {
  status: "ok";
  uptimeSeconds: number;
  timestamp: string;
}

export type DependencyStatus = "up" | "down";

export interface DependencyCheck {
  status: DependencyStatus;
  latencyMs: number;
}

export type ReadinessStatus = "ready" | "not_ready";

/** Readiness report: the service can fulfil requests that need its dependencies. */
export interface ReadinessReport {
  status: ReadinessStatus;
  timestamp: string;
  checks: {
    database: DependencyCheck;
  };
}
