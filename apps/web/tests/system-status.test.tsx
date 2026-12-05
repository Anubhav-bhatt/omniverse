import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { I18nProvider } from "@/components/i18n/i18n-provider";
import { SystemStatusPanel } from "@/features/system-status/system-status-panel";
import { checkSystemStatus } from "@/features/system-status/system-status.model";
import type { SystemStatusSnapshot } from "@/features/system-status/system-status.model";
import { ApiClientError } from "@/lib/api/client";
import type { ApiClient } from "@/lib/api/client";
import en from "@/lib/i18n/dictionaries/en.json";

const browserGet = vi.hoisted(() => vi.fn());
vi.mock("@/lib/api/browser-client", () => ({ browserApiClient: { get: browserGet } }));

const timestamp = "2026-12-06T10:00:00.000Z";
const healthBody = {
  data: { status: "ok", uptimeSeconds: 1, timestamp },
  meta: { requestId: "a" },
};
const readinessBody = (status: "ready" | "not_ready") => ({
  data: {
    status,
    timestamp,
    checks: { database: { status: status === "ready" ? "up" : "down", latencyMs: 2 } },
  },
  meta: { requestId: "b" },
});

function clientReturning(health: unknown, readiness: unknown): ApiClient {
  return {
    get: vi.fn((path: string) => {
      const outcome = path === "/health" ? health : readiness;
      return outcome instanceof Error
        ? Promise.reject(outcome)
        : Promise.resolve({ status: 200, body: outcome, requestId: undefined });
    }),
  } as unknown as ApiClient;
}

describe("checkSystemStatus", () => {
  const now = () => new Date(timestamp);

  it("reports a healthy system", async () => {
    const status = await checkSystemStatus(
      clientReturning(healthBody, readinessBody("ready")),
      now,
    );
    expect(status).toEqual({ api: "operational", database: "ready", checkedAt: timestamp });
  });

  it("reports a database outage while the API is up", async () => {
    const status = await checkSystemStatus(
      clientReturning(healthBody, readinessBody("not_ready")),
      now,
    );
    expect(status).toMatchObject({ api: "operational", database: "not_ready" });
  });

  it("reports an unreachable API without throwing", async () => {
    const down = new ApiClientError("network", "unreachable");
    const status = await checkSystemStatus(clientReturning(down, down), now);
    expect(status).toMatchObject({ api: "unavailable", database: "unknown" });
  });
});

describe("<SystemStatusPanel>", () => {
  const initialStatus: SystemStatusSnapshot = {
    api: "operational",
    database: "ready",
    checkedAt: timestamp,
  };

  beforeEach(() => {
    browserGet.mockReset();
  });
  afterEach(cleanup);

  function renderPanel(status = initialStatus) {
    return render(
      <I18nProvider locale="en" dictionary={en}>
        <SystemStatusPanel initialStatus={status} />
      </I18nProvider>,
    );
  }

  it("renders the server snapshot with localized labels", () => {
    renderPanel();
    expect(screen.getByRole("heading", { level: 2, name: "System status" })).toBeTruthy();
    expect(screen.getByText("Operational")).toBeTruthy();
    expect(screen.getByText("Ready")).toBeTruthy();
    expect(screen.getByText("Dec 6, 2026, 10:00:00 AM UTC")).toBeTruthy();
  });

  it("renders failure states", () => {
    renderPanel({ api: "unavailable", database: "unknown", checkedAt: timestamp });
    expect(screen.getByText("Unavailable")).toBeTruthy();
    expect(screen.getByText("Unknown")).toBeTruthy();
  });

  it("re-checks the API from the browser and updates the status", async () => {
    browserGet.mockImplementation((path: string) =>
      path === "/health"
        ? Promise.resolve({ status: 200, body: healthBody })
        : Promise.resolve({ status: 503, body: readinessBody("not_ready") }),
    );
    renderPanel();

    await userEvent.click(screen.getByRole("button", { name: "Check again" }));

    expect(await screen.findByText("Not ready")).toBeTruthy();
    expect(browserGet).toHaveBeenCalledWith("/health", expect.anything());
    expect(browserGet).toHaveBeenCalledWith(
      "/readiness",
      expect.objectContaining({ acceptStatuses: [200, 503] }),
    );
  });
});
