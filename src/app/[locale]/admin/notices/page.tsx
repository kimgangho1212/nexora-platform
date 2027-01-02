import { deleteNotice, saveNotice } from "@/app/actions/operations";
import { Area, Input, PageTitle, Saved, type SP } from "@/components/admin/fields";
import { ConfirmSubmit } from "@/components/admin/ConfirmSubmit";
import { db, ready } from "@/lib/demo/store";
import type { Notice } from "@/lib/types";
import { formatDate } from "@/lib/utils";

function NoticeForm({ n }: { n?: Notice }) {
  return (
    <form action={saveNotice} className="grid gap-3 md:grid-cols-2" data-testid={n ? undefined : "notice-form"}>
      {n && <input type="hidden" name="id" value={n.id} />}
      <Input name="titleKo" label="제목 (한국어)" value={n?.title.ko} required /><Input name="titleZh" label="제목 (중국어)" value={n?.title.zh} />
      <Area name="bodyKo" label="내용 (한국어)" value={n?.body.ko} rows={6} required /><Area name="bodyZh" label="내용 (중국어)" value={n?.body.zh} rows={6} />
      <div className="flex flex-wrap gap-5 text-sm md:col-span-2">
        <label className="flex items-center gap-2"><input type="checkbox" name="published" defaultChecked={n?.published} className="h-4 w-4" />사이트에 공개</label>
        <label className="flex items-center gap-2"><input type="checkbox" name="pinned" defaultChecked={n?.pinned} className="h-4 w-4" />맨 위에 고정</label>
      </div>
      <button className="btn-navy btn-sm w-fit">{n ? "저장" : "등록"}</button>
    </form>
  );
}

export default async function AdminNotices({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: SP }) {
  await ready();
  const { locale } = await params;
  const list = db().notices;
  return (
    <div className="grid gap-6">
      <PageTitle title="공지사항 관리" desc="고객센터의 공지사항에 표시됩니다. 중국어를 비워 두면 한국어 내용이 함께 쓰입니다." />
      <Saved sp={await searchParams} />
      <section className="card p-5"><h2 className="mb-3 font-bold">새 공지</h2><NoticeForm /></section>
      <section className="card p-5">
        <h2 className="mb-3 font-bold">등록된 공지 ({list.length})</h2>
        {list.length === 0 && <p className="text-sm text-ink-muted">아직 등록된 공지가 없습니다.</p>}
        <ul className="grid gap-3">
          {list.map((n) => (
            <li key={n.id}>
              <details className="rounded-lg border border-line p-3">
                <summary className="cursor-pointer text-sm"><strong>{n.title.ko}</strong> <span className="ml-2 text-xs text-ink-subtle">{n.published ? `공개 · ${formatDate(n.publishedAt, locale)}` : "비공개"}{n.pinned ? " · 고정" : ""}</span></summary>
                <div className="mt-3"><NoticeForm n={n} /></div>
                <form action={deleteNotice} className="mt-2 flex justify-end"><input type="hidden" name="id" value={n.id} /><ConfirmSubmit message="이 공지를 삭제할까요?" /></form>
              </details>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
