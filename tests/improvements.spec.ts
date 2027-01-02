import { test, expect, type Page } from "@playwright/test";

test.use({ extraHTTPHeaders: { "x-forwarded-for": "10.20.30.60" } });

const uniq = Date.now().toString(36);
const PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==", "base64");

async function login(page: Page, email: string, password = "Demo1234!") {
  await page.goto("/login");
  await page.getByLabel(/이메일/).fill(email);
  await page.getByLabel(/^비밀번호/).fill(password);
  await page.getByRole("button", { name: "로그인", exact: true }).click();
  await page.waitForURL((u) => !u.pathname.endsWith("/login"));
}

test("every link in the menu, home page and footer opens a real page in both languages", async ({ page, request }) => {
  const paths = new Set<string>();
  for (const start of ["/", "/zh", "/about", "/pricing", "/services", "/samples", "/expo", "/zh/expo", "/solutions/first-time", "/business-communication"]) {
    await page.goto(start);
    // Hover each group so its sub-menu is in the page.
    const top = page.getByRole("navigation", { name: "Main" }).locator("> ul > li, > div");
    for (let i = 0; i < (await top.count()); i++) await top.nth(i).hover().catch(() => {});
    for (const h of await page.locator("a[href^='/']").evaluateAll((as) => as.map((a) => a.getAttribute("href")!))) paths.add(h.split("#")[0] || "/");
  }
  expect(paths.size).toBeGreaterThan(60);
  const bad: string[] = [];
  const list = [...paths].filter((p) => !p.startsWith("/api/docs"));
  await Promise.all(Array.from({ length: 6 }, async () => {
    for (let p = list.pop(); p; p = list.pop()) {
      const r = await request.get(p);
      if (r.status() >= 400) bad.push(`${r.status()} ${p}`);
    }
  }));
  expect(bad).toEqual([]);
});

test("customer types lead to matching services and a preset consultation", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: /자체 브랜드를 개발하려는 기업/ }).first().click();
  await expect(page).toHaveURL(/\/solutions\/own-brand/);
  await page.locator("main a[href*='/consultation?service=']").first().click();
  await expect(page.getByLabel("관심 서비스")).toHaveValue("china-oem");
});

test("company detail: demo company is never verified, unknown facts say 확인 필요, four actions", async ({ page }) => {
  await page.goto("/companies/demo-xinda-electronics");
  const main = page.locator("main");
  await expect(main.getByText("미검증").first()).toBeVisible();
  await expect(main.getByText(/기본 정보 확인|상세 조사 완료|현장 실사 완료|검증 완료/)).toHaveCount(0);
  await expect(main.getByText("확인 필요").first()).toBeVisible();
  for (const n of ["기업 조사 요청", "견적 문의", "기업 연락 대행"]) await expect(main.getByRole("link", { name: n }).first()).toBeVisible();
  await expect(main.getByRole("button", { name: "관심 기업 저장" }).first()).toBeVisible();
});

test("price pages show the agreed prices and unset terms as to be agreed", async ({ page }) => {
  await page.goto("/pricing");
  for (const t of ["99,000", "299,000", "699,000", "49,000", "149,000", "199,000", "399,000", "499,000", "250,000", "400,000"]) await expect(page.locator("main")).toContainText(t);
  await expect(page.getByText("협의 후 확정").first()).toBeVisible();
  await expect(page.getByText("별도 견적").first()).toBeVisible();
});

test("PDF documents and samples download as real PDFs", async ({ request, page }) => {
  for (const u of ["/api/docs/brochure?lang=ko", "/api/docs/brochure?lang=zh", "/api/docs/price-list?lang=ko", "/api/docs/price-list?lang=zh"]) {
    const r = await request.get(u);
    expect(r.status(), u).toBe(200);
    expect((await r.body()).subarray(0, 5).toString()).toBe("%PDF-");
  }
  expect((await request.get("/api/docs/constructor")).status()).toBe(404);
  await page.goto("/samples");
  const links = await page.locator("a[download]").evaluateAll((a) => a.map((x) => x.getAttribute("href")!));
  expect(links.length).toBe(6);
  for (const l of links) expect((await (await request.get(l)).body()).subarray(0, 5).toString()).toBe("%PDF-");
});

