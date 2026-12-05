"use client";

import { useI18n } from "@/components/i18n/i18n-provider";

interface ErrorBoundaryProps {
  /** Whatever was thrown; production server errors carry only a `digest` for log correlation. */
  error: unknown;
  /** Re-fetches and re-renders the failed segment (Next.js ≥ 16.3; preferred over `reset`). */
  retry: () => void;
}

/** Route-level error boundary. Error details are never shown to visitors. */
export default function LocaleError({ retry }: ErrorBoundaryProps) {
  const { dictionary } = useI18n();
  const t = dictionary.states;
  return (
    <main id="main-content" className="mx-auto max-w-3xl px-6 py-24">
      <h1 className="font-serif text-3xl">{t.errorTitle}</h1>
      <p className="mt-4 text-fg-muted">{t.errorDescription}</p>
      <button
        type="button"
        onClick={retry}
        className="mt-8 rounded-md border border-line px-4 py-2"
      >
        {t.retry}
      </button>
    </main>
  );
}
