import { test, expect, type Page } from "@playwright/test";

// Own IP bucket so these logins do not count against the other specs' login rate limit.
test.use({ extraHTTPHeaders: { "x-forwarded-for": "10.20.30.40" } });

const ADMIN = { email: "admin@nexora.demo", password: "Demo1234!" };
const MEMBER = { email: "customer@nexora.demo", password: "Demo1234!" }; // approved Korean company member
const uniq = Date.now().toString(36);

async function login(page: Page, email: string, password: string) {
  await page.goto("/login");
  await page.getByLabel(/이메일/).fill(email);
  await page.getByLabel(/^비밀번호/).fill(password);
  await page.getByRole("button", { name: "로그인", exact: true }).click();
  await page.waitForURL((u) => !u.pathname.endsWith("/login"));
}

test.describe.serial("China trade shows", () => {
  test("guests see a members-only notice, not the list", async ({ page }) => {
    await page.goto("/exhibitions");
    await expect(page.getByTestId("exhibitions-locked")).toBeVisible();
    await expect(page.getByTestId("exhibition-card")).toHaveCount(0);
    await page.goto("/exhibitions/sample-canton-fair");
    await expect(page.getByTestId("exhibitions-locked")).toBeVisible();
    await expect(page.locator("body")).not.toContainText("cantonfair.org.cn");
  });

  test("admin adds a trade show; an approved company member sees it", async ({ page, browser }) => {
    await login(page, ADMIN.email, ADMIN.password);
    await page.goto("/admin/exhibitions");
    await page.getByTestId("new-exhibition").click();
    const f = page.getByTestId("exhibition-form");
    await f.getByLabel("전시회명 (한국어)").fill(`E2E 전시회 ${uniq}`);
    await f.locator("input[name=startDate]").fill("2030-04-15");
    await f.getByLabel("종료일").fill("2030-04-19");
    await f.getByLabel("도시 (한국어)").fill("광저우");
    await f.getByText("전자제품").click();
    // A confirmed schedule needs the official site.
    await f.getByLabel(/확정 일정으로 표시합니다/).check();
    await f.getByRole("button", { name: "등록" }).click();
    await expect(f.getByRole("alert")).toContainText("공식 홈페이지");
    await f.getByLabel("전시회명 (한국어)").fill(`E2E 전시회 ${uniq}`);
    await f.locator("input[name=startDate]").fill("2030-04-15");
    await f.getByLabel("종료일").fill("2030-04-19");
    await f.getByLabel("도시 (한국어)").fill("광저우");
    await f.getByLabel("공식 홈페이지", { exact: true }).fill("https://example.com");
    await f.getByLabel(/확정 일정으로 표시합니다/).check();
    await f.locator('input[name="industries"][value="electronics"]').check({ force: true });
    await f.getByRole("button", { name: "등록" }).click();
    await expect(page).toHaveURL(/\/admin\/exhibitions\?saved=1/);
    await expect(page.getByTestId("admin-exhibition-row").filter({ hasText: `E2E 전시회 ${uniq}` })).toBeVisible();

    const ctx = await browser.newContext({ extraHTTPHeaders: { "x-forwarded-for": "10.20.30.40" } });
    const p2 = await ctx.newPage();
    await login(p2, MEMBER.email, MEMBER.password);
    await p2.goto("/exhibitions?industry=electronics");
    const card = p2.getByTestId("exhibition-card").filter({ hasText: `E2E 전시회 ${uniq}` });
    await expect(card).toContainText("2030");
    await p2.goto("/exhibitions");
    await expect(p2.getByTestId("exhibition-card").filter({ hasText: "캔톤페어" })).toBeVisible();
    await p2.getByTestId("exhibition-card").filter({ hasText: "캔톤페어" }).click();
    await expect(p2.getByTestId("sample-note")).toBeVisible();
    await expect(p2.getByText("일정 확인 필요").first()).toBeVisible();
    await p2.goto("/zh/exhibitions");
    await expect(p2.getByRole("heading", { level: 1 })).toHaveText("韩中展会信息");
    await ctx.close();

    // clean up
    const row = page.getByTestId("admin-exhibition-row").filter({ hasText: `E2E 전시회 ${uniq}` });
    await row.getByRole("button", { name: "삭제" }).click();
    await expect(row).toHaveCount(0);
  });
});
