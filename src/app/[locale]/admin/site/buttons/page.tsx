import { siteContent } from "@/lib/repo";
import { resetSiteContent, saveContactButtons, saveServiceCard, serviceOp } from "@/app/actions/site";
import { ImagePicker } from "@/components/admin/site/ImagePicker";
import { ButtonListEditor } from "@/components/admin/site/ButtonListEditor";
import { L10nField, ResetForm, RowOps } from "@/components/admin/site/Fields";
import { mediaOptions } from "@/components/admin/site/cms";
import { Icon, ICON_NAMES } from "@/components/Icon";
import { ready } from "@/lib/demo/store";

export default async function AdminSiteButtons() {
  await ready();
  const c = siteContent();
  const media = mediaOptions();
  return (
    <div className="grid gap-6">
      <form action={saveContactButtons} className="card grid gap-4 p-6" data-testid="contact-buttons-form">
        <h2 className="font-bold">하단 상담 배너 버튼</h2>
        <p className="text-xs text-ink-subtle">홈 맨 아래 어두운 상담 배너의 버튼입니다. 추가·삭제·순서 변경 후 저장하세요. 히어로 슬라이드 버튼은 &apos;히어로·슬라이드&apos; 탭에서 바꿉니다.</p>
        <ButtonListEditor initial={c.contactButtons} max={4} testId="contact-buttons-editor" />
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="floatingButtons" defaultChecked={c.floatingButtons} />오른쪽 아래 떠 있는 상담·맨 위로 버튼 보이기 (PC)</label>
        <button className="btn-navy justify-self-start" data-testid="save-contact-buttons">버튼 저장</button>
      </form>

      <section className="grid gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-bold">핵심 서비스 카드 <span className="text-sm font-medium text-ink-subtle">({c.services.length}/16)</span></h2>
          <div className="flex items-center gap-4">
            <ResetForm action={resetSiteContent} area="buttons" label="버튼·카드를 기본값으로 되돌리기" />
            <form action={serviceOp}><input type="hidden" name="op" value="add" /><button className="btn-navy btn-sm" data-testid="add-service">+ 카드 추가</button></form>
          </div>
        </div>
        <div className="grid gap-4 lg:grid-cols-2">
          {c.services.map((s, i) => (
            <div key={s.id} className="card grid gap-4 p-5" data-testid="service-admin-card">
              <div className="flex items-center justify-between gap-2">
                <h3 className="flex items-center gap-2 font-bold"><Icon name={s.icon} className="h-4 w-4 text-gold-dark" />{s.title.ko}{!s.enabled && <span className="rounded bg-surface px-2 py-0.5 text-xs font-semibold text-ink-subtle">숨김</span>}</h3>
                <RowOps action={serviceOp} id={s.id} first={i === 0} last={i === c.services.length - 1} />
              </div>
              <form action={saveServiceCard} className="grid gap-3">
                <input type="hidden" name="id" value={s.id} />
                <L10nField name="title" label="제목" value={s.title} max={60} />
                <L10nField name="desc" label="설명" value={s.desc} max={200} textarea />
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="grid gap-1 text-sm"><span className="label mb-0">링크</span><input name="href" defaultValue={s.href} className="input font-mono text-xs" /></label>
                  <label className="grid gap-1 text-sm"><span className="label mb-0">아이콘</span><select name="icon" defaultValue={s.icon} className="input">{ICON_NAMES.map((n) => <option key={n} value={n}>{n}</option>)}</select></label>
                </div>
                <ImagePicker name="image" label="카드 배경 사진 (선택)" defaultValue={s.image} media={media} help="비워두면 기본 디자인(3D 이미지, 새로 추가한 카드는 아이콘)으로 보입니다." />
                <div className="flex items-center gap-4">
                  <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="enabled" defaultChecked={s.enabled} />보이기</label>
                  <button className="btn-navy btn-sm">저장</button>
                </div>
              </form>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
