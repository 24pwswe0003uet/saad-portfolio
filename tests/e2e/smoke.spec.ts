import { test, expect } from "@playwright/test";

test("landing page loads with SAAD title", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("h1")).toContainText("SAAD");
  await expect(page.getByText("ENTER")).toBeVisible();
  await expect(page.getByText("SKIP")).toBeVisible();
  await expect(page.getByText("CLASSIC VIEW")).toBeVisible();
});

test("page has correct title", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveTitle(/SAAD/);
});

test("enter button navigates to world view", async ({ page }) => {
  await page.goto("/");
  await page.getByText("ENTER").click();
  await expect(page.getByText("3D WORLD")).toBeVisible();
});

test("classic view shows all sections", async ({ page }) => {
  await page.goto("/");
  await page.getByText("CLASSIC VIEW").click();
  await expect(page.getByText("01 / ABOUT")).toBeVisible();
  await expect(page.getByText("02 / SKILLS")).toBeVisible();
  await expect(page.getByText("03 / PROJECTS")).toBeVisible();
  await expect(page.getByText("04 / CONTACT")).toBeVisible();
});

test("classic view has 3D VIEW link back", async ({ page }) => {
  await page.goto("/");
  await page.getByText("CLASSIC VIEW").click();
  await expect(page.getByText("3D VIEW")).toBeVisible();
});
