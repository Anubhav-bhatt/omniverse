import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import LocaleError from "@/app/[locale]/error";
import { I18nProvider } from "@/components/i18n/i18n-provider";
import en from "@/lib/i18n/dictionaries/en.json";

afterEach(cleanup);

describe("route error boundary", () => {
  it("shows a localized, detail-free message and retries on request", async () => {
    const retry = vi.fn();
    render(
      <I18nProvider locale="en" dictionary={en}>
        <LocaleError error={new Error("db-internal.example refused connection")} retry={retry} />
      </I18nProvider>,
    );

    expect(screen.getByRole("heading", { level: 1, name: "Something went wrong" })).toBeTruthy();
    expect(screen.queryByText(/db-internal/)).toBeNull();

    await userEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(retry).toHaveBeenCalledOnce();
  });
});
