import { siteContent } from "@/lib/repo";
import { addSlide, resetSiteContent, saveHeroBackground, saveSlide, slideOp } from "@/app/actions/site";
import { ImagePicker } from "@/components/admin/site/ImagePicker";
import { ButtonListEditor } from "@/components/admin/site/ButtonListEditor";
import { ColorField } from "@/components/admin/site/ColorField";
import { L10nField, ResetForm, RowOps } from "@/components/admin/site/Fields";
import { mediaOptions } from "@/components/admin/site/cms";
import { DEFAULT_THEME } from "@/lib/site/defaults";
import { ready } from "@/lib/demo/store";

export default async function AdminSiteHero() {
  await ready();
  const c = siteContent();
  const media = mediaOptions();
  const hero = c.hero;
  return (
    <div className="grid gap-6">
      <form action={saveHeroBackground} className="card grid gap-4 p-6" data-testid="hero-bg-form">
        <h2 className="font-bold">히어로 배경 (홈 첫 화면)</h2>
        <fieldset className="flex flex-wrap gap-4 text-sm">
          <legend className="label mb-2">배경 종류</legend>
          {([["globe", "움직이는 지구본 (기본)"], ["image", "이미지"], ["color", "단색"]] as const).map(([v, l]) => (
            <label key={v} className="flex items-center gap-2 rounded-lg border border-line px-3 py-2"><input type="radio" name="mode" value={v} defaultChecked={hero.mode === v} data-testid={`hero-mode-${v}`} />{l}</label>
          ))}
        </fieldset>
        <div className="grid gap-5 md:grid-cols-2">
          <ImagePicker name="bgImage" label="배경 이미지 ('이미지' 선택 시)" defaultValue={hero.bgImage} media={media} help="가로 1920px 이상 사진을 권장합니다." />
          <div className="grid content-start gap-4">
            <ColorField name="bgColor" label="배경색 ('단색' 선택 시)" defaultValue={hero.bgColor} fallback={DEFAULT_THEME.navy900} optional />
            <label className="grid gap-1 text-sm"><span className="label mb-0">이미지 위 어둡게 (%)</span><input type="number" name="overlay" min={0} max={90} defaultValue={hero.overlay} className="input w-28" /><span className="text-xs text-ink-subtle">흰 글씨가 잘 보이도록 40~70%를 권장합니다. 슬라이드별 배경에도 적용됩니다.</span></label>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="showSearch" defaultChecked={hero.showSearch} />히어로 검색창 보이기</label>
          </div>
        </div>
        <button className="btn-navy justify-self-start">배경 저장</button>
      </form>

      <section className="grid gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-bold">슬라이드 <span className="text-sm font-medium text-ink-subtle">({hero.slides.length}/8)</span></h2>
          <div className="flex items-center gap-4">
            <ResetForm action={resetSiteContent} area="hero" label="히어로 전체를 기본값으로 되돌리기" />
            <form action={addSlide}><button className="btn-navy btn-sm" data-testid="add-slide">+ 슬라이드 추가</button></form>
          </div>
        </div>
        <p className="text-xs text-ink-subtle">제목 둘째 줄에서 <code className="rounded bg-surface px-1">**강조할 말**</code>처럼 별표 두 개로 감싸면 포인트 색상으로 표시됩니다. 꺼둔 슬라이드는 사이트에 나오지 않습니다.</p>
        {hero.slides.map((s, i) => (
          <div key={s.id} className="card grid gap-4 p-6" data-testid="slide-card">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-bold">슬라이드 {i + 1} {!s.enabled && <span className="ml-1 rounded bg-surface px-2 py-0.5 text-xs font-semibold text-ink-subtle">숨김</span>}</h3>
              <RowOps action={slideOp} id={s.id} first={i === 0} last={i === hero.slides.length - 1} canDelete={hero.slides.length > 1} />
            </div>
            <form action={saveSlide} className="grid gap-4">
              <input type="hidden" name="id" value={s.id} />
              <L10nField name="eyebrow" label="작은 머리글" value={s.eyebrow} max={80} />
              <L10nField name="title1" label="제목 첫째 줄" value={s.title1} max={80} />
              <L10nField name="title2" label="제목 둘째 줄" value={s.title2} max={80} help="**강조**" />
              <L10nField name="desc" label="설명" value={s.desc} max={300} textarea />
              <div className="grid gap-2"><span className="label mb-0">버튼</span><ButtonListEditor initial={s.buttons} max={4} testId="slide-buttons" /></div>
              <ImagePicker name="bgImage" label="이 슬라이드 전용 배경 이미지 (선택)" defaultValue={s.bgImage} media={media} help="넣으면 이 슬라이드가 보일 때 히어로 배경 위에 나타납니다." />
              <div className="flex flex-wrap items-center gap-4">
                <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="enabled" defaultChecked={s.enabled} />사이트에 보이기</label>
                <button className="btn-navy" data-testid="save-slide">슬라이드 저장</button>
              </div>
            </form>
          </div>
        ))}
      </section>
    </div>
  );
}
