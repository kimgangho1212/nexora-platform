import { test, expect, type Page } from "@playwright/test";

// Changes the admin password and the operation mode, so it runs on its own server and data.
// E2E_LIVE=1 SESSION_SECRET=<32+ chars> E2E_PORT=3110 npx playwright test tests/live-mode.spec.ts
test.skip(!process.env.E2E_LIVE, "needs a separate server with SESSION_SECRET");
test.use({ extraHTTPHeaders: { "x-forwarded-for": "10.20.30.70" } });

const NEW = "Operate2026x";
async function login(page: Page, email: string, password: string) {
  await page.goto("/login");
  await page.getByLabel(/이메일/).fill(email);
  await page.getByLabel(/^비밀번호/).fill(password);
  await page.getByRole("button", { name: "로그인", exact: true }).click();
}

test("live mode needs a new admin password, then hides demo data and blocks demo logins", async ({ page, browser }) => {
  const old = await browser.newContext({ extraHTTPHeaders: { "x-forwarded-for": "10.20.30.71" } });
  const oldPage = await old.newPage();
  await login(oldPage, "admin@nexora.demo", "Demo1234!");
  await oldPage.waitForURL(/\/admin/);

  await login(page, "admin@nexora.demo", "Demo1234!");
  await page.waitForURL(/\/admin/);
  const goLive = async () => {
    await page.goto("/admin/mode");
    await page.getByRole("checkbox", { name: /데모 자료가 숨겨지고/ }).check();
    await page.getByTestId("switch-mode").click();
  };
  await goLive();
  await expect(page.locator("main").getByRole("alert")).toContainText("비밀번호");
  await page.goto("/admin/account");
  await page.getByLabel("현재 비밀번호").fill("Demo1234!");
  await page.getByLabel("새 비밀번호", { exact: false }).first().fill(NEW);
  await page.getByLabel("새 비밀번호 확인").fill(NEW);
  await page.getByRole("button", { name: "변경" }).click();
  await expect(page.locator("main").getByRole("status")).toBeVisible();
  // The other device is signed out.
  await oldPage.goto("/admin");
  await expect(oldPage).toHaveURL(/\/login/);

  if (process.env.E2E_DATABASE) {
    // With a database, the published staff and customer logins close as soon as the admin password is private.
    await oldPage.goto("/login");
    await expect(oldPage.locator("body")).not.toContainText("Demo1234!");
    await login(oldPage, "staff@nexora.demo", "Demo1234!");
    await expect(oldPage).toHaveURL(/\/login/);
  }

  await goLive();
  await expect(page.getByTestId("current-mode")).toHaveText("운영 모드");

  await oldPage.goto("/login");
  await expect(oldPage.locator("body")).not.toContainText("Demo1234!");
  await login(oldPage, "customer@nexora.demo", "Demo1234!");
  await expect(oldPage.getByText(/올바르지|일치하지|확인/).first()).toBeVisible();
  await expect(oldPage).toHaveURL(/\/login/);
  await oldPage.goto("/companies");
  await expect(oldPage.getByTestId("result-count")).toContainText("0");
  await expect(oldPage.locator("body")).not.toContainText("Demo Mode");
  expect((await oldPage.goto("/companies/demo-xinda-electronics"))!.status()).toBe(404);

  // Back to demo: nothing was deleted.
  await page.goto("/admin/mode");
  await page.getByTestId("switch-mode").click();
  await expect(page.getByTestId("current-mode")).toHaveText("데모 모드");
  await oldPage.goto("/companies/demo-xinda-electronics");
  await expect(oldPage.getByRole("heading", { level: 1 })).toBeVisible();
  await old.close();
});
