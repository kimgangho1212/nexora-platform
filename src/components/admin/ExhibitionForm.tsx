"use client";

import { useActionState } from "react";
import { saveExhibition } from "@/app/actions/admin";
import type { Category } from "@/lib/types";
import type { Exhibition } from "@/lib/types";

export function ExhibitionForm({ exhibition, categories }: { exhibition?: Exhibition; categories: Category[] }) {
  const e = exhibition;
  const [state, action, pending] = useActionState(saveExhibition, { ok: false } as { ok: boolean; error?: string });
  const f = (name: string, label: string, def: string | null | undefined, opts: { required?: boolean; type?: string; placeholder?: string } = {}) => (
    <label className="grid gap-1 text-sm"><span className="label mb-0">{label}{opts.required && " *"}</span><input name={name} type={opts.type ?? "text"} required={opts.required} defaultValue={def ?? ""} placeholder={opts.placeholder} className="input" /></label>
  );
  const a = (name: string, label: string, def: string | null | undefined) => (
    <label className="grid gap-1 text-sm"><span className="label mb-0">{label}</span><textarea name={name} rows={3} defaultValue={def ?? ""} className="input py-2" /></label>
  );
  return (
    <form action={action} className="card grid gap-4 p-6 md:grid-cols-2" data-testid="exhibition-form">
      {e && <input type="hidden" name="id" value={e.id} />}
      {state.error && <p className="rounded-lg bg-red-50 p-3 text-sm text-danger md:col-span-2" role="alert">{state.error}</p>}
      <label className="grid gap-1 text-sm"><span className="label mb-0">개최 국가 *</span><select name="country" defaultValue={e?.country ?? "CN"} className="input"><option value="KR">한국</option><option value="CN">중국</option></select></label>
      <span className="hidden md:block" />
      {f("nameKo", "전시회명 (한국어)", e?.name.ko, { required: true })}
      {f("nameZh", "전시회명 (중국어)", e?.name.zh)}
      {f("startDate", "시작일", e?.startDate, { type: "date" })}
      {f("endDate", "종료일", e?.endDate, { type: "date" })}
      <p className="-mt-2 text-xs text-ink-subtle md:col-span-2">아래 확정 표시를 하지 않으면 날짜를 넣어도 사이트에는 &apos;일정 확인 필요&apos;로만 나옵니다.</p>
      <label className="flex items-start gap-2 rounded-lg border border-line bg-surface p-3 text-sm md:col-span-2"><input type="checkbox" name="scheduleConfirmed" defaultChecked={e?.scheduleStatus === "confirmed"} className="mt-0.5 h-4 w-4" />주최 측 공식 홈페이지에서 개최 여부와 날짜를 직접 확인했습니다. 확정 일정으로 표시합니다. (시작일과 공식 홈페이지 필요)</label>
      {a("noteKo", "일정 안내 (한국어)", e?.scheduleNote?.ko)}
      {a("noteZh", "일정 안내 (중국어)", e?.scheduleNote?.zh)}
      {f("cityKo", "도시 (한국어)", e?.city.ko, { required: true, placeholder: "예: 광저우 (광둥성)" })}
      {f("cityZh", "도시 (중국어)", e?.city.zh, { placeholder: "例：广州（广东省）" })}
      {f("venueKo", "장소 (한국어)", e?.venue?.ko)}
      {f("venueZh", "장소 (중국어)", e?.venue?.zh)}
      {f("organizer", "주최", e?.organizer)}
      {f("website", "공식 홈페이지", e?.website, { type: "url", placeholder: "https://" })}
      <fieldset className="md:col-span-2">
        <legend className="label">업종</legend>
        <div className="flex flex-wrap gap-2">
          {categories.map((c) => (
            <label key={c.slug} className="inline-flex min-h-[36px] cursor-pointer items-center gap-2 rounded-full border border-line px-3 text-sm has-[:checked]:border-navy has-[:checked]:bg-navy has-[:checked]:text-white">
              <input type="checkbox" name="industries" value={c.slug} defaultChecked={e?.industries.includes(c.slug)} className="sr-only" />{c.name.ko}
            </label>
          ))}
        </div>
      </fieldset>
      {a("guideKo", "참가 안내 (한국어)", e?.guide?.ko)}
      {a("guideZh", "참가 안내 (중국어)", e?.guide?.zh)}
      <label className="grid gap-1 text-sm"><span className="label mb-0">공개 여부</span><select name="isPublic" defaultValue={e ? String(e.isPublic) : "true"} className="input"><option value="true">공개</option><option value="false">비공개</option></select></label>
      <p className="self-end text-xs text-ink-subtle">중국어를 비워 두면 한국어 내용이 중국어 화면에도 표시됩니다.</p>
      <button disabled={pending} className="btn-navy md:col-span-2">{pending ? "저장 중…" : e ? "저장" : "등록"}</button>
    </form>
  );
}
