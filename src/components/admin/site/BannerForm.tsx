import { saveBanner } from "@/app/actions/site";
import { ImagePicker, type MediaOption } from "./ImagePicker";
import { L10nField } from "./Fields";
import { BANNER_PLACEMENTS, PLACEMENT_LABELS, type AdBanner } from "@/lib/site/types";
import { Link } from "@/i18n/routing";

export function BannerForm({ b, media }: { b?: AdBanner; media: MediaOption[] }) {
  return (
    <form action={saveBanner} className="card grid gap-5 p-6" data-testid="banner-form">
      {b && <input type="hidden" name="id" value={b.id} />}
      <div className="grid gap-4 md:grid-cols-2">
        <label className="grid gap-1 text-sm"><span className="label mb-0">관리용 이름 <span className="text-danger">*</span></span><input name="name" defaultValue={b?.name ?? ""} maxLength={80} required className="input" placeholder="예: 12월 박람회 홍보" data-testid="banner-name" /><span className="text-xs text-ink-subtle">사이트에는 표시되지 않습니다.</span></label>
        <label className="grid gap-1 text-sm"><span className="label mb-0">노출 위치</span>
          <select name="placement" defaultValue={b?.placement ?? "home_top"} className="input" data-testid="banner-placement">{BANNER_PLACEMENTS.map((p) => <option key={p} value={p}>{PLACEMENT_LABELS[p]}</option>)}</select>
        </label>
      </div>
      <div className="grid gap-5 md:grid-cols-2">
        <ImagePicker name="image" label="배너 이미지" defaultValue={b?.image ?? null} media={media} required help="PC 기준 가로 1200px 이상, 가로로 긴 이미지(예: 1200×250)를 권장합니다." />
        <ImagePicker name="mobileImage" label="모바일 전용 이미지 (선택)" defaultValue={b?.mobileImage ?? null} media={media} help="없으면 PC 이미지를 줄여서 보여줍니다." />
      </div>
      <L10nField name="alt" label="이미지 설명 (대체 텍스트) *" value={b?.alt ?? { ko: "", zh: "" }} max={150} help="이미지 속 글자를 그대로 적어주세요. 화면낭독기와 검색엔진이 읽습니다." />
      <div className="grid gap-4 md:grid-cols-[2fr_1fr_1fr]">
        <label className="grid gap-1 text-sm"><span className="label mb-0">클릭 시 이동할 링크 (선택)</span><input name="href" defaultValue={b?.href ?? ""} className="input font-mono text-xs" placeholder="/consultation 또는 https://…" data-testid="banner-href" /></label>
        <label className="grid gap-1 text-sm"><span className="label mb-0">시작일 (선택)</span><input type="date" name="startDate" defaultValue={b?.startDate ?? ""} className="input" /></label>
        <label className="grid gap-1 text-sm"><span className="label mb-0">종료일 (선택)</span><input type="date" name="endDate" defaultValue={b?.endDate ?? ""} className="input" /></label>
      </div>
      <div className="flex flex-wrap gap-5 text-sm">
        <label className="flex items-center gap-2"><input type="checkbox" name="enabled" defaultChecked={b?.enabled ?? true} />게시</label>
        <label className="flex items-center gap-2"><input type="checkbox" name="newTab" defaultChecked={b?.newTab ?? false} />링크를 새 창으로</label>
        <label className="flex items-center gap-2"><input type="checkbox" name="showAdLabel" defaultChecked={b?.showAdLabel ?? true} />&apos;AD(광고)&apos; 표시</label>
      </div>
      <p className="rounded-lg bg-gold-soft px-4 py-3 text-xs text-gold-dark">돈을 받고 싣는 광고는 &apos;AD(광고)&apos; 표시를 끄지 마세요(표시광고법). 자체 행사·공지 배너만 끌 수 있습니다.</p>
      <div className="flex items-center gap-3">
        <button className="btn-navy" data-testid="save-banner">{b ? "저장" : "배너 등록"}</button>
        <Link href="/admin/site/banners" className="btn-outline">목록으로</Link>
      </div>
    </form>
  );
}
