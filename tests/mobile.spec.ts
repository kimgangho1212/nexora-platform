import { test, expect } from "@playwright/test";

test("15. mobile: bottom nav, no horizontal scroll, menu works", async ({ page }) => {
  for (const path of ["/", "/companies", "/china-oem", "/consultation", "/pricing"]) {
    await page.goto(path);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow, `horizontal overflow on ${path}`).toBeLessThanOrEqual(1);
  }
  const nav = page.getByRole("navigation", { name: "Mobile" });
  await expect(nav).toBeVisible();
  await nav.getByRole("link", { name: "기업검색" }).click();
  await expect(page).toHaveURL(/\/companies/);
  await page.getByRole("button", { name: "메뉴" }).click();
  await page.getByRole("dialog").getByRole("link", { name: "중국 소싱" }).click();
  await expect(page).toHaveURL(/\/china-sourcing/);
});
