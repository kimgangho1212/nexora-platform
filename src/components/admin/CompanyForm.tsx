"use client";

import { useActionState, useState } from "react";
import { ImagePlus } from "lucide-react";
import { PhotoListPicker } from "./PhotoListPicker";
import { Link } from "@/i18n/routing";
import { createCompany, updateCompany } from "@/app/actions/admin";
import type { Company } from "@/lib/types";
import { EDU_AREAS, EDU_FIELDS, REGIONS } from "@/lib/demo/reference";
import type { Category } from "@/lib/types";

const triVal = (b: boolean | null) => (b === null ? "" : String(b));

export function CompanyForm({ company, categories }: { company?: Company; categories: Category[] }) {
  const c = company;
  const [state, action, pending] = useActionState(c ? updateCompany : createCompany, { ok: false } as { ok: boolean; error?: string; slug?: string });
  const tri = (name: "oem" | "odm" | "exportable" | "sampleAvailable", label: string) => (
    <label className="grid gap-1 text-sm"><span className="label mb-0">{label}</span><select name={name} className="input" defaultValue={c ? triVal(c[name] ?? null) : ""}><option value="">확인 필요</option><option value="true">가능</option><option value="false">불가</option></select></label>
  );
  const txt = (name: string, label: string, def: string | null | undefined, placeholder?: string) => (
    <label className="grid gap-1 text-sm"><span className="label mb-0">{label}</span><input name={name} defaultValue={def ?? ""} placeholder={placeholder} className="input" /></label>
  );
  const head = (t: string) => <h2 className="mt-3 border-b border-line pb-2 font-bold md:col-span-2">{t}</h2>;
  return (
    <form action={action} className="card grid gap-4 p-6 md:grid-cols-2" data-testid="company-form">
      {c && <input type="hidden" name="id" value={c.id} />}
      {state.ok && <p className="rounded-lg bg-emerald-50 p-3 text-sm text-success md:col-span-2" role="status">{c ? "저장되었습니다." : "등록되었습니다."} <Link className="underline" href={`/companies/${state.slug}`}>상세 보기</Link></p>}
      {state.error && <p className="rounded-lg bg-red-50 p-3 text-sm text-danger md:col-span-2" role="alert">{state.error}</p>}
      <LogoField current={c?.logo ?? null} />
      <label className="grid gap-1 text-sm"><span className="label mb-0">한국어 기업명 *</span><input name="nameKo" defaultValue={c?.nameKo} required className="input" /></label>
      <label className="grid gap-1 text-sm"><span className="label mb-0">중국어 기업명 *</span><input name="nameZh" defaultValue={c?.nameZh} required className="input" /></label>
      <label className="grid gap-1 text-sm"><span className="label mb-0">영문 기업명</span><input name="nameEn" defaultValue={c?.nameEn} className="input" /></label>
      <label className="grid gap-1 text-sm"><span className="label mb-0">통일사회신용코드</span><input name="creditCode" defaultValue={c?.creditCode ?? ""} maxLength={18} className="input" /></label>
      <label className="grid gap-1 text-sm"><span className="label mb-0">지역 *</span><select name="regionCode" defaultValue={c?.regionCode} className="input">{REGIONS.map((r) => <option key={r.code} value={r.code}>{r.name.ko}</option>)}</select></label>
      {txt("cityKo", "도시 (한국어)", c?.city?.ko, "예: 선전")}{txt("cityZh", "도시 (중국어)", c?.city?.zh, "例：深圳")}
      <label className="grid gap-1 text-sm"><span className="label mb-0">산업 *</span><select name="categorySlug" defaultValue={c?.categorySlug} className="input">{categories.map((c) => <option key={c.slug} value={c.slug}>{c.name.ko}</option>)}</select></label>
      <label className="grid gap-1 text-sm"><span className="label mb-0">기업 유형 *</span><select name="type" defaultValue={c?.type} className="input"><option value="manufacturer">제조업체</option><option value="trading">무역회사</option><option value="wholesale">도매업체</option></select></label>
      <label className="grid gap-1 text-sm"><span className="label mb-0">MOQ</span><input name="moq" defaultValue={c?.moq ?? ""} inputMode="numeric" className="input" /></label>
      <label className="grid gap-1 text-sm"><span className="label mb-0">교육 분야 (교육회사만)</span><select name="eduField" defaultValue={c?.eduField ?? ""} className="input"><option value="">선택 안 함</option>{EDU_FIELDS.map((f) => <option key={f.code} value={f.code}>{f.name.ko}</option>)}</select></label>
      <label className="grid gap-1 text-sm"><span className="label mb-0">교육 지역 (교육회사만)</span><select name="eduArea" defaultValue={c?.eduArea ?? ""} className="input"><option value="">선택 안 함</option>{EDU_AREAS.map((a) => <option key={a.code} value={a.code}>{a.name.ko}</option>)}</select></label>
      {head("생산·거래 조건")}
      {tri("oem", "OEM")}{tri("odm", "ODM")}{tri("exportable", "수출 가능")}{tri("sampleAvailable", "샘플 제작")}
      {txt("moqUnitKo", "MOQ 단위 (한국어)", c?.moqUnit?.ko, "예: 개")}{txt("moqUnitZh", "MOQ 단위 (중국어)", c?.moqUnit?.zh, "例：件")}
      {txt("capacityKo", "생산 능력 (한국어)", c?.capacity?.ko, "예: 월 5만 개")}{txt("capacityZh", "생산 능력 (중국어)", c?.capacity?.zh)}
      {txt("exportKo", "수출 경험 (한국어)", c?.exportExperience?.ko, "예: 한국, 일본 수출")}{txt("exportZh", "수출 경험 (중국어)", c?.exportExperience?.zh)}
      {txt("certifications", "보유 인증 (쉼표 구분)", c?.certifications.join(", "), "예: ISO 9001, CE")}
      <label className="grid gap-1 text-sm"><span className="label mb-0">최근 정보 확인 날짜</span><input name="lastCheckedAt" type="date" defaultValue={c?.lastCheckedAt?.slice(0, 10) ?? ""} className="input" /></label>
      {head("등록 정보")}
      <label className="grid gap-1 text-sm"><span className="label mb-0">홈페이지</span><input name="website" defaultValue={c?.website ?? ""} type="url" className="input" /></label>
      <label className="grid gap-1 text-sm"><span className="label mb-0">설립일</span><input name="establishedAt" type="date" defaultValue={c?.establishedAt?.slice(0, 10) ?? ""} className="input" /></label>
      <label className="grid gap-1 text-sm"><span className="label mb-0">등록자본금</span><input name="registeredCapital" defaultValue={c?.registeredCapital ?? ""} placeholder="예: 500万元人民币" className="input" /></label>
      <label className="grid gap-1 text-sm"><span className="label mb-0">법정대표인</span><input name="legalRepresentative" defaultValue={c?.legalRepresentative ?? ""} className="input" /></label>
      <label className="grid gap-1 text-sm md:col-span-2"><span className="label mb-0">주요 제품 (쉼표 구분)</span><input name="products" defaultValue={c?.products.map((p) => p.ko).join(", ")} className="input" /></label>
      <label className="grid gap-1 text-sm"><span className="label mb-0">소개 (한국어)</span><textarea name="introKo" defaultValue={c?.intro?.ko} rows={3} className="input py-2" /></label>
      <label className="grid gap-1 text-sm"><span className="label mb-0">소개 (중국어)</span><textarea name="introZh" defaultValue={c?.intro?.zh} rows={3} className="input py-2" /></label>
      {head("사진")}
      <PhotoListPicker name="photos" label="공장 사진" defaultValue={c?.photos ?? []} />
      <PhotoListPicker name="productPhotos" label="제품 사진" defaultValue={c?.productPhotos ?? []} help="기업이 제공했거나 직접 촬영한 사진만 올려 주세요. PNG·JPG·WEBP, 장당 4MB 이하." />
      {head("출처와 공개")}
      <label className="grid gap-1 text-sm"><span className="label mb-0">데이터 출처 *</span><input name="source" defaultValue={c?.source} required placeholder="예: 관리자 직접 확인 / 기업 제출 서류" className="input" /></label>
      <label className="grid gap-1 text-sm"><span className="label mb-0">공개 여부</span><select name="isPublic" defaultValue={c ? String(c.isPublic) : "true"} className="input"><option value="true">공개</option><option value="false">비공개</option></select></label>
      {c ? <p className="text-xs text-ink-subtle md:col-span-2">검증 상태·추천·공개 전환은 기업 목록에서 바꿉니다. 확인되지 않은 정보는 비워 두면 &apos;확인 필요&apos;로 표시됩니다.</p> : <p className="text-xs text-ink-subtle md:col-span-2">신규 기업은 &apos;미검증&apos; 상태로 등록됩니다. 통일사회신용코드 또는 (중국어 기업명+지역)으로 중복을 확인합니다.</p>}
      <button disabled={pending} className="btn-navy md:col-span-2">{pending ? (c ? "저장 중…" : "등록 중…") : c ? "저장" : "등록"}</button>
    </form>
  );
}

