import { parsePublicEnv } from "./schema";

/**
 * Public configuration, safe for the browser. Next.js inlines NEXT_PUBLIC_* values at build
 * time only for literal `process.env.NAME` references, so each variable is listed explicitly.
 */
export const publicEnv = parsePublicEnv({
  NEXT_PUBLIC_SITE_URL: process.env.NEXT_PUBLIC_SITE_URL,
  NEXT_PUBLIC_API_URL: process.env.NEXT_PUBLIC_API_URL,
});
