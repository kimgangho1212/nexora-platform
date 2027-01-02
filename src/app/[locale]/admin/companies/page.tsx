import { Link } from "@/i18n/routing";
import { db, ready } from "@/lib/demo/store";
import { REGIONS } from "@/lib/demo/reference";
import { categoryBySlug } from "@/lib/repo";
import { deleteCompanies, deleteCompany, updateCompanyFlags } from "@/app/actions/admin";
import type { CompanyVerification } from "@/lib/types";
import { formatDate } from "@/lib/utils";
import { BulkDeleteBar, BulkSelectProvider, RowCheckbox, SelectAllCheckbox } from "@/components/admin/BulkSelect";

const VER: Record<CompanyVerification, string> = { unverified: "미검증", basic: "기본 정보 확인", detailed: "상세 조사 완료", onsite: "현장 실사 완료" };

export default async function AdminCompanies({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<{ q?: string; kind?: string; ver?: string }> }) {
  await ready();
  const { locale } = await params;
  const { q = "", kind = "", ver = "" } = await searchParams;
  const needle = q.toLowerCase();
  const list = db().companies.filter((c) => (!kind || c.isDemo === (kind === "demo")) && (!ver || c.verification === ver)).filter((c) => !needle || [c.nameKo, c.nameZh, c.nameEn, c.creditCode ?? ""].join(" ").toLowerCase().includes(needle));
  return (
    <div className="grid gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-extrabold">기업 DB 관리 <span className="text-base font-medium text-ink-subtle">({list.length})</span></h1>
        <div className="flex flex-wrap gap-2">
          <Link href="/admin/companies/new" className="btn-navy btn-sm">기업 등록</Link>
          <Link href="/admin/companies/upload" className="btn-outline btn-sm">CSV 업로드</Link>
          <a href="/api/admin/companies/export" download className="btn-outline btn-sm">CSV 내보내기</a>
        </div>
      </div>
      <form role="search" className="flex flex-wrap gap-2"><input name="q" defaultValue={q} placeholder="기업명(한/중/영), 신용코드" className="input max-w-sm" /><select name="kind" defaultValue={kind} aria-label="데이터 구분" className="input w-auto"><option value="">전체 데이터</option><option value="real">실제 기업</option><option value="demo">데모 기업</option></select><select name="ver" defaultValue={ver} aria-label="검증 상태" className="input w-auto"><option value="">전체 검증 상태</option>{Object.entries(VER).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select><button className="btn-navy btn-sm">검색</button></form>
      <BulkSelectProvider ids={list.map((c) => c.id)}>
      <BulkDeleteBar action={deleteCompanies} />
      <div className="card overflow-x-auto">
        <table className="w-full min-w-[1000px] text-left text-sm">
          <thead className="bg-surface text-xs text-ink-subtle"><tr><th className="w-12 px-4 py-3"><SelectAllCheckbox /></th><th className="px-4 py-3">기업</th><th className="px-4 py-3">지역/업종</th><th className="px-4 py-3">출처 · 수집일</th><th className="px-4 py-3">검증</th><th className="px-4 py-3">추천</th><th className="px-4 py-3">공개</th><th className="px-4 py-3"></th></tr></thead>
          <tbody className="divide-y divide-line">
            {list.map((c) => (
              <tr key={c.id} className="align-top">
                <td className="px-4 py-3"><RowCheckbox id={c.id} label={c.nameKo} /></td>
                <td className="px-4 py-3"><Link href={`/companies/${c.slug}`} className="font-semibold text-navy hover:text-primary">{c.nameKo}</Link><br /><span className="text-xs text-ink-subtle">{c.nameZh}</span>{c.isDemo && <span className="ml-1 rounded bg-gold-soft px-1.5 text-[11px] font-bold text-gold-dark">DEMO</span>}</td>
                <td className="px-4 py-3">{REGIONS.find((r) => r.code === c.regionCode)?.name.ko}<br /><span className="text-xs text-ink-subtle">{categoryBySlug(c.categorySlug)?.name.ko}</span></td>
                <td className="px-4 py-3 text-xs">{c.source}<br /><span className="text-ink-subtle">{formatDate(c.collectedAt, locale)} · 검증 {formatDate(c.verifiedAt, locale) ?? "—"} {c.verifiedBy ?? ""}</span></td>
                <td className="px-4 py-3">
                  {c.isDemo ? <span className="text-xs text-ink-subtle" title="가상 기업은 검증 상태를 바꿀 수 없습니다">미검증 (데모 고정)</span> : <form action={updateCompanyFlags} className="flex gap-1">
                    <input type="hidden" name="id" value={c.id} /><input type="hidden" name="op" value="verify" />
                    <select name="verification" defaultValue={c.verification} className="input min-h-[36px] w-auto py-0 text-xs">{Object.entries(VER).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
                    <button className="btn-outline btn-sm min-h-[36px] px-2 text-xs">변경</button>
                  </form>}
                </td>
                <td className="px-4 py-3"><form action={updateCompanyFlags}><input type="hidden" name="id" value={c.id} /><input type="hidden" name="op" value="feature" /><button className={`btn-sm btn min-h-[32px] whitespace-nowrap border text-xs ${c.featured ? "border-gold bg-gold-soft text-gold-dark" : "border-line"}`} aria-pressed={c.featured}>{c.featured ? "추천 중" : "추천"}</button></form></td>
                <td className="px-4 py-3"><form action={updateCompanyFlags}><input type="hidden" name="id" value={c.id} /><input type="hidden" name="op" value="publish" /><button className="btn-sm btn min-h-[32px] border border-line text-xs">{c.isPublic ? "공개" : "비공개"}</button></form></td>
                <td className="px-4 py-3"><div className="flex items-center gap-3"><Link href={`/admin/companies/${c.id}/edit`} className="btn-outline btn-sm min-h-[32px] text-xs" data-testid="edit-company">수정</Link><form action={deleteCompany}><input type="hidden" name="id" value={c.id} /><button className="text-xs font-semibold text-danger hover:underline">삭제</button></form></div></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      </BulkSelectProvider>
    </div>
  );
}
