import { siteContent } from "@/lib/repo";
import { resetSiteContent, saveSection, saveTheme } from "@/app/actions/site";
import { ImagePicker } from "@/components/admin/site/ImagePicker";
import { ColorField } from "@/components/admin/site/ColorField";
import { ResetForm } from "@/components/admin/site/Fields";
import { mediaOptions } from "@/components/admin/site/cms";
import { DEFAULT_THEME } from "@/lib/site/defaults";
import { SECTION_KEYS, SECTION_LABELS } from "@/lib/site/types";
import { ready } from "@/lib/demo/store";

const DARK = new Set(["process", "contact"]);

export default async function AdminSiteSections() {
  await ready();
  const c = siteContent();
  const media = mediaOptions();
  return (
    <div className="grid gap-6">
      <form action={saveTheme} className="card grid gap-4 p-6" data-testid="theme-form">
        <h2 className="font-bold">사이트 전체 색상</h2>
        <p className="text-xs text-ink-subtle">모든 페이지의 버튼·강조색과 어두운 배경, 밝은 섹션 배경에 적용됩니다. 밝은 포인트색 위의 글씨는 어두운 색이므로 너무 어두운 포인트색은 피하세요.</p>
        <div className="grid gap-5 md:grid-cols-3">
          <ColorField name="gold" label="포인트 색상 (버튼·강조)" defaultValue={c.theme.gold} fallback={DEFAULT_THEME.gold} />
          <ColorField name="navy900" label="어두운 배경색 (히어로·푸터)" defaultValue={c.theme.navy900} fallback={DEFAULT_THEME.navy900} />
          <ColorField name="surface" label="밝은 섹션 배경색" defaultValue={c.theme.surface} fallback={DEFAULT_THEME.surface} />
        </div>
        <div className="flex flex-wrap items-center gap-4">
          <button className="btn-navy" data-testid="save-theme">색상 저장</button>
          <button name="reset" value="1" className="text-xs font-semibold text-ink-subtle underline hover:text-danger">기본 색상(차콜·골드)으로 되돌리기</button>
        </div>
      </form>

      <section className="grid gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-bold">홈 섹션별 배경과 표시</h2>
          <ResetForm action={resetSiteContent} area="sections" label="섹션 설정을 기본값으로 되돌리기" />
        </div>
        <p className="text-xs text-ink-subtle">배경 이미지를 넣으면 글씨가 잘 보이도록 밝은 섹션에는 흰색, 어두운 섹션에는 차콜색 막이 덮입니다. 막의 진하기를 조절하세요.</p>
        <div className="grid gap-4 lg:grid-cols-2">
          {SECTION_KEYS.map((k) => {
            const s = c.sections[k];
            return (
              <form key={k} action={saveSection} className="card grid gap-4 p-5" data-testid={`section-form-${k}`}>
                <input type="hidden" name="key" value={k} />
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-bold">{SECTION_LABELS[k]} <span className="text-xs font-normal text-ink-subtle">{DARK.has(k) ? "어두운 섹션" : "밝은 섹션"}</span></h3>
                  <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="visible" defaultChecked={s.visible} data-testid={`section-visible-${k}`} />보이기</label>
                </div>
                <ColorField name="bgColor" label="배경색" defaultValue={s.bgColor} fallback={DARK.has(k) ? DEFAULT_THEME.navy900 : "#ffffff"} optional />
                <ImagePicker name="bgImage" label="배경 이미지" defaultValue={s.bgImage} media={media} />
                <label className="grid gap-1 text-sm"><span className="label mb-0">이미지 위 막 진하기 (%)</span><input type="number" name="overlay" min={0} max={90} defaultValue={s.overlay} className="input w-28" /></label>
                <button className="btn-navy btn-sm justify-self-start">저장</button>
              </form>
            );
          })}
        </div>
      </section>
    </div>
  );
}
