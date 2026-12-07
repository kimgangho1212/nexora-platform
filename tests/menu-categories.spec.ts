import { test, expect, type Page } from "@playwright/test";

// Own IP bucket for the login rate limit.
test.use({ extraHTTPHeaders: { "x-forwarded-for": "10.20.30.41" } });

const uniq = Date.now().toString(36);

async function loginAdmin(page: Page) {
  await page.goto("/login");
  await page.getByLabel(/이메일/).fill("admin@nexora.demo");
  await page.getByLabel(/^비밀번호/).fill("Demo1234!");
  await page.getByRole("button", { name: "로그인", exact: true }).click();
  await page.waitForURL((u) => !u.pathname.endsWith("/login"));
}

test("new industries and the trade-show menu are on the site", async ({ page }) => {
  await page.goto("/");
  for (const name of ["인테리어 오브제·소품", "조명·전등", "액세서리·패션잡화", "반려동물(펫)용품"]) {
    await expect(page.getByRole("link", { name, exact: true }).first()).toBeVisible();
  }
  const nav = page.getByRole("navigation", { name: "Main" });
  await expect(nav.getByRole("link", { name: "전시회 정보" })).toBeVisible();
  await expect(nav.getByRole("link", { name: "도매업체" })).toBeVisible();
});

test("wholesalers have their own page and are left out of the main search", async ({ page }) => {
  await page.goto("/wholesale");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("중국 도매업체");
  const cards = page.locator("article, [data-testid=company-card]");
  await expect(page.getByText("하이신다 도매").first()).toBeVisible();
  await page.goto("/companies?q=하이신다");
  await expect(page.getByText("하이신다 도매")).toHaveCount(0);
  await expect(page.getByRole("link", { name: /도매업체.*따로/ })).toBeVisible();
  void cards;
});

test.describe.serial("admin site structure", () => {
  test("admin adds and deletes a menu button and a category", async ({ page }) => {
    page.on("dialog", (d) => d.accept());
    await loginAdmin(page);
    await page.goto("/admin/structure");

    const navAdd = page.getByTestId("nav-add");
    await navAdd.getByLabel(/이름 \(한국어\)/).fill(`E2E메뉴${uniq}`);
    await navAdd.getByLabel(/연결 주소/).fill("/about");
    await navAdd.getByRole("button", { name: "메뉴 추가" }).click();
    await page.goto("/");
    await expect(page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: `E2E메뉴${uniq}` })).toBeVisible();

    await page.goto("/admin/structure");
    const catAdd = page.getByTestId("cat-add");
    await catAdd.getByLabel(/이름 \(한국어\)/).fill(`E2E업종${uniq}`);
    await catAdd.getByRole("button", { name: "카테고리 추가" }).click();
    await page.goto("/");
    await expect(page.getByRole("link", { name: `E2E업종${uniq}` })).toBeVisible();

    // categories in use cannot be deleted
    await page.goto("/admin/structure");
    await expect(page.getByTestId("cat-delete-beauty")).toBeDisabled();

    // delete both again
    const navRow = page.getByTestId("nav-row").filter({ has: page.locator(`input[value="E2E메뉴${uniq}"]`) });
    await navRow.getByRole("button", { name: "삭제" }).click();
    await expect(page.locator(`input[value="E2E메뉴${uniq}"]`)).toHaveCount(0);
    const catRow = page.getByTestId("cat-row").filter({ has: page.locator(`input[value="E2E업종${uniq}"]`) });
    await catRow.getByRole("button", { name: "삭제" }).click();
    await expect(page.locator(`input[value="E2E업종${uniq}"]`)).toHaveCount(0);
    await page.goto("/");
    await expect(page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: `E2E메뉴${uniq}` })).toHaveCount(0);
  });
});
