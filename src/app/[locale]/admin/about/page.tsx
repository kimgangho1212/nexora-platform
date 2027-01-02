import { saveAbout, saveNetwork } from "@/app/actions/operations";
import { Area, Input, PageTitle, Saved, type SP } from "@/components/admin/fields";
import { ConfirmSubmit } from "@/components/admin/ConfirmSubmit";
import { ImagePicker } from "@/components/admin/site/ImagePicker";
import { db, ready } from "@/lib/demo/store";
import { mediaUrl } from "@/lib/site/media";
import { Link } from "@/i18n/routing";

export default async function AdminAbout({ searchParams }: { searchParams: SP }) {
  await ready();
  const a = db().about;
  const media = db().media.map((m) => ({ url: mediaUrl(m), name: m.originalName, width: m.width, height: m.height }));
  const text = [["purpose", "설립 목적"], ["role", "에이전시 역할"], ["vision", "사업 비전"]] as const;
  return (
    <div className="grid gap-6">
      <PageTitle title="회사소개 관리" desc="대표자, 협력 네트워크처럼 사실 확인이 필요한 내용은 비워 두었습니다. 실제 정보만 등록해 주세요." />
      <Saved sp={await searchParams} />
      <p className="text-sm text-ink-muted">연락처와 사업자 정보는 <Link href="/admin/settings" className="font-semibold text-primary underline">홈페이지 설정</Link>에서 수정합니다.</p>

      <form id="ceo" action={saveAbout} className="card grid scroll-mt-6 gap-4 p-6 md:grid-cols-2" data-testid="about-ceo">
        <h2 className="font-bold md:col-span-2">대표자 소개</h2>
        <input type="hidden" name="part" value="ceo" />
        <Input name="nameKo" label="이름 (한국어)" value={a.ceo.name?.ko} /><Input name="nameZh" label="이름 (중국어)" value={a.ceo.name?.zh} />
        <Input name="titleKo" label="직함 (한국어)" value={a.ceo.title?.ko} placeholder="예: 대표" /><Input name="titleZh" label="직함 (중국어)" value={a.ceo.title?.zh} />
        <div className="md:col-span-2"><ImagePicker name="photo" label="사진" defaultValue={a.ceo.photo} media={media} /></div>
        <Area name="messageKo" label="인사말 (한국어)" value={a.ceo.message?.ko} rows={6} /><Area name="messageZh" label="인사말 (중국어)" value={a.ceo.message?.zh} rows={6} />
        <Area name="careerKo" label="경력 (한국어, 한 줄에 하나)" value={a.ceo.career.ko.join("\n")} /><Area name="careerZh" label="경력 (중국어, 한 줄에 하나)" value={a.ceo.career.zh.join("\n")} />
        <Area name="expertiseKo" label="전문 분야 (한국어, 한 줄에 하나)" value={a.ceo.expertise.ko.join("\n")} /><Area name="expertiseZh" label="전문 분야 (중국어, 한 줄에 하나)" value={a.ceo.expertise.zh.join("\n")} />
        <button className="btn-navy md:col-span-2">대표자 소개 저장</button>
      </form>

      <section id="network" className="card grid scroll-mt-6 gap-4 p-6">
        <h2 className="font-bold">협력 네트워크 ({a.network.length})</h2>
        {[...a.network, null].map((n) => (
          <div key={n?.id ?? "new"} className="rounded-lg border border-line p-4">
            <form action={saveNetwork} className="grid gap-3 md:grid-cols-2">
              <p className="text-sm font-bold md:col-span-2">{n ? n.region.ko : "새로 추가"}</p>
              {n && <input type="hidden" name="id" value={n.id} />}
              <Input name="regionKo" label="지역 (한국어)" value={n?.region.ko} required /><Input name="regionZh" label="지역 (중국어)" value={n?.region.zh} />
              <Input name="roleKo" label="역할 (한국어)" value={n?.role.ko} required placeholder="예: 공장 실사" /><Input name="roleZh" label="역할 (중국어)" value={n?.role.zh} />
              <Area name="descKo" label="설명 (한국어)" value={n?.desc?.ko} rows={2} /><Area name="descZh" label="설명 (중국어)" value={n?.desc?.zh} rows={2} />
              <button className="btn-outline btn-sm w-fit">{n ? "저장" : "추가"}</button>
            </form>
            {n && <form action={saveNetwork} className="mt-2 flex justify-end"><input type="hidden" name="op" value="delete" /><input type="hidden" name="id" value={n.id} /><ConfirmSubmit message="이 협력 네트워크 항목을 삭제할까요?" /></form>}
          </div>
        ))}
      </section>

      <form id="text" action={saveAbout} className="card grid scroll-mt-6 gap-4 p-6 md:grid-cols-2">
        <h2 className="font-bold md:col-span-2">소개 글</h2>
        <input type="hidden" name="part" value="text" />
        {text.flatMap(([k, label]) => [
          <Area key={`${k}Ko`} name={`${k}Ko`} label={`${label} (한국어)`} value={a[k].ko} rows={6} />,
          <Area key={`${k}Zh`} name={`${k}Zh`} label={`${label} (중국어)`} value={a[k].zh} rows={6} />,
        ])}
        <button className="btn-navy md:col-span-2">소개 글 저장</button>
      </form>

      {([["values", "핵심 가치"], ["strengths", "회사 경쟁력"]] as const).map(([part, label]) => (
        <form key={part} id={part} action={saveAbout} className="card grid scroll-mt-6 gap-4 p-6">
          <h2 className="font-bold">{label} <span className="text-sm font-normal text-ink-subtle">제목과 설명을 모두 비우면 그 항목은 사라집니다. 최대 8개.</span></h2>
          <input type="hidden" name="part" value={part} />
          {[...a[part], null].slice(0, 8).map((v, i) => (
            <div key={i} className="grid gap-3 rounded-lg border border-line p-4 md:grid-cols-2">
              <Input name={`title${i}Ko`} label="제목 (한국어)" value={v?.title.ko} /><Input name={`title${i}Zh`} label="제목 (중국어)" value={v?.title.zh} />
              <Area name={`desc${i}Ko`} label="설명 (한국어)" value={v?.desc.ko} rows={2} /><Area name={`desc${i}Zh`} label="설명 (중국어)" value={v?.desc.zh} rows={2} />
            </div>
          ))}
          <button className="btn-navy">{label} 저장</button>
        </form>
      ))}
    </div>
  );
}
