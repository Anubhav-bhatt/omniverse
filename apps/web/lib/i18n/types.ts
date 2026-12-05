import type en from "./dictionaries/en.json";

/** Shape of an interface dictionary. English is the reference; other locales must match it. */
export type Dictionary = typeof en;
