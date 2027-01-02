import { test, expect, type Page } from "@playwright/test";

// Needs two servers on the same Supabase database (see README, "데이터베이스 테스트").
// E2E_SECOND_URL=http://localhost:3201 E2E_PORT=3200 npx playwright test tests/database.spec.ts
const SECOND = process.env.E2E_SECOND_URL ?? "";
test.skip(!SECOND, "needs two servers with a database");
test.use({ extraHTTPHeaders: { "x-forwarded-for": "10.20.30.90" } });

async function login(page: Page, base: string, email = "admin@nexora.demo") {
  await page.goto(`${base}/login`);
  await page.getByLabel(/이메일/).fill(email);
  await page.getByLabel(/^비밀번호/).fill("Demo1234!");
  await page.getByRole("button", { name: "로그인", exact: true }).click();
  await page.waitForURL(/\/(admin|inbox|dashboard)/);
}

test("a company saved on one server is on the other, with its logo", async ({ page, baseURL }) => {
  await login(page, baseURL!);
  const name = `DB테스트 ${Date.now()}`;
  await page.goto("/admin/companies/new");
  await page.locator('[name="nameKo"]').fill(name);
  await page.locator('[name="nameZh"]').fill(`数据库测试${Date.now()}`);
  await page.locator('[name="regionCode"]').selectOption({ index: 1 });
  await page.locator('[name="categorySlug"]').selectOption({ index: 1 });
  await page.locator('[name="source"]').fill("테스트 😀");
  const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==", "base64");
  await page.locator('input[type="file"][name="logo"]').setInputFiles({ name: "logo.png", mimeType: "image/png", buffer: png });
  await page.locator('main form button:not([type="button"])').last().click();
  // The name alone also shows in the search box, so wait for the card's logo.
  let logo: string | undefined;
  await expect.poll(async () => {
    const res = await page.request.get(`${SECOND}/companies?q=${encodeURIComponent(name)}`);
    return (logo = (await res.text()).match(/\/api\/company-logo\/[a-f0-9-]{36}\.png/)?.[0]);
  }, { timeout: 15_000 }).toBeTruthy();
  const file = await page.request.get(`${SECOND}${logo}`);
  expect(file.status()).toBe(200);
  expect((await file.body()).equals(png)).toBe(true);
});

test("requests sent at the same moment to both servers are all kept, with different ticket numbers", async ({ browser, baseURL }) => {
  const send = async (base: string, i: number) => {
    const ctx = await browser.newContext({ extraHTTPHeaders: { "x-forwarded-for": `10.20.31.${i}` } });
    const page = await ctx.newPage();
    await page.goto(`${base}/consultation`);
    await page.locator('[name="name"]').fill(`동시접수${i}`);
    await page.locator('[name="phone"]').fill("010-1234-5678");
    await page.locator('[name="privacy"]').check();
    return { page, ctx };
  };
  const pages = await Promise.all([0, 1, 2, 3].map((i) => send(i % 2 ? SECOND : baseURL!, i)));
  await Promise.all(pages.map((p) => p.page.locator('main form button:not([type="button"])').last().click()));
  const tickets = await Promise.all(pages.map(async (p) => (await p.page.getByText(/NX-\d{8}-\d{4}/).first().textContent())!.match(/NX-\d{8}-\d{4}/)![0]));
  expect(new Set(tickets).size).toBe(4);
  const ctx = await browser.newContext({ extraHTTPHeaders: { "x-forwarded-for": "10.20.30.91" } });
  const admin = await ctx.newPage();
  await login(admin, SECOND);
  await admin.goto(`${SECOND}/admin/consultations`);
  for (const t of tickets) await expect(admin.getByText(t).first()).toBeVisible();
  await Promise.all(pages.map((p) => p.ctx.close()));
});
