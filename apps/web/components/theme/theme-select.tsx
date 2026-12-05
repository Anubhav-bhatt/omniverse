"use client";

import { useId } from "react";

import { useI18n } from "@/components/i18n/i18n-provider";
import { useThemePreference } from "@/hooks/use-theme-preference";
import { isThemePreference, themePreferences } from "@/lib/theme";

/** Minimal, fully accessible theme control (native select). Final UI arrives in Phase 03. */
export function ThemeSelect() {
  const id = useId();
  const { dictionary } = useI18n();
  const [preference, setPreference] = useThemePreference();

  return (
    <div className="flex items-center gap-2 text-sm">
      <label htmlFor={id} className="text-fg-muted">
        {dictionary.theme.label}
      </label>
      <select
        id={id}
        value={preference}
        onChange={(event) => {
          if (isThemePreference(event.target.value)) setPreference(event.target.value);
        }}
        className="rounded-md border border-line bg-surface px-2 py-1 text-fg"
      >
        {themePreferences.map((option) => (
          <option key={option} value={option}>
            {dictionary.theme[option]}
          </option>
        ))}
      </select>
    </div>
  );
}
