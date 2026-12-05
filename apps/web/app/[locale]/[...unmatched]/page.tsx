import { notFound } from "next/navigation";

/**
 * Routes every unmatched path below a locale to that locale's not-found page, so 404s are
 * rendered inside the localized layout (correct `lang`, `dir`, theme and dictionary).
 */
export default function UnmatchedRoute() {
  notFound();
}
