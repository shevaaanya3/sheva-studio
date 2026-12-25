import { test, expect } from "@playwright/test";
test("mock edition gates editor access and identifies the sample CV", async ({
  page,
}) => {
  await page.goto("/admin");
  await expect(page).toHaveURL(/\/admin\/login$/);
  await expect(page.getByText(/read-only fictional data/)).toBeVisible();
  await expect(page.getByRole("button", { name: "Sign in" })).toHaveCount(0);
  await page.goto("/");
  await page.getByRole("link", { name: "View CV", exact: true }).click();
  await expect(page.getByText(/Sample CV \/ Preview edition/)).toBeVisible();
});
test("public edition fits the supported viewports", async ({ page }) => {
  for (const width of [320, 375, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    for (const path of [
      "/",
      "/creative",
      "/product",
      "/playground",
      "/about",
      "/work/off-form",
      "/work/leaflet",
      "/playground/field-notes",
    ]) {
      expect((await page.goto(path))?.status()).toBe(200);
      await page.evaluate(() => document.fonts.ready);
      expect(await page.locator("h1").count()).toBe(1);
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
        path + " at " + width,
      ).toBeLessThanOrEqual(width);
    }
  }
});
test("work filters, case studies, mobile navigation and missing slugs", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("link", { name: "View selected work" }).click();
  await page.getByRole("button", { name: "Product", exact: true }).click();
  await expect(page.locator("#selected .project-card")).toHaveCount(2);
  await page.locator("#selected .project-card").first().click();
  await expect(
    page.getByRole("heading", { name: "Leaflet.", exact: true }),
  ).toBeVisible();
  await page.getByRole("link", { name: "Back to product" }).click();
  await expect(page).toHaveURL(/\/product$/);
  await page.setViewportSize({ width: 375, height: 812 });
  await page.getByRole("button", { name: /Menu/ }).click();
  await page
    .getByRole("navigation")
    .getByRole("link", { name: "About" })
    .click();
  await expect(page).toHaveURL(/\/about$/);
  expect((await page.goto("/work/no-such-story"))?.status()).toBe(404);
});
