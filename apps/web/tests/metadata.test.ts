import { describe, expect, it } from "vitest";

import en from "@/lib/i18n/dictionaries/en.json";
import { buildBaseMetadata } from "@/lib/seo/metadata";

describe("SEO metadata", () => {
  it("builds localized metadata with canonical and alternate language links", () => {
    const metadata = buildBaseMetadata({
      locale: "en",
      dictionary: en,
      siteUrl: "https://originverse.org",
      indexingEnabled: true,
    });
    expect(String(metadata.metadataBase)).toBe("https://originverse.org/");
    expect(metadata.title).toEqual({ default: "Originverse", template: "%s · Originverse" });
    expect(metadata.alternates).toEqual({ canonical: "/en", languages: { en: "/en" } });
    expect(metadata.openGraph).toMatchObject({ locale: "en", siteName: "Originverse" });
    expect(metadata.robots).toEqual({ index: true, follow: true });
  });

  it("disables indexing unless explicitly enabled", () => {
    const metadata = buildBaseMetadata({
      locale: "en",
      dictionary: en,
      siteUrl: "http://localhost:3000",
      indexingEnabled: false,
    });
    expect(metadata.robots).toEqual({ index: false, follow: false });
  });
});
