import { test, expect, type Page } from "@playwright/test";

// Own IP bucket so these logins do not count against the other specs' login rate limit.
test.use({ extraHTTPHeaders: { "x-forwarded-for": "10.20.30.41" } });

const ADMIN = { email: "admin@nexora.demo", password: "Demo1234!" };
const CUSTOMER = { email: "customer@nexora.demo", password: "Demo1234!" };
const uniq = Date.now().toString(36);
// 1×1 PNG
const PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==", "base64");

async function login(page: Page, email: string, password: string) {
  await page.goto("/login");
  await page.getByLabel(/이메일/).fill(email);
  await page.getByLabel(/^비밀번호/).fill(password);
  await page.getByRole("button", { name: "로그인", exact: true }).click();
  await page.waitForURL((u) => !u.pathname.endsWith("/login"));
}

test.describe.serial("Admin site editor (CMS)", () => {
  test("guests and normal members cannot open the site editor", async ({ page }) => {
    await page.goto("/admin/site");
    await expect(page).toHaveURL(/\/login/);
    await login(page, CUSTOMER.email, CUSTOMER.password);
    await page.goto("/admin/site/banners");
    await expect(page).toHaveURL(/\/dashboard\?forbidden=1/);
    await expect(page.getByTestId("cms-tab")).toHaveCount(0);
    // The public media endpoint is read-only.
    const res = await page.request.post("/api/media/00000000-0000-0000-0000-000000000000.png", { data: "x" });
    expect(res.status()).toBe(405);
  });

  test("admin uploads images; non-images are rejected by content, not by name", async ({ page }) => {
    await login(page, ADMIN.email, ADMIN.password);
    await page.goto("/admin/site/media");
    const before = await page.getByTestId("media-item").count();
    await page.getByTestId("media-upload").setInputFiles([
      { name: `e2e-${uniq}.png`, mimeType: "image/png", buffer: PNG },
      { name: "fake.png", mimeType: "image/png", buffer: Buffer.from("<svg onload=alert(1)>") },
    ]);
    await expect(page.getByRole("status").getByText(`✓ e2e-${uniq}.png`)).toBeVisible();
    await expect(page.getByRole("status").getByText(/✕ fake\.png/)).toBeVisible();
    await expect(page.getByTestId("media-item")).toHaveCount(before + 1);
    const src = await page.getByTestId("media-item").first().locator("img").getAttribute("src");
    const img = await page.request.get(src!);
    expect(img.headers()["content-type"]).toBe("image/png");
  });

  test("admin edits a hero slide and its buttons; the home page shows it", async ({ page }) => {
    await login(page, ADMIN.email, ADMIN.password);
    await page.goto("/admin/site");
    const slide = page.getByTestId("slide-card").first();
    await slide.getByTestId("title2-ko").fill(`**E2E ${uniq}** 슬라이드`);
    await slide.getByTestId("button-add").click();
    const row = slide.getByTestId("button-row").last();
    await row.getByTestId("button-label-ko").fill(`버튼 ${uniq}`);
    await row.getByTestId("button-href").fill("/pricing");
    await slide.getByTestId("save-slide").click();
    await expect(page.getByTestId("cms-saved")).toBeVisible();

    await page.goto("/");
    const hero = page.getByTestId("home-hero");
    await expect(hero.getByText(`E2E ${uniq}`)).toBeVisible();
    await expect(hero.getByRole("link", { name: `버튼 ${uniq}` })).toHaveAttribute("href", "/pricing");
  });

  test("unsafe links are refused on the server", async ({ page }) => {
    await login(page, ADMIN.email, ADMIN.password);
    await page.goto("/admin/site/buttons");
    const editor = page.getByTestId("contact-buttons-editor");
    await editor.getByTestId("button-href").first().fill("javascript:alert(1)");
    await page.getByTestId("save-contact-buttons").click();
    await expect(page.getByTestId("cms-error")).toContainText("링크는");
    await page.goto("/");
    await expect(page.locator('a[href^="javascript:"]')).toHaveCount(0);
  });

  test("admin publishes an ad banner, then switches it off", async ({ page, browser }) => {
    await login(page, ADMIN.email, ADMIN.password);
    await page.goto("/admin/site/banners/new");
    const f = page.getByTestId("banner-form");
    await f.getByTestId("banner-name").fill(`E2E 배너 ${uniq}`);
    await f.getByTestId("upload-image").setInputFiles({ name: "banner.png", mimeType: "image/png", buffer: PNG });
    await expect(f.getByTestId("image-picker-image").locator("img")).toHaveAttribute("src", /\/api\/media\//);
    await f.getByTestId("alt-ko").fill(`E2E 광고 ${uniq}`);
    await f.getByTestId("banner-href").fill("/consultation");
    await f.getByTestId("save-banner").click();
    await expect(page).toHaveURL(/\/admin\/site\/banners\?saved=1/);

    const guest = await browser.newPage();
    await guest.goto("/");
    const ad = guest.getByTestId("ad-slot-home_top").getByTestId("ad-banner");
    await expect(ad).toHaveCount(1);
    await expect(ad.getByRole("img", { name: `E2E 광고 ${uniq}` })).toBeVisible();
    await expect(ad).toContainText("AD");

    await Promise.all([
      page.waitForResponse((r) => r.request().method() === "POST"),
      page.getByTestId("banner-row").filter({ hasText: `E2E 배너 ${uniq}` }).getByTestId("banner-toggle").click(),
    ]);
    await guest.reload();
    await expect(guest.getByTestId("ad-slot-home_top")).toHaveCount(0);
    await guest.close();

    // Clean up: delete the banner.
    await page.getByTestId("banner-row").filter({ hasText: `E2E 배너 ${uniq}` }).getByTestId("row-delete").click();
    await expect(page.getByTestId("banner-row").filter({ hasText: `E2E 배너 ${uniq}` })).toHaveCount(0);
  });

  test("admin hides a section and changes the theme color", async ({ page }) => {
    await login(page, ADMIN.email, ADMIN.password);
    await page.goto("/admin/site/sections");
    const faq = page.getByTestId("section-form-faq");
    await faq.getByTestId("section-visible-faq").uncheck();
    await faq.getByRole("button", { name: "저장" }).click();
    await expect(page.getByTestId("cms-saved")).toBeVisible();
    await page.getByTestId("theme-form").getByLabel("포인트 색상 (버튼·강조) 코드").fill("#2f80ed");
    // The "saved" note from the first form is still on screen, so wait for this save itself.
    await Promise.all([page.waitForResponse((r) => r.request().method() === "POST"), page.getByTestId("save-theme").click()]);
    await expect(page.getByTestId("cms-saved")).toBeVisible();

    await page.goto("/");
    await expect(page.locator('[data-section="faq"]')).toHaveCount(0);
    await expect(page.locator('[data-section="services"]')).toHaveCount(1);
    expect(await page.locator('style[data-testid="theme-override"]').textContent()).toContain("--c-gold:47 128 237");
  });

  test("used images cannot be deleted; reset restores the defaults", async ({ page }) => {
    await login(page, ADMIN.email, ADMIN.password);
    // Put an uploaded image on an industry card, then try to delete it.
    await page.goto("/admin/site/images");
    const slot = page.getByTestId("slot-industry-electronics");
    await slot.getByTestId("upload-image").setInputFiles({ name: "slot.png", mimeType: "image/png", buffer: PNG });
    await expect(slot.locator("img").first()).toHaveAttribute("src", /\/api\/media\//);
    const url = await slot.locator("img").first().getAttribute("src");
    await slot.getByRole("button", { name: "저장" }).click();
    await page.waitForURL(/saved=1/);
    await page.goto("/admin/site/media");
    await page.getByTestId("media-item").filter({ has: page.locator(`img[src="${url}"]`) }).getByTestId("media-delete").click();
    await expect(page.getByTestId("cms-error")).toContainText("사용 중");

    // Reset everything this spec changed.
    await page.goto("/admin/site/images");
    await page.getByRole("button", { name: "모든 사진을 기본값으로 되돌리기" }).click();
    await page.goto("/admin/site");
    await page.getByRole("button", { name: "히어로 전체를 기본값으로 되돌리기" }).click();
    await page.goto("/admin/site/sections");
    await page.getByRole("button", { name: "섹션 설정을 기본값으로 되돌리기" }).click();
    await page.getByRole("button", { name: /기본 색상/ }).click();
    await page.goto("/admin/site/buttons");
    await page.getByRole("button", { name: "버튼·카드를 기본값으로 되돌리기" }).click();
    await expect(page.getByTestId("cms-saved")).toBeVisible();

    await page.goto("/");
    await expect(page.locator('style[data-testid="theme-override"]')).toHaveCount(0);
    await expect(page.locator('[data-section="faq"]')).toHaveCount(1);
    await expect(page.getByTestId("home-hero").getByText("넥소라").first()).toBeVisible();
  });
});