/** Logo upload with a live preview. Without a logo the site shows a generated monogram thumbnail. */
function LogoField({ current }: { current: string | null }) {
  const [preview, setPreview] = useState<string | null>(current);
  const [remove, setRemove] = useState(false);
  const shown = remove ? null : preview;
  return (
    <div className="flex flex-wrap items-center gap-4 rounded-lg border border-dashed border-line bg-surface p-4 md:col-span-2">
      <div className="grid h-20 w-20 shrink-0 place-items-center overflow-hidden rounded-xl border border-line bg-white">
        {shown ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={shown} alt="로고 미리보기" className="h-full w-full object-contain p-2" />
        ) : (
          <ImagePlus className="h-7 w-7 text-ink-subtle" aria-hidden />
        )}
      </div>
      <div className="grid min-w-0 flex-1 gap-1.5 text-sm">
        <span className="label mb-0">기업 로고</span>
        <input
          name="logo" type="file" accept="image/png,image/jpeg,image/webp" className="text-sm file:mr-3 file:rounded-md file:border-0 file:bg-navy file:px-3 file:py-1.5 file:text-sm file:font-semibold file:text-white"
          onChange={(e) => { const f = e.target.files?.[0]; setRemove(false); setPreview(f ? URL.createObjectURL(f) : current); }}
        />
        <p className="text-xs text-ink-subtle">PNG·JPG·WEBP, 2MB 이하. 정사각형 또는 가로형 로고를 권장합니다. 기업이 제공했거나 사용 허락을 받은 로고만 올려 주세요. 로고가 없으면 업종 아이콘과 이니셜로 된 기본 썸네일이 표시됩니다.</p>
        {current && (
          <label className="flex items-center gap-2 text-xs text-ink-muted"><input type="checkbox" name="removeLogo" checked={remove} onChange={(e) => setRemove(e.target.checked)} /> 현재 로고 삭제</label>
        )}
      </div>
    </div>
  );
}
