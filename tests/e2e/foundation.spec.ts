import { expect, test } from "@playwright/test";

const API_URL = process.env.E2E_API_URL ?? "http://127.0.0.1:4000";

test.describe("language-aware routing", () => {
  test("redirects / to the negotiated locale", async ({ page }) => {
    await page.goto("/");
    await expect(page).toHaveURL(/\/en$/);
  });

  test("serves a localized 404 for unknown paths", async ({ page }) => {
    const response = await page.goto("/en/this-page-does-not-exist");
    expect(response?.status()).toBe(404);
    await expect(page.getByRole("heading", { level: 1, name: "Page not found" })).toBeVisible();
  });
});

test.describe("foundation page", () => {
  test("renders with document language, direction and metadata", async ({ page }) => {
    await page.goto("/en");

    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await expect(page.locator("html")).toHaveAttribute("dir", "ltr");
    await expect(page).toHaveTitle("Originverse");
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
      "content",
      "noindex, nofollow",
    );
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", /\/en$/);
    await expect(
      page.getByRole("heading", { level: 1, name: "Foundation environment" }),
    ).toBeVisible();
  });

  test("offers a working skip link as the first focusable element", async ({ page }) => {
    await page.goto("/en");
    await page.keyboard.press("Tab");
    const skipLink = page.getByRole("link", { name: "Skip to main content" });
    await expect(skipLink).toBeFocused();
    await expect(skipLink).toBeVisible();
    await page.keyboard.press("Enter");
    await expect(page.locator("main#main-content")).toBeFocused();
  });

  test("sends security headers", async ({ request }) => {
    const response = await request.get("/en");
    const headers = response.headers();
    expect(headers["content-security-policy"]).toContain("frame-ancestors 'none'");
    expect(headers["content-security-policy"]).toContain(
      `connect-src 'self' ${new URL(API_URL).origin}`,
    );
    expect(headers["x-frame-options"]).toBe("DENY");
    expect(headers["x-content-type-options"]).toBe("nosniff");
    expect(headers["referrer-policy"]).toBe("strict-origin-when-cross-origin");
    expect(headers["x-powered-by"]).toBeUndefined();
  });
});

test.describe("frontend → backend connectivity", () => {
  test("server-rendered status reports the API and database as healthy", async ({ page }) => {
    await page.goto("/en");
    const status = page.getByRole("region", { name: "System status" });
    await expect(status.locator('dd[data-state="operational"]')).toHaveText("Operational");
    await expect(status.locator('dd[data-state="ready"]')).toHaveText("Ready");
  });

  test("browser re-check calls the API cross-origin under the CORS policy", async ({ page }) => {
    await page.goto("/en");
    const readiness = page.waitForResponse(`${API_URL}/api/v1/readiness`);
    await page.getByRole("button", { name: "Check again" }).click();

    const response = await readiness;
    expect(response.status()).toBe(200);
    expect(response.headers()["access-control-allow-origin"]).toBe(new URL(page.url()).origin);
    expect(response.headers()["x-request-id"]).toBeTruthy();
    await expect(page.getByRole("button", { name: "Check again" })).toBeEnabled();
    await expect(page.locator('dd[data-state="ready"]')).toBeVisible();
  });
});

test.describe("theming and motion preferences", () => {
  test("follows the OS colour scheme by default", async ({ page }) => {
    await page.emulateMedia({ colorScheme: "dark" });
    await page.goto("/en");
    const canvas = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
    expect(canvas).toBe("rgb(15, 16, 18)");
  });

  test("persists an explicit theme across reloads without a flash", async ({ page }) => {
    await page.emulateMedia({ colorScheme: "light" });
    await page.goto("/en");
    await page.getByLabel("Theme").selectOption("dark");
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");

    await page.reload();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
    await expect(page.getByLabel("Theme")).toHaveValue("dark");
    const canvas = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
    expect(canvas).toBe("rgb(15, 16, 18)");
  });

  test("removes motion when the user prefers reduced motion", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/en");
    // Minified CSS may serialise durations as "0s"/"0ms" or ".2s"/"200ms": compare milliseconds.
    const motionDurationMs = () =>
      page.evaluate(() => {
        const raw = getComputedStyle(document.documentElement)
          .getPropertyValue("--ov-motion-duration-base")
          .trim();
        return raw.endsWith("ms") ? Number.parseFloat(raw) : Number.parseFloat(raw) * 1000;
      });

    expect(await motionDurationMs()).toBe(0);
    await page.emulateMedia({ reducedMotion: "no-preference" });
    expect(await motionDurationMs()).toBe(200);
  });
});
