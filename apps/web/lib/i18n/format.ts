/**
 * Locale-aware formatting. Times are rendered in UTC with an explicit zone label so server and
 * client renders are identical (no hydration mismatch) regardless of the visitor's time zone.
 */
export function formatDateTime(
  value: Date | string,
  locale: string,
  options: Intl.DateTimeFormatOptions = { dateStyle: "medium", timeStyle: "long" },
): string {
  return new Intl.DateTimeFormat(locale, { timeZone: "UTC", ...options }).format(new Date(value));
}

export function formatNumber(
  value: number,
  locale: string,
  options?: Intl.NumberFormatOptions,
): string {
  return new Intl.NumberFormat(locale, options).format(value);
}
