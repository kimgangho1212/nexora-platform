import { siteContent } from "@/lib/repo";
import { resetSiteContent, setImageSlot } from "@/app/actions/site";
import { ImagePicker } from "@/components/admin/site/ImagePicker";
import { ResetForm } from "@/components/admin/site/Fields";
import { mediaOptions } from "@/components/admin/site/cms";
import { IMAGE_SLOTS } from "@/lib/site/defaults";
import { ready } from "@/lib/demo/store";

export default async function AdminSiteImages() {
  await ready();
  const c = siteContent();
  const media = mediaOptions();
  const groups = [...new Set(IMAGE_SLOTS.map((s) => s.group))];
  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-ink-muted">홈에 들어간 기본 사진을 다른 사진으로 바꿉니다. 서비스 카드 사진은 &apos;버튼·서비스 카드&apos; 탭에서 바꿉니다. 저작권이 확인된 사진만 쓰세요.</p>
        <ResetForm action={resetSiteContent} area="images" label="모든 사진을 기본값으로 되돌리기" />
      </div>
      {groups.map((g) => (
        <section key={g} className="grid gap-3">
          <h2 className="font-bold">{g}</h2>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {IMAGE_SLOTS.filter((s) => s.group === g).map((s) => {
              const cur = c.images[s.key];
              return (
                <form key={s.key} action={setImageSlot} className="card grid gap-3 p-4" data-testid={`slot-${s.key}`}>
                  <input type="hidden" name="key" value={s.key} />
                  <div className="flex items-center justify-between gap-2 text-sm">
                    <strong>{s.label}</strong>
                    {cur ? <span className="rounded bg-gold-soft px-2 py-0.5 text-xs font-bold text-gold-dark">교체됨</span> : <span className="text-xs text-ink-subtle">기본 사진</span>}
                  </div>
                  <ImagePicker name="image" label="사진" defaultValue={cur ?? s.src} media={media} required />
                  <div className="flex items-center gap-3">
                    <button className="btn-navy btn-sm">저장</button>
                    {cur && <button name="reset" value="1" className="text-xs font-semibold text-ink-subtle underline">기본 사진으로</button>}
                  </div>
                </form>
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
}