test.describe.serial("consultation, files, notifications and QR", () => {
  let fileUrl = "";
  test("guest sends a request with only a name and phone; wrong files are refused", async ({ page }) => {
    await page.goto("/expo");
    await page.getByLabel("담당자 이름").fill(`파일 ${uniq}`);
    await page.getByLabel(/^연락처/).fill("010-1111-2222");
    await page.locator("#attachments").setInputFiles({ name: "fake.pdf", mimeType: "application/pdf", buffer: Buffer.from("<script>alert(1)</script>") });
    await page.getByText("개인정보 수집 및 이용에 동의합니다. (필수)").click();
    await page.getByRole("button", { name: "상담 신청하기" }).click();
    await expect(page.getByText(/문서만 올릴 수 있습니다/)).toBeVisible();
    await page.locator("#attachments").setInputFiles({ name: "사진.png", mimeType: "image/png", buffer: PNG });
    await page.getByLabel("담당자 이름").fill(`파일 ${uniq}`);
    await page.getByLabel(/^연락처/).fill("010-1111-2222");
    const agree = page.locator('input[name="privacy"], input[name="agreePrivacy"], input[name="consent"]').first();
    if (!(await agree.isChecked())) await page.getByText("개인정보 수집 및 이용에 동의합니다. (필수)").click();
    await page.getByRole("button", { name: "상담 신청하기" }).click();
    await expect(page.getByTestId("ticket")).toContainText("NX-");
  });

  test("admin gets a notice without personal data and can open the private file; others cannot", async ({ page, browser }) => {
    await login(page, "admin@nexora.demo");
    await page.goto("/admin/notifications");
    const n = page.getByTestId("notification").first();
    await expect(n).toContainText("박람회");
    await expect(page.locator("main")).not.toContainText("010-1111-2222");
    await n.getByRole("link").click();
    await expect(page.locator("main")).toContainText("박람회 상담 페이지");
    fileUrl = (await page.getByTestId("attachment-link").getAttribute("href"))!;
    const r = await page.request.get(fileUrl);
    expect(r.status()).toBe(200);
    expect((await r.body()).equals(PNG)).toBe(true);
    expect(r.headers()["content-disposition"]).toContain("attachment");
    // Quote and contract progress.
    await page.getByLabel(/견적·계약 단계/).selectOption("quote_sent");
    await page.getByRole("button", { name: "저장" }).click();
    await page.waitForLoadState("networkidle");
    await page.goto("/admin/deals");
    await expect(page.getByTestId("deal-quote_sent")).toContainText(`파일 ${uniq}`);

    const guest = await browser.newContext();
    expect((await guest.request.get(fileUrl)).status()).toBe(404);
    await guest.close();
    const other = await browser.newContext({ extraHTTPHeaders: { "x-forwarded-for": "10.20.30.61" } });
    const p2 = await other.newPage();
    await login(p2, "customer@nexora.demo");
    expect((await other.request.get(fileUrl)).status()).toBe(404);
    for (const u of ["/admin/pricing", "/admin/notifications", "/admin/mode", "/admin/deals"]) {
      await p2.goto(u);
      await expect(p2).toHaveURL(/\/dashboard/);
    }
    await other.close();
  });

  test("admin makes a QR code; the QR page counts scans and requests", async ({ page }) => {
    await login(page, "admin@nexora.demo");
    await page.goto("/admin/qr");
    await page.getByLabel("이름").fill(`부스 ${uniq}`);
    await page.getByLabel(/주소 \(선택\)/).fill(`b-${uniq}`);
    await page.getByRole("button", { name: "QR코드 만들기" }).click();
    await expect(page.getByTestId("qr-item").first()).toContainText(`/qr/b-${uniq}`);
    await page.goto(`/qr/b-${uniq}`);
    await page.getByLabel("담당자 이름").fill("QR 방문자");
    await page.getByLabel(/^연락처/).fill("010-3333-4444");
    await page.getByText("개인정보 수집 및 이용에 동의합니다. (필수)").click();
    await page.getByRole("button", { name: "상담 신청하기" }).click();
    await expect(page.getByTestId("ticket")).toContainText("NX-");
    await page.goto("/admin/qr");
    await expect(page.getByTestId("qr-item").first()).toContainText("상담 1건");
  });
});

