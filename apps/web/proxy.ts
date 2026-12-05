import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

import { locales, negotiateLocale } from "@/lib/i18n/config";

/**
 * Language-aware routing: every page lives under /{locale}. Requests without a supported
 * locale prefix are redirected to the best match for the visitor's Accept-Language header.
 */
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const hasLocale = locales.some(
    (locale) => pathname === `/${locale}` || pathname.startsWith(`/${locale}/`),
  );
  if (hasLocale) return NextResponse.next();

  const locale = negotiateLocale(request.headers.get("accept-language"));
  const url = request.nextUrl.clone();
  url.pathname = `/${locale}${pathname === "/" ? "" : pathname}`;
  const response = NextResponse.redirect(url);
  response.headers.set("Vary", "Accept-Language");
  return response;
}

export const config = {
  // Skip Next.js internals, metadata routes and files with an extension.
  matcher: ["/((?!_next/|api/|robots\\.txt|sitemap\\.xml|favicon\\.ico|.*\\..*).*)"],
};
