import { test, expect } from "@playwright/test";

test.describe("company cards", () => {
  test("cards show a monogram thumbnail when no logo is uploaded", async ({ page }) => {
    await page.goto("/companies");
    const card = page.getByTestId("company-card").first();
    await expect(card).toBeVisible();
    await expect(page.getByTestId("company-monogram").first()).toBeVisible();
    await expect(card).toHaveAttribute("data-view", "grid");
  });

  test("grid/list toggle keeps the current filters", async ({ page }) => {
    await page.goto("/companies?oem=1");
    await page.getByTestId("view-list").click();
    await expect(page).toHaveURL(/view=list/);
    await expect(page).toHaveURL(/oem=1/);
    await expect(page.getByTestId("company-card").first()).toHaveAttribute("data-view", "list");
    await page.getByTestId("view-grid").click();
    await expect(page).not.toHaveURL(/view=list/);
  });

  test("empty filtered search offers a filter reset", async ({ page }) => {
    await page.goto("/companies?q=zzzzqqqnomatch");
    await expect(page.getByTestId("company-empty")).toBeVisible();
    await expect(page.getByTestId("company-empty").getByRole("link", { name: /필터 초기화/ })).toBeVisible();
  });
});
