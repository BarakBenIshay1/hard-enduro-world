import { expect, test } from "@playwright/test";

test("loads the real-data homepage and avoids dead module links", async ({ page }) => {
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: /global home of hard enduro/i }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Explore Championship" }).first(),
  ).toBeVisible();
  await expect(
    page
      .getByRole("heading", { name: "Championship standings" })
      .or(page.getByRole("heading", { name: "Standings", exact: true })),
  ).toBeVisible();
  await expect(
    page.locator(
      'a[href="/gallery"], a[href="/interactive-map"], a[href="/contact"], a[href="/privacy"], a[href="/terms"]',
    ),
  ).toHaveCount(0);
  await expect(page.getByRole("link", { name: "View Standings" })).toHaveAttribute(
    "href",
    "/standings",
  );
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

test("search finds public records and excludes demo riders", async ({ page }) => {
  await page.goto("/search");
  await page.getByRole("searchbox").fill("Manuel Lettenbichler");
  await page.getByRole("button", { name: "Search" }).click();
  await expect(page.getByRole("link", { name: /Manuel Lettenbichler/ })).toHaveAttribute(
    "href",
    "/riders/manuel-lettenbichler",
  );
  await page.getByRole("searchbox").fill("unlikely-not-an-archive-entry-12345");
  await page.getByRole("button", { name: "Search" }).click();
  await expect(page.getByRole("heading", { name: "No matching entries" })).toBeVisible();
});

test("live center and public modules are reachable", async ({ page, request }) => {
  for (const route of [
    "/events",
    "/future-events",
    "/riders",
    "/manufacturers",
    "/teams",
    "/history",
    "/videos",
    "/results",
    "/standings",
    "/motorcycles",
    "/statistics",
    "/records",
    "/about",
  ]) {
    const response = await page.goto(route);
    expect(response?.ok(), route).toBeTruthy();
    await expect(page.locator("main h1").first(), route).toBeVisible();
    await expect(
      page.getByText("This page is temporarily unavailable"),
      route,
    ).toHaveCount(0);
  }
  const health = await request.get("/api/health");
  expect(health.status()).toBe(200);
  expect(await health.json()).toEqual({ status: "ok" });
});

test("admin route requires authentication", async ({ page }) => {
  await page.goto("/admin");
  await expect(page).toHaveURL(/\/login/);
});
