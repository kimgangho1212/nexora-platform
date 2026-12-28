import { test, expect, type Browser, type Page } from "@playwright/test";

const ADMIN = { email: "admin@nexora.demo", password: "Demo1234!" };
const OTHER = { email: "customer@nexora.demo", password: "Demo1234!" };
const uniq = Date.now().toString(36);
const BUYER = { email: `pay-${uniq}@example.com`, password: "Test1234!", name: "결제 테스터" };

async function login(page: Page, email: string, password: string) {
  await page.goto("/login");
  await page.getByLabel(/이메일/).fill(email);
  await page.getByLabel(/^비밀번호/).fill(password);
  await page.getByRole("button", { name: "로그인", exact: true }).click();
  await page.waitForURL((u) => !u.pathname.endsWith("/login"));
}

let oneOffOrder = "";
// Sign in once and reuse the session, so the suite stays under the login rate limit.
type State = Awaited<ReturnType<ReturnType<Page["context"]>["storageState"]>>;
let buyerState: State | undefined;
async function asBuyer(browser: Browser) {
  const ctx = await browser.newContext({ storageState: buyerState });
  return { ctx, page: await ctx.newPage() };
}

test.describe.serial("payments (test mode)", () => {
  test("member buys a BUSINESS subscription with a test payment", async ({ page }) => {
    await page.goto("/signup");
    await page.getByLabel("이메일").fill(BUYER.email);
    await page.getByLabel("이름").fill(BUYER.name);
    await page.getByLabel(/^비밀번호/).first().fill(BUYER.password);
    await page.getByLabel("비밀번호 확인").fill(BUYER.password);
    await page.getByLabel("연락처").fill("010-2222-3333");
    await page.getByText("이용약관에 동의합니다").click();
    await page.getByText("개인정보 수집 및 이용에 동의합니다").click();
    await page.getByRole("button", { name: "가입하기" }).click();
    await expect(page).toHaveURL(/\/dashboard/);

    buyerState = await page.context().storageState();
    await page.goto("/pricing");
    await page.locator('a[href*="plan=BUSINESS&cycle=monthly"]').click();
    await expect(page).toHaveURL(/\/checkout\?type=subscription&plan=BUSINESS/);
    // 299,000 + VAT 10% — computed on the server
    await expect(page.getByTestId("order-total")).toHaveText("328,900원");
    await expect(page.getByText("테스트 결제 모드").first()).toBeVisible();

    await page.getByTestId("checkout-submit").click();
    await expect(page.getByText("동의가 필요합니다.")).toBeVisible();
    await page.getByText("주문 내용과 이용약관·환불정책을 확인했으며").click();
    await page.getByTestId("checkout-submit").click();
    await expect(page).toHaveURL(/\/checkout\/pay\?orderId=NXP-/);
    await page.getByRole("button", { name: "테스트 결제 승인" }).click();

    await expect(page.getByTestId("payment-result")).toHaveAttribute("data-status", "test");
    await expect(page.getByRole("heading", { name: "테스트 결제가 승인되었습니다" })).toBeVisible();

    await page.goto("/dashboard");
    await expect(page.getByTestId("sub-plan")).toContainText("BUSINESS");
    await expect(page.getByTestId("sub-remaining")).toHaveText("5");
    await expect(page.getByTestId("payment-status").first()).toHaveText("테스트 결제");
    // A test approval is never presented as a completed real payment.
    await expect(page.locator("#payments")).not.toContainText("결제 완료");
  });

  test("subscription quota is deducted on the server when requesting an investigation", async ({ browser }) => {
    const { ctx, page } = await asBuyer(browser);
    await page.goto("/consultation?service=company-investigation");
    await expect(page.getByTestId("use-quota")).toBeChecked();
    await page.getByLabel("상세 요청사항").fill("구독 이용권으로 기업 기본 조사를 요청합니다.");
    await page.getByText("개인정보 수집 및 이용에 동의합니다. (필수)").click();
    await page.getByRole("button", { name: "상담 신청하기" }).click();
    await expect(page.getByTestId("quota-used")).toBeVisible();
    await page.goto("/dashboard");
    await expect(page.getByTestId("sub-remaining")).toHaveText("4");
    await ctx.close();
  });

  test("one-off service purchase creates a service request ticket", async ({ browser }) => {
    const { ctx, page } = await asBuyer(browser);
    await page.goto("/pricing");
    await page.getByTestId("buy-basic_investigation").click();
    await expect(page.getByTestId("order-total")).toHaveText("53,900원");
    await page.getByText("주문 내용과 이용약관·환불정책을 확인했으며").click();
    await page.getByTestId("checkout-submit").click();
    await expect(page.getByText("5자 이상 입력하세요.")).toBeVisible(); // request note is required
    await page.getByLabel("요청 내용").fill("선전 신다 일렉트로닉스 등록 정보 확인 요청");
    await page.getByTestId("checkout-submit").click();
    await expect(page).toHaveURL(/\/checkout\/pay/);
    oneOffOrder = new URL(page.url()).searchParams.get("orderId") ?? "";
    await page.getByRole("button", { name: "테스트 결제 승인" }).click();
    await expect(page.getByTestId("paid-ticket")).toContainText("NX-");
    await ctx.close();
  });

  test("failed payment is recorded and can be retried", async ({ browser }) => {
    const { ctx, page } = await asBuyer(browser);
    await page.goto("/checkout?type=one_off&item=supplier_discovery");
    await page.getByLabel("요청 내용").fill("욕실용품 공급업체 발굴 요청");
    await page.getByText("주문 내용과 이용약관·환불정책을 확인했으며").click();
    await page.getByTestId("checkout-submit").click();
    await page.getByRole("button", { name: "결제 실패 시뮬레이션" }).click();
    await expect(page.getByTestId("payment-result")).toHaveAttribute("data-status", "failed");
    await expect(page.getByRole("link", { name: "다시 결제하기" })).toBeVisible();
    await ctx.close();
  });

  test("custom-quote items cannot be bought directly", async ({ browser }) => {
    const { ctx, page } = await asBuyer(browser);
    await page.goto("/checkout?type=one_off&item=factory_audit");
    await expect(page.getByText("결제할 수 없는 상품입니다").first()).toBeVisible();
    await page.goto("/checkout?type=subscription&plan=FREE");
    await expect(page.getByText("결제할 수 없는 상품입니다").first()).toBeVisible();
    await ctx.close();
  });

  test("another member cannot open someone else's order", async ({ page }) => {
    await login(page, OTHER.email, OTHER.password);
    await page.goto(`/checkout/complete?orderId=${encodeURIComponent(oneOffOrder)}`);
    await expect(page).toHaveURL(/\/dashboard/);
    await expect(page.locator("body")).not.toContainText(oneOffOrder);
  });

  test("admin refunds a payment and sends a custom-quote payment request", async ({ page, browser }) => {
    await login(page, ADMIN.email, ADMIN.password);
    await page.goto(`/admin/payments?q=${encodeURIComponent(oneOffOrder)}`);
    const row = page.getByTestId("admin-payment-row").filter({ hasText: oneOffOrder });
    await row.getByLabel("환불 사유").fill("고객 요청");
    await row.getByRole("button", { name: "환불" }).click();
    await expect(page.getByTestId("admin-payment-row").filter({ hasText: oneOffOrder }).getByTestId("admin-payment-status")).toHaveText("환불");
    // test payments never count as revenue
    await expect(page.locator("body")).toContainText("결제 완료 매출 (실제)");

    await page.goto(`/admin/consultations?q=${encodeURIComponent(BUYER.name)}`);
    await page.locator("tbody a").first().click();
    await page.getByLabel("견적 항목명").fill("OEM 제조업체 3곳 발굴");
    await page.getByLabel("공급가액 (원, 부가세 별도)").fill("500000");
    await page.getByRole("button", { name: "결제 요청 보내기" }).click();
    await expect(page.getByTestId("quote-payment")).toContainText("550,000원");

    const { ctx, page: p2 } = await asBuyer(browser);
    await p2.goto("/dashboard#payments");
    const pending = p2.getByTestId("pending-payment").filter({ hasText: "OEM 제조업체 3곳 발굴" });
    await expect(pending).toContainText("550,000원");
    await pending.getByRole("link", { name: "결제하기" }).click();
    await p2.getByRole("button", { name: "테스트 결제 승인" }).click();
    await expect(p2.getByTestId("payment-result")).toHaveAttribute("data-status", "test");
    await p2.goto("/dashboard");
    await expect(p2.getByTestId("my-consultation").filter({ hasText: "업무 진행" }).first()).toBeVisible();
    await ctx.close();
  });

  test("admin clicks a customer to see which plans they paid for and how much", async ({ page }) => {
    await login(page, ADMIN.email, ADMIN.password);
    await page.goto("/admin/payments");
    const card = page.getByTestId("customer-link").filter({ hasText: BUYER.email });
    await expect(card).toContainText("BUSINESS");
    await card.click();
    await expect(page).toHaveURL(/\/admin\/payments\/customers\//);
    await expect(page.getByTestId("customer-name")).toHaveText(BUYER.name);
    await expect(page.getByTestId("customer-current-plan")).toContainText("BUSINESS");
    // Everything this buyer paid was a test approval: real revenue stays 0.
    await expect(page.getByTestId("customer-real-total")).toHaveText("0원");
    await expect(page.getByTestId("customer-test-total")).not.toHaveText("0원");
    const sub = page.getByTestId("customer-payment-row").filter({ hasText: "BUSINESS 구독" });
    await expect(sub).toContainText("328,900원");
    await expect(sub).toContainText("테스트");
    await expect(page.getByTestId("customer-item-row").filter({ hasText: "BUSINESS 구독" })).toBeVisible();
  });

  test("member schedules subscription cancellation", async ({ browser }) => {
    const { ctx, page } = await asBuyer(browser);
    await page.goto("/dashboard");
    await page.getByTestId("cancel-sub").click();
    await expect(page.getByTestId("subscription-card")).toContainText("해지 예약");
    await expect(page.getByRole("button", { name: "해지 취소" })).toBeVisible();
    await ctx.close();
  });
});
