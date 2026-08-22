import { expect, test } from "@playwright/test";

test("loads the real-data homepage", async ({ page }) => {
  await page.goto("/");

  await expect(
    page.getByRole("heading", { name: /global home of hard enduro/i }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Explore Championship" }).first(),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: /Current Event|Next Event/ }),
  ).toBeVisible();
  await expect(page.getByText("Latest News")).toBeVisible();
});

test("does not render the old sample event route as production content", async ({
  page,
}) => {
  const response = await page.goto("/events/sample-hard-enduro-gp-2026");

  expect(response?.status()).toBe(404);
  await expect(page.getByText("Route not found")).toBeVisible();
  await expect(page.getByText("Sample Hard Enduro GP")).toHaveCount(0);
});

test("loads a real event detail with official result context", async ({ page }) => {
  await page.goto("/events/erzbergrodeo-2026");

  await expect(page.getByText("Red Bull Erzbergrodeo 2026").first()).toBeVisible();
  await expect(page.getByText("Manuel Lettenbichler").first()).toBeVisible();
});
