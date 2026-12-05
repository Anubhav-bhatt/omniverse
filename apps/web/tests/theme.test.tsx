import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it } from "vitest";

import { I18nProvider } from "@/components/i18n/i18n-provider";
import { ThemeSelect } from "@/components/theme/theme-select";
import en from "@/lib/i18n/dictionaries/en.json";
import { THEME_STORAGE_KEY, themeInitScript } from "@/lib/theme";

afterEach(() => {
  cleanup();
  localStorage.clear();
  delete document.documentElement.dataset.theme;
});

function renderSelect() {
  render(
    <I18nProvider locale="en" dictionary={en}>
      <ThemeSelect />
    </I18nProvider>,
  );
  return screen.getByLabelText<HTMLSelectElement>("Theme");
}

describe("theme infrastructure", () => {
  it("defaults to the system preference", () => {
    expect(renderSelect().value).toBe("system");
    expect(document.documentElement.dataset.theme).toBeUndefined();
  });

  it("applies and persists an explicit theme, and can return to system", async () => {
    const select = renderSelect();

    await userEvent.selectOptions(select, "dark");
    expect(document.documentElement.dataset.theme).toBe("dark");
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe("dark");
    expect(select.value).toBe("dark");

    await userEvent.selectOptions(select, "system");
    expect(document.documentElement.dataset.theme).toBeUndefined();
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBeNull();
  });

  it("restores a stored theme before paint via the inline script", () => {
    localStorage.setItem(THEME_STORAGE_KEY, "light");
    // eslint-disable-next-line @typescript-eslint/no-implied-eval -- runs the exact inline script shipped to browsers
    new Function(themeInitScript)();
    expect(document.documentElement.dataset.theme).toBe("light");
  });

  it("ignores tampered stored values", () => {
    localStorage.setItem(THEME_STORAGE_KEY, "</script><script>alert(1)");
    // eslint-disable-next-line @typescript-eslint/no-implied-eval -- runs the exact inline script shipped to browsers
    new Function(themeInitScript)();
    expect(document.documentElement.dataset.theme).toBeUndefined();
  });
});
