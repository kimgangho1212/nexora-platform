import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/routing";
import { db, ready } from "@/lib/demo/store";
import { CONSULTATION_STATUSES } from "@/lib/types";
import { formatDate } from "@/lib/utils";

export default async function AdminConsultations({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<{ q?: string; status?: string }> }) {
  await ready();
  const { locale } = await params;
  const { q = "", status = "" } = await searchParams;
  const ts = await getTranslations("status");
  const tcs = await getTranslations("consult.services");
  const needle = q.toLowerCase();
  const list = db().consultations.filter((c) => (!status || c.status === status) && (!needle || [c.ticket, c.name, c.email, c.company ?? "", c.message].join(" ").toLowerCase().includes(needle)));
  return (
    <div className="grid gap-5">
      <h1 className="text-2xl font-extrabold">상담 관리</h1>
      <form className="flex flex-wrap gap-2" role="search">
        <input name="q" defaultValue={q} placeholder="접수번호, 이름, 이메일, 내용 검색" className="input max-w-sm" />
        <select name="status" defaultValue={status} className="input w-auto"><option value="">전체 상태</option>{CONSULTATION_STATUSES.map((s) => <option key={s} value={s}>{ts(s)}</option>)}</select>
        <button className="btn-navy btn-sm">검색</button>
      </form>
      <div className="card overflow-x-auto">
        <table className="w-full min-w-[760px] text-left text-sm">
          <thead className="bg-surface text-xs uppercase text-ink-subtle"><tr><th className="px-4 py-3">접수번호</th><th className="px-4 py-3">신청자</th><th className="px-4 py-3">서비스</th><th className="px-4 py-3">상태</th><th className="px-4 py-3">담당자</th><th className="px-4 py-3">접수일</th></tr></thead>
          <tbody className="divide-y divide-line">
            {list.map((c) => (
              <tr key={c.id} className="hover:bg-surface">
                <td className="px-4 py-3"><Link href={`/admin/consultations/${c.id}`} className="font-mono font-bold text-primary">{c.ticket}</Link>{c.isDemo && <span className="ml-2 rounded bg-gold-soft px-1.5 text-[11px] font-bold text-gold-dark">DEMO</span>}</td>
                <td className="px-4 py-3">{c.name}<br /><span className="text-xs text-ink-subtle">{c.company ?? ""}</span></td>
                <td className="px-4 py-3">{tcs.has(c.service) ? tcs(c.service) : c.service}</td>
                <td className="px-4 py-3"><span className="rounded-full bg-primary-soft px-2.5 py-0.5 text-xs font-bold text-primary">{ts(c.status)}</span></td>
                <td className="px-4 py-3">{c.assignee ?? <span className="text-ink-subtle">미배정</span>}</td>
                <td className="px-4 py-3 text-ink-subtle">{formatDate(c.createdAt, locale)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {list.length === 0 && <p className="p-6 text-center text-ink-muted">결과가 없습니다.</p>}
      </div>
    </div>
  );
}
