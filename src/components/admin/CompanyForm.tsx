"use client";

import { useActionState } from "react";
import { Link } from "@/i18n/routing";
import { createCompany } from "@/app/actions/admin";
import { CATEGORIES, REGIONS } from "@/lib/demo/reference";

export function CompanyForm() {
  const [state, action, pending] = useActionState(createCompany, { ok: false } as { ok: boolean; error?: string; slug?: string });
  const tri = (name: string, label: string) => (
    <label className="grid gap-1 text-sm"><span className="label mb-0">{label}</span><select name={name} className="input" defaultValue=""><option value="">미확인</option><option value="true">가능</option><option value="false">불가</option></select></label>
  );
  return (
    <form action={action} className="card grid gap-4 p-6 md:grid-cols-2">
      {state.ok && <p className="rounded-lg bg-emerald-50 p-3 text-sm text-success md:col-span-2" role="status">등록되었습니다. <Link className="underline" href={`/companies/${state.slug}`}>상세 보기</Link></p>}
      {state.error && <p className="rounded-lg bg-red-50 p-3 text-sm text-danger md:col-span-2" role="alert">{state.error}</p>}
      <label className="grid gap-1 text-sm"><span className="label mb-0">한국어 기업명 *</span><input name="nameKo" required className="input" /></label>
      <label className="grid gap-1 text-sm"><span className="label mb-0">중국어 기업명 *</span><input name="nameZh" required className="input" /></label>
      <label className="grid gap-1 text-sm"><span className="label mb-0">영문 기업명</span><input name="nameEn" className="input" /></label>
      <label className="grid gap-1 text-sm"><span className="label mb-0">통일사회신용코드</span><input name="creditCode" maxLength={18} className="input" /></label>
      <label className="grid gap-1 text-sm"><span className="label mb-0">지역 *</span><select name="regionCode" className="input">{REGIONS.map((r) => <option key={r.code} value={r.code}>{r.name.ko}</option>)}</select></label>
      <label className="grid gap-1 text-sm"><span className="label mb-0">산업 *</span><select name="categorySlug" className="input">{CATEGORIES.map((c) => <option key={c.slug} value={c.slug}>{c.name.ko}</option>)}</select></label>
      <label className="grid gap-1 text-sm"><span className="label mb-0">기업 유형 *</span><select name="type" className="input"><option value="manufacturer">제조업체</option><option value="trading">무역회사</option><option value="wholesale">도매업체</option></select></label>
      <label className="grid gap-1 text-sm"><span className="label mb-0">MOQ</span><input name="moq" inputMode="numeric" className="input" /></label>
      {tri("oem", "OEM")}{tri("odm", "ODM")}{tri("exportable", "수출 가능")}
      <label className="grid gap-1 text-sm"><span className="label mb-0">홈페이지</span><input name="website" type="url" className="input" /></label>
      <label className="grid gap-1 text-sm md:col-span-2"><span className="label mb-0">주요 제품 (쉼표 구분)</span><input name="products" className="input" /></label>
      <label className="grid gap-1 text-sm"><span className="label mb-0">소개 (한국어)</span><textarea name="introKo" rows={3} className="input py-2" /></label>
      <label className="grid gap-1 text-sm"><span className="label mb-0">소개 (중국어)</span><textarea name="introZh" rows={3} className="input py-2" /></label>
      <label className="grid gap-1 text-sm"><span className="label mb-0">데이터 출처 *</span><input name="source" required placeholder="예: 관리자 직접 확인 / 기업 제출 서류" className="input" /></label>
      <label className="grid gap-1 text-sm"><span className="label mb-0">공개 여부</span><select name="isPublic" className="input"><option value="true">공개</option><option value="false">비공개</option></select></label>
      <p className="text-xs text-ink-subtle md:col-span-2">신규 기업은 &apos;미검증&apos; 상태로 등록됩니다. 통일사회신용코드 또는 (중국어 기업명+지역)으로 중복을 확인합니다.</p>
      <button disabled={pending} className="btn-navy md:col-span-2">{pending ? "등록 중…" : "등록"}</button>
    </form>
  );
}
