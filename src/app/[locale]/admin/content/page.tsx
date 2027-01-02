import { Link } from "@/i18n/routing";
import { db, ready } from "@/lib/demo/store";
import { POST_CATEGORIES } from "@/lib/demo/content";
import { deleteFaq, deletePost, saveFaq, savePost, updatePostStatus } from "@/app/actions/admin";
import { ConfirmSubmit } from "@/components/admin/ConfirmSubmit";

const ST = { draft: "초안", review: "검토 중", published: "공개" } as const;

export default async function AdminContent({ searchParams }: { searchParams: Promise<{ edit?: string }> }) {
  await ready();
  const { edit } = await searchParams;
  const d = db();
  const editing = edit ? d.posts.find((p) => p.slug === edit) : undefined;
  return (
    <div className="grid gap-6">
      <h1 className="text-2xl font-extrabold">콘텐츠 관리</h1>
      <p className="rounded-lg bg-gold-soft px-4 py-3 text-sm text-gold-dark">법률·세무·인증 관련 내용은 전문가 검토 후 공개하세요. 새 글은 항상 &apos;초안&apos;으로 저장되며, 공개는 별도로 지정해야 합니다.</p>

      <section className="card overflow-x-auto p-5">
        <h2 className="mb-3 font-bold">블로그 · 비즈니스 정보 ({d.posts.length})</h2>
        <table className="w-full min-w-[720px] text-left text-sm">
          <thead className="bg-surface text-xs text-ink-subtle"><tr><th className="px-3 py-2">제목</th><th className="px-3 py-2">카테고리</th><th className="px-3 py-2">상태</th><th className="px-3 py-2"></th></tr></thead>
          <tbody className="divide-y divide-line">
            {d.posts.map((p) => (
              <tr key={p.slug}>
                <td className="px-3 py-2 font-semibold">{p.title.ko}{p.isDemo && <span className="ml-1 rounded bg-gold-soft px-1.5 text-[11px] font-bold text-gold-dark">DEMO</span>}</td>
                <td className="px-3 py-2 text-ink-muted">{POST_CATEGORIES.find((c) => c.slug === p.category)?.name.ko}</td>
                <td className="px-3 py-2">
                  <form action={updatePostStatus} className="flex gap-1"><input type="hidden" name="slug" value={p.slug} />
                    <select name="status" defaultValue={p.status} className="input min-h-[34px] w-auto py-0 text-xs">{Object.entries(ST).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
                    <button className="btn-outline btn-sm min-h-[34px] px-2 text-xs">변경</button>
                  </form>
                </td>
                <td className="px-3 py-2"><div className="flex items-center gap-3"><Link href={`/admin/content?edit=${p.slug}#editor`} className="text-xs font-semibold text-primary">편집</Link><form action={deletePost}><input type="hidden" name="slug" value={p.slug} /><ConfirmSubmit message={`'${p.title.ko}' 글을 삭제할까요? 되돌릴 수 없습니다.`} testId={`post-delete-${p.slug}`} /></form></div></td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section id="editor" className="card scroll-mt-6 p-5">
        <h2 className="mb-3 font-bold">{editing ? `글 편집: ${editing.title.ko}` : "새 글 작성"}</h2>
        <form action={savePost} className="grid gap-3 md:grid-cols-2" key={editing?.slug ?? "new"}>
          <label className="grid gap-1 text-sm"><span className="label mb-0">슬러그 (영문)</span><input name="slug" defaultValue={editing?.slug} readOnly={!!editing} className="input" /></label>
          <label className="grid gap-1 text-sm"><span className="label mb-0">카테고리</span><select name="category" defaultValue={editing?.category} className="input">{POST_CATEGORIES.map((c) => <option key={c.slug} value={c.slug}>{c.name.ko}</option>)}</select></label>
          <label className="grid gap-1 text-sm"><span className="label mb-0">제목 (한국어) *</span><input name="titleKo" required defaultValue={editing?.title.ko} className="input" /></label>
          <label className="grid gap-1 text-sm"><span className="label mb-0">제목 (中文)</span><input name="titleZh" defaultValue={editing?.title.zh} className="input" /></label>
          <label className="grid gap-1 text-sm"><span className="label mb-0">본문 (한국어, 빈 줄로 문단 구분)</span><textarea name="bodyKo" rows={10} defaultValue={editing?.body.ko.join("\n\n")} className="input py-2" /></label>
          <label className="grid gap-1 text-sm"><span className="label mb-0">본문 (中文)</span><textarea name="bodyZh" rows={10} defaultValue={editing?.body.zh.join("\n\n")} className="input py-2" /></label>
          <button className="btn-navy md:col-span-2">저장</button>
        </form>
      </section>

      <section className="card p-5">
        <h2 className="mb-3 font-bold">FAQ ({d.faqs.length})</h2>
        <ul className="grid gap-3">
          {d.faqs.map((f) => (
            <li key={f.id}>
              <details className="rounded-lg border border-line p-3">
                <summary className="cursor-pointer text-sm font-semibold">{f.q.ko}</summary>
                <form action={saveFaq} className="mt-3 grid gap-2 md:grid-cols-2">
                  <input type="hidden" name="id" value={f.id} />
                  <input name="qKo" defaultValue={f.q.ko} className="input" aria-label="질문 한국어" />
                  <input name="qZh" defaultValue={f.q.zh} className="input" aria-label="질문 중국어" />
                  <textarea name="aKo" defaultValue={f.a.ko} rows={3} className="input py-2" aria-label="답변 한국어" />
                  <textarea name="aZh" defaultValue={f.a.zh} rows={3} className="input py-2" aria-label="답변 중국어" />
                  <button className="btn-outline btn-sm md:col-span-2">저장</button>
                </form>
                <form action={deleteFaq} className="mt-2 flex justify-end"><input type="hidden" name="id" value={f.id} /><ConfirmSubmit message="이 FAQ를 삭제할까요?" /></form>
              </details>
            </li>
          ))}
        </ul>
        <form action={saveFaq} className="mt-5 grid gap-2 border-t border-line pt-5 md:grid-cols-2">
          <p className="text-sm font-bold md:col-span-2">새 FAQ</p>
          <input name="qKo" placeholder="질문 (한국어)" className="input" /><input name="qZh" placeholder="问题（中文）" className="input" />
          <textarea name="aKo" placeholder="답변 (한국어)" rows={3} className="input py-2" /><textarea name="aZh" placeholder="回答（中文）" rows={3} className="input py-2" />
          <button className="btn-navy btn-sm md:col-span-2">추가</button>
        </form>
      </section>
    </div>
  );
}
