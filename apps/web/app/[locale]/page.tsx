import { notFound } from "next/navigation";
import { Suspense } from "react";

import { ThemeSelect } from "@/components/theme/theme-select";
import { SystemStatus } from "@/features/system-status";
import { isLocale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";

interface FoundationPageProps {
  params: Promise<{ locale: string }>;
}

/**
 * TEMPORARY Phase 01 foundation page. It verifies rendering, theming, localization and
 * frontend → backend connectivity. It is not the Originverse homepage (designed in Phase 03).
 */
export default async function FoundationPage({ params }: FoundationPageProps) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const dictionary = await getDictionary(locale);
  const t = dictionary.foundation;

  return (
    <div className="mx-auto flex min-h-dvh max-w-3xl flex-col px-6">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-line py-6">
        <p className="font-serif text-xl tracking-tight">
          {dictionary.metadata.siteName}
          <span className="ms-3 text-sm text-fg-muted">{dictionary.metadata.tagline}</span>
        </p>
        <ThemeSelect />
      </header>

      <main id="main-content" tabIndex={-1} className="flex-1 py-12 focus:outline-none">
        <p className="text-sm tracking-widest text-fg-muted uppercase">{t.eyebrow}</p>
        <h1 className="mt-3 font-serif text-4xl tracking-tight text-balance">{t.title}</h1>
        <p className="mt-4 max-w-prose text-fg-muted">{t.description}</p>

        <Suspense
          fallback={
            <p role="status" className="mt-12 text-fg-muted">
              {dictionary.states.loading}
            </p>
          }
        >
          <SystemStatus />
        </Suspense>
      </main>

      <footer className="border-t border-line py-6 text-sm text-fg-muted">
        {dictionary.footer.note}
      </footer>
    </div>
  );
}