test.describe.serial("prices, about, notices, staff limits", () => {
  test("a price change reaches every page; staff cannot change prices", async ({ page, browser }) => {
    await login(page, "admin@nexora.demo");
    const set = async (v: string) => {
      await page.goto("/admin/pricing");
      const f = page.getByTestId("price-basic_investigation");
      await f.getByLabel("금액 (원)").fill(v);
      await f.getByRole("button", { name: "저장" }).click();
      await expect(page.getByRole("status")).toContainText("저장");
    };
    await set("51,000");
    for (const u of ["/pricing", "/rates", "/company-investigation"]) {
      await page.goto(u);
      await expect(page.locator("main")).toContainText("51,000");
    }
    await set("49,000");
    const ctx = await browser.newContext({ extraHTTPHeaders: { "x-forwarded-for": "10.20.30.62" } });
    const p2 = await ctx.newPage();
    await login(p2, "staff@nexora.demo");
    await p2.goto("/admin/pricing");
    await expect(p2.getByTestId("pricing-locked")).toBeVisible();
    await expect(p2.getByTestId("price-basic_investigation").getByRole("button")).toHaveCount(0);
    await p2.goto("/admin/mode");
    await expect(p2.getByTestId("switch-mode")).toHaveCount(0);
    await ctx.close();
  });

  test("notice and CEO profile appear on the site once registered", async ({ page }) => {
    await page.goto("/about/ceo");
    await expect(page.locator("main")).not.toContainText(`대표 ${uniq}`);
    await login(page, "admin@nexora.demo");
    await page.goto("/admin/notices");
    const f = page.getByTestId("notice-form");
    await f.getByLabel("제목 (한국어)").fill(`공지 ${uniq}`);
    await f.getByLabel("내용 (한국어)").fill("내용입니다.");
    await f.getByLabel("사이트에 공개").check();
    await f.getByRole("button", { name: "등록" }).click();
    await page.waitForURL(/saved=1/);
    await page.goto("/notices");
    await page.getByRole("link", { name: new RegExp(`공지 ${uniq}`) }).click();
    await expect(page.getByRole("heading", { level: 1 })).toContainText(`공지 ${uniq}`);
    await page.goto("/admin/about");
    const ceo = page.getByTestId("about-ceo");
    await ceo.getByLabel("이름 (한국어)").fill(`대표 ${uniq}`);
    await ceo.getByRole("button", { name: "대표자 소개 저장" }).click();
    await expect(page.getByRole("status")).toBeVisible();
    await page.goto("/about/ceo");
    await expect(page.locator("main")).toContainText(`대표 ${uniq}`);
  });

  test("contact channels show only when registered", async ({ page }) => {
    await page.goto("/consultation");
    await expect(page.getByText("카카오톡으로 상담하기")).toHaveCount(0);
    await login(page, "admin@nexora.demo");
    await page.goto("/admin/settings");
    await page.getByLabel("카카오톡 채널 주소").fill("javascript:alert(1)");
    await page.getByRole("button", { name: "저장" }).first().click();
    await page.waitForLoadState("networkidle");
    await page.goto("/consultation");
    await expect(page.getByText("카카오톡으로 상담하기")).toHaveCount(0);
    await page.goto("/admin/settings");
    await page.getByLabel("카카오톡 채널 주소").fill("https://pf.kakao.com/_example");
    await page.getByRole("button", { name: "저장" }).first().click();
    await page.waitForLoadState("networkidle");
    await page.goto("/consultation");
    await expect(page.getByText("카카오톡으로 상담하기").first()).toBeVisible();
    await page.goto("/admin/settings");
    await page.getByLabel("카카오톡 채널 주소").fill("");
    await page.getByRole("button", { name: "저장" }).first().click();
    await page.waitForLoadState("networkidle");
  });
});
