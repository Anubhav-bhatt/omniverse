import "server-only";

import type { Locale } from "./config";
import type { Dictionary } from "./types";

/** Dictionaries are loaded on the server, per locale, so only the active language is shipped. */
const loaders: Record<Locale, () => Promise<Dictionary>> = {
  en: () => import("./dictionaries/en.json").then((module) => module.default),
};

export function getDictionary(locale: Locale): Promise<Dictionary> {
  return loaders[locale]();
}
