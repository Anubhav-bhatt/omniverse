import { describe, expect, it } from "vitest";

import { getTextDirection, isLocale, negotiateLocale } from "@/lib/i18n/config";
import en from "@/lib/i18n/dictionaries/en.json";
import { formatDateTime, formatNumber } from "@/lib/i18n/format";

describe("locale negotiation", () => {
  it.each([
    [null, "en"],
    ["", "en"],
    ["en-GB,en;q=0.9", "en"],
    ["fr-CH, fr;q=0.9, en;q=0.8, *;q=0.5", "en"],
    ["de", "en"],
    ["en;q=0", "en"],
  ])("negotiates %j → %s", (header, expected) => {
    expect(negotiateLocale(header)).toBe(expected);
  });

  it("recognises supported locales only", () => {
    expect(isLocale("en")).toBe(true);
    expect(isLocale("xx")).toBe(false);
  });
});

describe("writing direction", () => {
  it.each([
    ["en", "ltr"],
    ["ar", "rtl"],
    ["ar-EG", "rtl"],
    ["he", "rtl"],
    ["fa-IR", "rtl"],
    ["ur", "rtl"],
    ["hi", "ltr"],
    ["zh-Hant", "ltr"],
  ])("%s is %s", (locale, direction) => {
    expect(getTextDirection(locale)).toBe(direction);
  });
});

describe("locale-aware formatting", () => {
  const instant = "2026-12-06T09:05:00.000Z";

  it("formats dates per locale in UTC (stable across server and browser)", () => {
    expect(formatDateTime(instant, "en", { dateStyle: "long" })).toBe("December 6, 2026");
    expect(formatDateTime(instant, "de", { dateStyle: "long" })).toBe("6. Dezember 2026");
    expect(formatDateTime(instant, "ar-EG", { dateStyle: "long" })).toMatch(/٢٠٢٦/);
  });

  it("formats numbers per locale", () => {
    expect(formatNumber(1234567.5, "en")).toBe("1,234,567.5");
    expect(formatNumber(1234567.5, "de")).toBe("1.234.567,5");
    expect(formatNumber(1234567.5, "hi-IN")).toBe("12,34,567.5");
  });
});

describe("interface dictionary", () => {
  it("contains no empty strings", () => {
    const values: string[] = [];
    const walk = (node: unknown) => {
      if (typeof node === "string") values.push(node);
      else if (node && typeof node === "object") Object.values(node).forEach(walk);
    };
    walk(en);
    expect(values.length).toBeGreaterThan(20);
    expect(values.every((value) => value.trim().length > 0)).toBe(true);
  });
});
