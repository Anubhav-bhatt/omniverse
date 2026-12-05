import type { MetadataRoute } from "next";

import { serverEnv } from "@/lib/env/server";

/** Indexing stays disabled until SITE_INDEXING_ENABLED=true (no public content exists yet). */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: serverEnv.siteIndexingEnabled
      ? { userAgent: "*", allow: "/" }
      : { userAgent: "*", disallow: "/" },
  };
}
