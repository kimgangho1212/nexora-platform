import { test, expect } from "@playwright/test";

test("15. mobile: bottom nav, no horizontal scroll, menu works", async ({ page }) => {
  for (const path of ["/", "/companies", "/china-oem", "/consultation", "/pricing", "/rates", "/samples", "/expo", "/about", "/services", "/companies/demo-xinda-electronics"]) {
    await page.goto(path);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - screen.width);
    expect(overflow, `horizontal overflow on ${path}`).toBeLessThanOrEqual(1);
  }
  const nav = page.getByRole("navigation", { name: "Mobile" });
  await expect(nav).toBeVisible();
  await nav.getByRole("link", { name: "기업검색" }).click();
  await expect(page).toHaveURL(/\/companies/);
  await expect(page.getByTestId("result-count")).toBeVisible();
  // The menu closes itself on navigation, so let the page settle first.
  await page.waitForLoadState("networkidle");
  await page.getByRole("button", { name: "메뉴" }).click();
  await page.getByRole("dialog").getByRole("link", { name: "고객센터", exact: true }).click();
  await expect(page).toHaveURL(/\/support/);
});

test("mobile: Chinese pages have no horizontal scroll", async ({ page }) => {
  for (const path of ["/zh", "/zh/pricing", "/zh/samples", "/zh/consultation"]) {
    await page.goto(path);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - screen.width), path).toBeLessThanOrEqual(1);
  }
});
