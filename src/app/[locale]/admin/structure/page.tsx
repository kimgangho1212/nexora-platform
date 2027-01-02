import { setRequestLocale } from "next-intl/server";
import { Eye, EyeOff, Plus, RotateCcw } from "lucide-react";
import { db, ready } from "@/lib/demo/store";
import { allCategories } from "@/lib/repo";
import { Icon, ICON_NAMES } from "@/components/Icon";
import { ConfirmSubmit } from "@/components/admin/ConfirmSubmit";
import { deleteCategory, deleteNavItem, resetNavItems, saveCategory, saveNavItem } from "@/app/actions/admin";

export const dynamic = "force-dynamic";

const inp = "input min-h-[38px] py-1.5 text-sm";

/** Admin: add, edit, hide and delete industry categories and the top menu buttons. */
export default async function AdminSitePage({ params }: { params: Promise<{ locale: string }> }) {
  await ready();
  const { locale } = await params;
  setRequestLocale(locale);
  const cats = allCategories();
  const used = new Map<string, number>();
  for (const c of db().companies) used.set(c.categorySlug, (used.get(c.categorySlug) ?? 0) + 1);
  const nav = [...db().navItems].sort((a, b) => a.order - b.order);
  const iconSelect = (value: string) => (
    <select name="icon" defaultValue={value} className={inp} aria-label="아이콘">
      {ICON_NAMES.map((n) => <option key={n} value={n}>{n}</option>)}
    </select>
  );

  return (
    <div className="grid gap-8">
      <div>
        <h1 className="text-2xl font-extrabold">메뉴·업종 관리</h1>
        <p className="mt-1 text-sm text-ink-muted">상단 메뉴 버튼과 산업 카테고리를 추가, 수정, 숨김, 삭제합니다. 저장하면 사이트에 바로 반영됩니다.</p>
      </div>

      {/* TOP MENU */}
      <section className="card p-6" data-testid="admin-nav">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-bold">상단 메뉴 버튼 ({nav.length})</h2>
          <form action={resetNavItems}><button className="btn-outline btn-sm" type="submit"><RotateCcw className="h-4 w-4" aria-hidden />기본 메뉴로 되돌리기</button></form>
        </div>
        <div className="grid gap-2">
          <div className="hidden grid-cols-[70px_1fr_1fr_1.2fr_90px_60px_auto_auto] gap-2 px-1 text-xs font-semibold text-ink-subtle md:grid">
            <span>순서</span><span>이름 (한국어)</span><span>이름 (中文)</span><span>연결 주소</span><span>업종 드롭다운</span><span>숨김</span><span /><span />
          </div>
          {nav.map((n) => (
            <div key={n.id} data-testid="nav-row" className={`grid items-center gap-2 rounded-lg border border-line p-2 md:grid-cols-[70px_1fr_1fr_1.2fr_90px_60px_auto_auto] ${n.hidden ? "bg-surface opacity-70" : ""}`}>
              <form id={`nav-${n.id}`} action={saveNavItem} className="contents">
                <input type="hidden" name="id" value={n.id} />
                <input name="order" type="number" defaultValue={n.order} className={inp} aria-label="순서" />
                <input name="labelKo" defaultValue={n.label.ko} className={inp} aria-label="이름 (한국어)" required maxLength={30} />
                <input name="labelZh" defaultValue={n.label.zh} className={inp} aria-label="이름 (中文)" maxLength={30} />
                <input name="href" defaultValue={n.href} className={inp} aria-label="연결 주소" required pattern="/.*" />
                <label className="flex items-center gap-1.5 text-sm" title="켜면 이 메뉴 아래에 업종(카테고리) 목록이 펼쳐집니다">
                  <input type="checkbox" name="dropdown" defaultChecked={!!n.dropdown} aria-label="업종 드롭다운" /><span className="md:hidden">업종 드롭다운</span>
                </label>
                <label className="flex items-center gap-1.5 text-sm">
                  <input type="checkbox" name="hidden" defaultChecked={n.hidden} />{n.hidden ? <EyeOff className="h-4 w-4" aria-hidden /> : <Eye className="h-4 w-4" aria-hidden />}
                </label>
                <button type="submit" className="btn-navy btn-sm">저장</button>
                <details className="order-last md:col-span-full">
                  <summary className="cursor-pointer px-1 text-xs font-semibold text-gold-dark">하위 메뉴 {n.children?.length ?? 0}개 수정</summary>
                  <label className="mt-2 grid gap-1 text-xs text-ink-muted">한 줄에 하나씩 &ldquo;한국어 이름 | 중국어 이름 | /주소&rdquo; 순서로 적어 주세요.
                    <textarea name="children" rows={Math.max(3, (n.children?.length ?? 0) + 1)} defaultValue={n.children?.map((c) => `${c.label.ko} | ${c.label.zh} | ${c.href}`).join("\n")} className="input py-2 font-mono text-xs" data-testid={`nav-children-${n.id}`} />
                  </label>
                </details>
              </form>
              <form action={deleteNavItem}>
                <input type="hidden" name="id" value={n.id} />
                <ConfirmSubmit message={`'${n.label.ko}' 메뉴 버튼을 삭제할까요?`} testId={`nav-delete-${n.id}`} />
              </form>
            </div>
          ))}
        </div>
        <form action={saveNavItem} className="mt-5 grid items-end gap-2 border-t border-line pt-5 md:grid-cols-[70px_1fr_1fr_1.2fr_auto]" data-testid="nav-add">
          <label className="grid gap-1 text-xs font-semibold text-ink-muted">순서<input name="order" type="number" className={inp} placeholder="자동" /></label>
          <label className="grid gap-1 text-xs font-semibold text-ink-muted">이름 (한국어) *<input name="labelKo" className={inp} required maxLength={30} /></label>
          <label className="grid gap-1 text-xs font-semibold text-ink-muted">이름 (中文)<input name="labelZh" className={inp} maxLength={30} /></label>
          <label className="grid gap-1 text-xs font-semibold text-ink-muted">연결 주소 * (예: /exhibitions)<input name="href" className={inp} required pattern="/.*" placeholder="/" /></label>
          <button type="submit" className="btn-gold btn-sm"><Plus className="h-4 w-4" aria-hidden />메뉴 추가</button>
        </form>
        <p className="mt-3 text-xs text-ink-subtle">연결 주소는 사이트 안의 주소만 쓸 수 있습니다 (/로 시작). 메뉴가 많으면 작은 화면에서는 오른쪽 위 메뉴(≡) 안으로 들어갑니다.</p>
      </section>

      {/* CATEGORIES */}
      <section className="card p-6" data-testid="admin-categories">
        <h2 className="mb-4 font-bold">산업 카테고리 ({cats.length})</h2>
        <div className="grid gap-2">
          <div className="hidden grid-cols-[36px_70px_1fr_1fr_150px_70px_auto_auto] gap-2 px-1 text-xs font-semibold text-ink-subtle md:grid">
            <span /><span>순서</span><span>이름 (한국어)</span><span>이름 (中文)</span><span>아이콘</span><span>숨김</span><span /><span />
          </div>
          {cats.map((c) => {
            const n = used.get(c.slug) ?? 0;
            const locked = n > 0 || c.slug === "other";
            return (
              <div key={c.slug} data-testid="cat-row" className={`grid items-center gap-2 rounded-lg border border-line p-2 md:grid-cols-[36px_70px_1fr_1fr_150px_70px_auto_auto] ${c.hidden ? "bg-surface opacity-70" : ""}`}>
                <span className="grid h-9 w-9 place-items-center rounded-full bg-gold-soft text-gold-dark"><Icon name={c.icon} className="h-4 w-4" /></span>
                <form action={saveCategory} className="contents">
                  <input type="hidden" name="original" value={c.slug} />
                  <input name="order" type="number" defaultValue={c.order} className={inp} aria-label="순서" />
                  <input name="nameKo" defaultValue={c.name.ko} className={inp} aria-label="이름 (한국어)" required maxLength={60} />
                  <input name="nameZh" defaultValue={c.name.zh} className={inp} aria-label="이름 (中文)" maxLength={60} />
                  {iconSelect(c.icon)}
                  <label className="flex items-center gap-1.5 text-sm"><input type="checkbox" name="hidden" defaultChecked={!!c.hidden} />{c.hidden ? <EyeOff className="h-4 w-4" aria-hidden /> : <Eye className="h-4 w-4" aria-hidden />}</label>
                  <button type="submit" className="btn-navy btn-sm">저장</button>
                  <details className="order-last md:col-span-full">
                    <summary className="cursor-pointer px-1 text-xs font-semibold text-gold-dark">
                      카테고리 페이지 설명·주요 품목 {c.desc ? "" : "(비어 있음)"} · {(c.group ?? "product") === "service" ? "서비스 업종" : "제품 업종"}
                    </summary>
                    <div className="mt-2 grid gap-2 md:grid-cols-2">
                      <label className="grid gap-1 text-xs font-semibold text-ink-muted md:col-span-2">구분
                        <select name="group" defaultValue={c.group ?? "product"} className={inp}>
                          <option value="product">제품 업종 (생산공장·도매업체 드롭다운에 표시)</option>
                          <option value="service">서비스 업종 (물류·교육 등, 드롭다운에서 제외)</option>
                        </select>
                      </label>
                      <label className="grid gap-1 text-xs font-semibold text-ink-muted">설명 (한국어)<textarea name="descKo" defaultValue={c.desc?.ko ?? ""} rows={2} maxLength={300} className="input text-sm" /></label>
                      <label className="grid gap-1 text-xs font-semibold text-ink-muted">설명 (中文)<textarea name="descZh" defaultValue={c.desc?.zh ?? ""} rows={2} maxLength={300} className="input text-sm" /></label>
                      <label className="grid gap-1 text-xs font-semibold text-ink-muted">주요 품목 (한국어, 쉼표로 구분)<input name="keywordsKo" defaultValue={c.keywords?.ko ?? ""} maxLength={200} className={inp} /></label>
                      <label className="grid gap-1 text-xs font-semibold text-ink-muted">주요 품목 (中文)<input name="keywordsZh" defaultValue={c.keywords?.zh ?? ""} maxLength={200} className={inp} /></label>
                    </div>
                  </details>
                </form>
                <form action={deleteCategory}>
                  <input type="hidden" name="slug" value={c.slug} />
                  <ConfirmSubmit
                    message={`'${c.name.ko}' 카테고리를 삭제할까요?`}
                    disabled={locked}
                    title={c.slug === "other" ? "기본 카테고리라 삭제할 수 없습니다" : n > 0 ? `이 업종 기업 ${n}곳이 있어 삭제할 수 없습니다. 숨김을 쓰거나 기업 업종을 먼저 바꾸세요.` : undefined}
                    testId={`cat-delete-${c.slug}`}
                  />
                </form>
                {n > 0 && <span className="order-last text-xs text-ink-subtle md:col-start-3 md:col-end-9">기업 {n}곳 사용 중 · 삭제하려면 숨김을 쓰거나 기업의 업종을 먼저 바꾸세요</span>}
              </div>
            );
          })}
        </div>
        <form action={saveCategory} className="mt-5 grid items-end gap-2 border-t border-line pt-5 md:grid-cols-[70px_1fr_1fr_150px_auto]" data-testid="cat-add">
          <label className="grid gap-1 text-xs font-semibold text-ink-muted">순서<input name="order" type="number" className={inp} placeholder="자동" /></label>
          <label className="grid gap-1 text-xs font-semibold text-ink-muted">이름 (한국어) *<input name="nameKo" className={inp} required maxLength={60} /></label>
          <label className="grid gap-1 text-xs font-semibold text-ink-muted">이름 (中文)<input name="nameZh" className={inp} maxLength={60} /></label>
          <label className="grid gap-1 text-xs font-semibold text-ink-muted">아이콘{iconSelect("LayoutGrid")}</label>
          <input type="hidden" name="group" value="product" />
          <button type="submit" className="btn-gold btn-sm"><Plus className="h-4 w-4" aria-hidden />카테고리 추가</button>
        </form>
      </section>
    </div>
  );
}
