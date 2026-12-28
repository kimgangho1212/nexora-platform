import { test, expect, type Page } from "@playwright/test";

const ADMIN = { email: "admin@nexora.demo", password: "Demo1234!" };
const STAFF = { email: "staff@nexora.demo", password: "Demo1234!" };
const CUSTOMER = { email: "customer@nexora.demo", password: "Demo1234!" };
let ticket = "";
const tag = `INBOX-E2E-${Date.now().toString(36)}`;

// The login form is rate limited (10/min/IP), so each account logs in once and later tests reuse its cookies.
const sessions = new Map<string, Awaited<ReturnType<ReturnType<Page["context"]>["cookies"]>>>();
async function login(page: Page, email: string, password: string) {
  const saved = sessions.get(email);
  if (saved) { await page.context().addCookies(saved); return; }
  await page.goto("/login");
  await page.getByLabel(/이메일/).fill(email);
  await page.getByLabel(/^비밀번호/).fill(password);
  await page.getByRole("button", { name: "로그인", exact: true }).click();
  await page.waitForURL((u) => !u.pathname.endsWith("/login"));
  sessions.set(email, await page.context().cookies());
}

test.describe.serial("staff inbox: read and reply to customer requests", () => {
  test("customer sends a request", async ({ page }) => {
    await login(page, CUSTOMER.email, CUSTOMER.password);
    await page.goto("/consultation");
    await page.locator("#name").fill("DEMO 고객");
    await page.locator("input[name=company]").fill("DEMO 테스트상사");
    await page.locator("input[name=phone]").fill("010-0000-0001");
    await page.locator("input[name=email]").fill(CUSTOMER.email);
    await page.getByLabel("상세 요청사항").fill(`${tag} 주방용품 OEM 가능한 공장을 찾고 있습니다.`);
    await page.getByText("개인정보 수집 및 이용에 동의합니다. (필수)").click();
    await page.getByRole("button", { name: "상담 신청하기" }).click();
    await expect(page.getByTestId("ticket")).toContainText("NX-");
    ticket = (await page.getByTestId("ticket").innerText()).match(/NX-[0-9-]+/)![0];
  });

  test("admin sees it unread, opens it and replies", async ({ page }) => {
    await login(page, ADMIN.email, ADMIN.password);
    await page.goto("/");
    await expect(page.getByTestId("header-inbox")).toBeVisible();
    await page.getByTestId("header-inbox").click();
    await expect(page).toHaveURL(/\/inbox/);
    const item = page.getByTestId("inbox-item").filter({ hasText: ticket });
    await expect(item).toHaveAttribute("data-unread", "1");
    await expect(item).toContainText("답장 필요");
    await item.click();
    await expect(page.getByTestId("thread-messages")).toContainText(tag);
    await page.getByRole("button", { name: "접수 확인" }).click();
    await page.getByTestId("reply-box").locator("select[name=status]").selectOption("reviewing");
    await page.getByTestId("reply-send").click();
    await expect(page.getByTestId("msg-staff").last()).toContainText("문의 주신 내용 잘 받았습니다");
    await expect(page.getByTestId("thread-status")).toHaveText("요구사항 확인");
    await expect(page.getByTestId("inbox-item").filter({ hasText: ticket })).toContainText("답장 완료");
    await expect(page.getByTestId("inbox-item").filter({ hasText: ticket })).toHaveAttribute("data-unread", "0");
  });

  test("customer sees the reply on My Page and answers", async ({ page }) => {
    await login(page, CUSTOMER.email, CUSTOMER.password);
    await page.goto("/dashboard");
    const card = page.getByTestId("my-consultation").filter({ hasText: tag });
    await expect(card.getByTestId("new-reply-badge")).toBeVisible();
    await card.getByTestId("open-thread").click();
    await expect(page.getByTestId("staff-msg").last()).toContainText("문의 주신 내용 잘 받았습니다");
    await page.getByLabel("추가 문의나 답장").fill("감사합니다. 샘플 사진을 곧 보내드릴게요.");
    await page.getByRole("button", { name: "보내기" }).click();
    await expect(page.getByTestId("my-msg").last()).toContainText("샘플 사진");
    await page.goto("/dashboard");
    await expect(page.getByTestId("my-consultation").filter({ hasText: tag }).getByTestId("new-reply-badge")).toHaveCount(0);
  });

  test("admin gets it back as unread, then closes it", async ({ page }) => {
    await login(page, ADMIN.email, ADMIN.password);
    await page.goto("/inbox?f=needs_reply");
    const item = page.getByTestId("inbox-item").filter({ hasText: ticket });
    await expect(item).toHaveAttribute("data-unread", "1");
    await item.click();
    await expect(page.getByTestId("msg-customer").last()).toContainText("샘플 사진");
    await page.getByTestId("close-thread").click();
    await expect(page.getByTestId("thread-status")).toHaveText("업무 완료");
    await page.goto("/inbox?f=closed");
    await expect(page.getByTestId("inbox-item").filter({ hasText: ticket })).toBeVisible();
  });

  test("staff lands in the inbox and sees the customer's plan", async ({ page }) => {
    await login(page, STAFF.email, STAFF.password);
    await expect(page).toHaveURL(/\/inbox/);
    await page.getByTestId("inbox-item").filter({ hasText: ticket }).click();
    const panel = page.locator("aside").getByTestId("customer-panel");
    await expect(panel).toContainText("DEMO 테스트상사");
    await expect(panel.getByTestId("customer-subscription")).toBeVisible();
  });

  test("staff can use admin pages but not prices, money actions or company revenue", async ({ page }) => {
    await login(page, STAFF.email, STAFF.password);
    await page.goto("/admin");
    await expect(page).toHaveURL(/\/admin$/);
    await expect(page.locator("main")).toContainText("상담 신청 (전체)");
    await expect(page.locator("main")).not.toContainText("결제 완료 매출");
    await expect(page.locator("main")).not.toContainText("MRR");
    await page.goto("/admin/payments");
    await expect(page.getByTestId("staff-payments-note")).toBeVisible();
    await expect(page.locator("main")).not.toContainText("결제 완료 매출");
    await expect(page.getByTestId("refund-form")).toHaveCount(0);
    await page.goto("/admin/settings");
    await expect(page.getByTestId("plans-locked")).toBeVisible();
    await expect(page.locator("input[name=price]").first()).toBeDisabled();
    await page.goto("/admin/companies");
    await expect(page.locator("main")).toBeVisible();
    await page.goto("/admin/members");
    await expect(page.getByRole("button", { name: "직원으로 지정" })).toHaveCount(0);
  });

  test("owner admin still sees revenue and can assign staff", async ({ page }) => {
    await login(page, ADMIN.email, ADMIN.password);
    await page.goto("/admin");
    await expect(page.locator("main")).toContainText("결제 완료 매출");
    await page.goto("/admin/members");
    await expect(page.getByRole("button", { name: "직원으로 지정" }).first()).toBeVisible();
  });

  test("guests and customers cannot open the inbox", async ({ page }) => {
    await page.goto("/inbox");
    await expect(page).toHaveURL(/\/login/);
    await login(page, CUSTOMER.email, CUSTOMER.password);
    await page.goto("/inbox");
    await expect(page).toHaveURL(/\/dashboard/);
    await page.goto("/admin");
    await expect(page).toHaveURL(/\/dashboard/);
  });
});
