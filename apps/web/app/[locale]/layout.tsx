import "@/styles/globals.css";

import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";

import { SkipLink } from "@originverse/ui";

import { I18nProvider } from "@/components/i18n/i18n-provider";
import { ThemeScript } from "@/components/theme/theme-script";
import { publicEnv } from "@/lib/env/public";
import { serverEnv } from "@/lib/env/server";
import { getTextDirection, isLocale, locales } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { buildBaseMetadata } from "@/lib/seo/metadata";

interface LocaleLayoutProps {
  children: ReactNode;
  params: Promise<{ locale: string }>;
}

/** Only configured locales exist; anything else is a 404. */
export const dynamicParams = false;

export function generateStaticParams() {
  return locales.map((locale) => ({ locale }));
}

export async function generateMetadata({
  params,
}: Omit<LocaleLayoutProps, "children">): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  return buildBaseMetadata({
    locale,
    dictionary: await getDictionary(locale),
    siteUrl: publicEnv.NEXT_PUBLIC_SITE_URL,
    indexingEnabled: serverEnv.siteIndexingEnabled,
  });
}

export const viewport: Viewport = {
  colorScheme: "light dark",
  // Mirrors --ov-color-canvas in @originverse/ui tokens.
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#fafaf7" },
    { media: "(prefers-color-scheme: dark)", color: "#0f1012" },
  ],
};

export default async function LocaleLayout({ children, params }: LocaleLayoutProps) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const dictionary = await getDictionary(locale);

  return (
    <html lang={locale} dir={getTextDirection(locale)} suppressHydrationWarning>
      <head>
        <ThemeScript />
      </head>
      <body className="min-h-dvh bg-canvas font-sans text-fg antialiased">
        <I18nProvider locale={locale} dictionary={dictionary}>
          <SkipLink targetId="main-content">{dictionary.accessibility.skipToContent}</SkipLink>
          {children}
        </I18nProvider>
      </body>
    </html>
  );
}
