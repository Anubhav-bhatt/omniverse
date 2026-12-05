"use client";

import { useState, useTransition } from "react";

import { useI18n } from "@/components/i18n/i18n-provider";
import { browserApiClient } from "@/lib/api/browser-client";
import { formatDateTime } from "@/lib/i18n/format";

import { checkSystemStatus } from "./system-status.model";
import type { SystemStatusSnapshot } from "./system-status.model";

interface SystemStatusPanelProps {
  /** Snapshot rendered on the server (SSR → API over the internal address). */
  initialStatus: SystemStatusSnapshot;
}

/**
 * Shows API and database status. "Check again" re-queries the API from the browser, which
 * exercises the public API URL and its CORS policy.
 */
export function SystemStatusPanel({ initialStatus }: SystemStatusPanelProps) {
  const { locale, dictionary } = useI18n();
  const t = dictionary.systemStatus;
  const [status, setStatus] = useState(initialStatus);
  const [isChecking, startChecking] = useTransition();

  const rows = [
    { label: t.api, state: status.api, healthy: status.api === "operational" },
    { label: t.database, state: status.database, healthy: status.database === "ready" },
  ] as const;

  return (
    <section
      aria-labelledby="system-status-heading"
      className="mt-12 rounded-lg border border-line bg-surface p-6"
    >
      <h2 id="system-status-heading" className="font-serif text-2xl">
        {t.heading}
      </h2>

      <div aria-live="polite" aria-busy={isChecking}>
        <dl className="mt-6 grid gap-4 sm:grid-cols-2">
          {rows.map(({ label, state, healthy }) => (
            <div
              key={label}
              className="flex items-center justify-between gap-4 border-b border-line pb-3"
            >
              <dt className="text-fg-muted">{label}</dt>
              <dd className="flex items-center gap-2 font-medium" data-state={state}>
                <span
                  aria-hidden="true"
                  className={`size-2.5 rounded-full ${healthy ? "bg-positive" : "bg-critical"}`}
                />
                {t.states[state]}
              </dd>
            </div>
          ))}
        </dl>
        <p className="mt-4 text-sm text-fg-muted">
          {t.checkedAt}:{" "}
          <time dateTime={status.checkedAt}>{formatDateTime(status.checkedAt, locale)}</time>
        </p>
      </div>

      <button
        type="button"
        onClick={() => {
          startChecking(async () => {
            const next = await checkSystemStatus(browserApiClient);
            setStatus(next);
          });
        }}
        disabled={isChecking}
        className="mt-6 rounded-md border border-line px-4 py-2 text-sm font-medium transition-colors hover:bg-canvas disabled:opacity-60"
      >
        {isChecking ? t.checking : t.recheck}
      </button>
    </section>
  );
}
