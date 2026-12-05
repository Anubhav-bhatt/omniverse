import type { Metadata } from "next";

import { locales } from "@/lib/i18n/config";
import type { Locale } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/types";

interface BuildMetadataInput {
  locale: Locale;
  dictionary: Dictionary;
  siteUrl: string;
  indexingEnabled: boolean;
}

/** Localized document metadata shared by every page of a locale. */
export function buildBaseMetadata({
  locale,
  dictionary,
  siteUrl,
  indexingEnabled,
}: BuildMetadataInput): Metadata {
  const { siteName, title, description } = dictionary.metadata;
  return {
    metadataBase: new URL(siteUrl),
    title: { default: title, template: `%s · ${siteName}` },
    description,
    applicationName: siteName,
    alternates: {
      canonical: `/${locale}`,
      languages: Object.fromEntries(locales.map((code) => [code, `/${code}`])),
    },
    openGraph: { type: "website", siteName, title, description, locale, url: `/${locale}` },
    robots: indexingEnabled ? { index: true, follow: true } : { index: false, follow: false },
  };
}
