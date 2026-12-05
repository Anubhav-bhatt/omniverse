export const THEME_STORAGE_KEY = "originverse-theme";
export const THEME_CHANGE_EVENT = "originverse:theme-change";

export const themePreferences = ["system", "light", "dark"] as const;
export type ThemePreference = (typeof themePreferences)[number];

export function isThemePreference(value: unknown): value is ThemePreference {
  return typeof value === "string" && (themePreferences as readonly string[]).includes(value);
}

/**
 * Inline script executed before first paint: applies a stored explicit theme so there is no
 * flash of the wrong theme. "system" (or nothing stored) leaves the OS preference in charge.
 */
export const themeInitScript = `(function(){try{var t=localStorage.getItem(${JSON.stringify(
  THEME_STORAGE_KEY,
)});if(t==="light"||t==="dark"){document.documentElement.dataset.theme=t;}}catch(e){}})();`;
