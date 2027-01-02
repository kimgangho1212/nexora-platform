import { test, expect, type Page } from "@playwright/test";

const ADMIN = { email: "admin@nexora.demo", password: "Demo1234!" };
const uniq = Date.now().toString(36);
const USER = { email: `e2e-${uniq}@example.com`, password: "Test1234!", name: "E2E 테스터" };

async function login(page: Page, email: string, password: string) {
  await page.goto("/login");
  await page.getByLabel(/이메일/).fill(email);
  await page.getByLabel(/^비밀번호/).fill(password);
  await page.getByRole("button", { name: "로그인", exact: true }).click();
  await page.waitForURL((u) => !u.pathname.endsWith("/login"));
}

test.describe.serial("NEXORA core scenarios", () => {
  test("1-2. guest searches companies and opens a detail page", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("귀사의 중국 비즈니스");
    await page.getByLabel("기업명, 제품명, 업종, 지역을 검색하세요.").fill("전자");
    await page.getByRole("search").getByRole("button").click();
    await expect(page).toHaveURL(/\/companies\?q=/);
    await expect(page.getByTestId("result-count")).not.toContainText(" 0건");
    await page.getByRole("link", { name: "상세보기" }).first().click();
    await expect(page).toHaveURL(/\/companies\/demo-/);
    await expect(page.getByText("통일사회신용코드").first()).toBeVisible();
    await expect(page.getByText("확인 필요").first()).toBeVisible();
    await expect(page.getByText("DEMO").first()).toBeVisible();
  });

  test("filters + empty state offers custom discovery", async ({ page }) => {
    await page.goto("/companies?category=beauty");
    await expect(page.getByTestId("result-count")).toContainText("건");
    await page.goto("/companies?q=zzzz-no-such-company");
    await expect(page.getByText("찾으시는 기업을 대신 발굴해 드립니다.")).toBeVisible();
    await expect(page.getByRole("link", { name: "맞춤 기업 발굴 신청" })).toHaveAttribute("href", /custom-discovery/);
  });

  test("3-4. sign up, log in, save a favorite company", async ({ page }) => {
    await page.goto("/signup");
    await page.getByLabel("이메일").fill(USER.email);
    await page.getByLabel("이름").fill(USER.name);
    await page.getByLabel(/^비밀번호/).first().fill(USER.password);
    await page.getByLabel("비밀번호 확인").fill(USER.password);
    await page.getByLabel("연락처").fill("010-1234-5678");
    await page.getByText("이용약관에 동의합니다").click();
    await page.getByText("개인정보 수집 및 이용에 동의합니다").click();
    await page.getByRole("button", { name: "가입하기" }).click();
    await expect(page).toHaveURL(/\/dashboard/);
    await expect(page.getByRole("heading", { name: `${USER.name}님, 안녕하세요.` })).toBeVisible();

    await page.goto("/companies/demo-jingyi-mold");
    await page.getByRole("button", { name: "관심 기업 저장" }).first().click();
    await expect(page.getByRole("button", { name: "관심 해제" }).first()).toBeVisible();
    await page.goto("/dashboard#favorites");
    await expect(page.locator("#favorites")).toContainText("징이 몰드");
  });

  test("5. customer requests a company investigation and gets a ticket", async ({ page }) => {
    await login(page, USER.email, USER.password);
    await page.goto("/companies/demo-xinda-electronics");
    await page.getByRole("link", { name: "기업 조사 요청" }).first().click();
    await expect(page.getByLabel("관심 서비스")).toHaveValue("company-investigation");
    await page.getByLabel("상세 요청사항").fill("E2E 테스트: 이 기업의 등록 정보와 위험요소 조사를 원합니다.");
    await page.getByText("개인정보 수집 및 이용에 동의합니다. (필수)").click();
    await page.getByRole("button", { name: "상담 신청하기" }).click();
    await expect(page.getByTestId("ticket")).toContainText("NX-");
    await page.goto("/dashboard");
    await expect(page.getByTestId("my-consultation").first()).toContainText("상담 접수");
  });

  test("consultation validation errors show next to fields", async ({ page }) => {
    await page.goto("/consultation");
    await page.getByRole("button", { name: "상담 신청하기" }).click();
    await expect(page.getByText("필수 입력 항목입니다.").first()).toBeVisible();
    await expect(page.getByText("동의가 필요합니다.")).toBeVisible();
  });

  test("6 & 10. admin sees the request and changes its status; customer sees the update", async ({ page, browser }) => {
    await login(page, ADMIN.email, ADMIN.password);
    await expect(page).toHaveURL(/\/admin/);
    await page.goto("/admin/consultations");
    await expect(page.locator("body")).not.toContainText("NX-DEMO"); // no sample consultations
    await page.goto("/admin/consultations?q=E2E");
    await page.locator("tbody a").first().click();
    await page.getByLabel("진행 상태").selectOption("reviewing");
    await page.getByLabel("담당자").fill("E2E 매니저");
    await page.getByRole("button", { name: "저장" }).click();
    await expect(page.getByText("상태 변경 이력")).toBeVisible();
    await expect(page.locator("ol").last()).toContainText("요구사항 확인");
    // Admin shortcuts on the public site: header button, footer link, My Page banner.
    await page.goto("/");
    await expect(page.getByTestId("header-admin")).toBeVisible();
    await expect(page.getByTestId("footer-admin")).toHaveCount(1);
    await page.goto("/dashboard");
    await page.getByTestId("admin-banner").getByRole("link", { name: "관리자 페이지로 이동" }).click();
    await expect(page).toHaveURL(/\/admin$/);

    const ctx = await browser.newContext();
    const p2 = await ctx.newPage();
    await login(p2, USER.email, USER.password);
    await p2.goto("/dashboard");
    await expect(p2.getByTestId("my-consultation").first()).toContainText("요구사항 확인");
    await expect(p2.locator("body")).not.toContainText("내부 메모");
    await ctx.close();
  });

  test("17. regular member cannot open admin pages or export", async ({ page }) => {
    await login(page, USER.email, USER.password);
    await page.goto("/admin");
    await expect(page).toHaveURL(/\/dashboard/);
    await expect(page.getByTestId("header-admin")).toHaveCount(0);
    await expect(page.getByTestId("footer-admin")).toHaveCount(0);
    await expect(page.getByTestId("admin-banner")).toHaveCount(0);
    const res = await page.request.get("/api/admin/companies/export");
    expect(res.status()).toBe(403);
  });

  test("16. a member never sees another member's consultations", async ({ page }) => {
    await login(page, "customer@nexora.demo", "Demo1234!");
    await page.goto("/dashboard");
    await expect(page.locator("#consultations")).not.toContainText("E2E 테스트");
  });

  test("signup cannot escalate to admin via forged role", async ({ page }) => {
    await page.goto("/signup");
    await page.evaluate(() => {
      const r = document.querySelector<HTMLInputElement>('input[name="role"][value="individual"]');
      if (r) r.value = "admin";
    });
    await page.getByLabel("이메일").fill(`evil-${uniq}@example.com`);
    await page.getByLabel("이름").fill("evil");
    await page.getByLabel(/^비밀번호/).first().fill("Test1234!");
    await page.getByLabel("비밀번호 확인").fill("Test1234!");
    await page.getByLabel("연락처").fill("010-0000-0000");
    await page.getByText("이용약관에 동의합니다").click();
    await page.getByText("개인정보 수집 및 이용에 동의합니다").click();
    await page.getByRole("button", { name: "가입하기" }).click();
    await expect(page).toHaveURL(/\/signup/);
    await page.goto("/admin");
    await expect(page).toHaveURL(/\/login/);
  });

  test("admin CSV import: preview, duplicate check, results", async ({ page }) => {
    await login(page, ADMIN.email, ADMIN.password);
    await page.goto("/admin/companies/upload");
    const csv = [
      "nameKo,nameZh,region,category,type,source",
      `E2E 샘플,E2E样品${uniq},guangdong,household,manufacturer,DEMO e2e`,
      "중복,恒远日用品,zhejiang,household,manufacturer,DEMO e2e",
      "오류,,nowhere,household,manufacturer,DEMO e2e",
    ].join("\n");
    await page.locator('input[type="file"]').setInputFiles({ name: "t.csv", mimeType: "text/csv", buffer: Buffer.from(csv) });
    await expect(page.getByText("미리보기")).toBeVisible();
    await page.getByRole("button", { name: /중복 확인 후/ }).click();
    const r = page.getByTestId("import-results");
    await expect(r).toContainText("성공 1");
    await expect(r).toContainText("중복 1");
    await expect(r).toContainText("실패 1");
  });

  test("admin deletes several companies at once with checkboxes", async ({ page }) => {
    await login(page, ADMIN.email, ADMIN.password);
    await page.goto("/admin/companies/upload");
    const tag = `批量${uniq}`;
    const csv = ["nameKo,nameZh,region,category,type,source", `일괄A,${tag}A,guangdong,household,manufacturer,DEMO e2e`, `일괄B,${tag}B,guangdong,household,manufacturer,DEMO e2e`].join("\n");
    await page.locator('input[type="file"]').setInputFiles({ name: "b.csv", mimeType: "text/csv", buffer: Buffer.from(csv) });
    await page.getByRole("button", { name: /중복 확인 후/ }).click();
    await expect(page.getByTestId("import-results")).toContainText("성공 2");

    await page.goto(`/admin/companies?q=${encodeURIComponent(tag)}`);
    await expect(page.getByTestId("row-select")).toHaveCount(2);
    await expect(page.getByTestId("bulk-delete")).toBeDisabled();
    await page.getByTestId("row-select").first().check();
    await expect(page.getByTestId("selected-count")).toHaveText("1곳 선택됨");
    await page.getByTestId("select-all").check();
    await expect(page.getByTestId("selected-count")).toHaveText("2곳 선택됨");
    page.once("dialog", (d) => d.accept());
    await page.getByTestId("bulk-delete").click();
    await expect(page.getByTestId("row-select")).toHaveCount(0);
    await page.goto(`/admin/companies?q=${encodeURIComponent(tag)}`);
    await expect(page.getByTestId("row-select")).toHaveCount(0);
  });

  test("14. language switch to Chinese keeps the page and persists", async ({ page }) => {
    await page.goto("/companies");
    await page.getByRole("button", { name: "中文" }).first().click();
    await expect(page).toHaveURL(/\/zh\/companies/);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("中国企业搜索");
    await page.goto("/");
    await expect(page).toHaveURL(/\/zh/);
    await expect(page.getByRole("heading", { level: 1 })).toContainText("您的中国业务");
    await page.getByRole("button", { name: "한국어" }).first().click();
    await expect(page.getByRole("heading", { level: 1 })).toContainText("귀사의 중국 비즈니스");
  });

  test("SEO landing pages have unique titles, canonical and hreflang", async ({ page }) => {
    const titles = new Set<string>();
    for (const slug of ["china-factory", "china-oem", "china-odm", "china-sourcing", "china-trade", "china-mold", "company-investigation", "import-agency", "trading-company", "oem", "odm"]) {
      await page.goto(`/${slug}`);
      const title = await page.title();
      titles.add(title);
      await expect(page.locator("h1")).toHaveCount(1);
      await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", new RegExp(`/${slug}$`));
      await expect(page.locator('link[hreflang="zh-CN"]')).toHaveAttribute("href", new RegExp(`/zh/${slug}$`));
      await expect(page.locator('script[type="application/ld+json"]').first()).toBeAttached();
    }
    expect(titles.size).toBe(11);
  });

  test("private pages are noindex", async ({ page }) => {
    await page.goto("/login");
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
    // A single category page is a real landing page and is indexed; filter combinations are not.
    await page.goto("/companies?category=beauty&region=guangdong");
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
  });
});

test("desktop 1280px: no horizontal overflow on key pages", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  for (const path of ["/", "/companies", "/consultation", "/zh", "/zh/companies"]) {
    await page.goto(path);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow, path).toBeLessThanOrEqual(0);
  }
});

test("home hero slider and news carousel work", async ({ page }) => {
  await page.goto("/");
  const hero = page.getByTestId("home-hero");
  await expect(hero.getByRole("heading", { level: 1 })).toContainText("넥소라가 함께합니다");
  await expect(hero.getByText("01", { exact: true })).toBeVisible();
  await page.getByTestId("hero-pause").click();
  await page.getByTestId("hero-next").click();
  await expect(hero.getByText("02", { exact: true })).toBeVisible();
  await expect(hero.getByRole("link", { name: "OEM·ODM 알아보기" })).toBeVisible();
  await expect(page.getByTestId("industry-showcase").getByRole("link")).toHaveCount(5);
  const track = page.getByTestId("news-track");
  await track.scrollIntoViewIfNeeded();
  const before = await track.evaluate((el) => el.scrollLeft);
  await page.getByTestId("news-next").click();
  await expect.poll(() => track.evaluate((el) => el.scrollLeft)).toBeGreaterThan(before);
});
