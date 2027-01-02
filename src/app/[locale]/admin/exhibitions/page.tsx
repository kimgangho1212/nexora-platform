import { Link } from "@/i18n/routing";
import { db, ready } from "@/lib/demo/store";
import { deleteExhibition } from "@/app/actions/admin";
import { formatDate } from "@/lib/utils";

export default async function AdminExhibitions({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<{ saved?: string }> }) {
  await ready();
  const { locale } = await params;
  const { saved } = await searchParams;
  const list = [...db().exhibitions].sort((a, b) => (a.startDate ?? "9999").localeCompare(b.startDate ?? "9999"));
  return (
    <div className="grid gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-extrabold">전시회 관리 <span className="text-base font-medium text-ink-subtle">({list.length})</span></h1>
        <Link href="/admin/exhibitions/new" className="btn-navy btn-sm" data-testid="new-exhibition">전시회 등록</Link>
      </div>
      <p className="rounded-lg bg-gold-soft px-4 py-3 text-sm text-gold-dark">{db().settings.exhibitionsPublic ? "지금은 모든 방문자가 박람회 정보를 볼 수 있습니다." : "지금은 승인된 기업회원만 박람회 정보를 볼 수 있습니다."} 공개 범위는 홈페이지 설정에서 바꿉니다. 일정은 주최 측 공식 발표를 확인한 뒤에만 확정으로 표시하세요.</p>
      {saved && <p className="rounded-lg bg-emerald-50 p-3 text-sm text-success" role="status">저장되었습니다.</p>}
      <div className="card overflow-x-auto">
        <table className="w-full min-w-[820px] text-left text-sm">
          <thead className="bg-surface text-xs text-ink-subtle"><tr><th className="px-4 py-3">국가</th><th className="px-4 py-3">전시회</th><th className="px-4 py-3">일정</th><th className="px-4 py-3">도시</th><th className="px-4 py-3">공개</th><th className="px-4 py-3"></th></tr></thead>
          <tbody className="divide-y divide-line">
            {list.map((e) => (
              <tr key={e.id} className="align-top" data-testid="admin-exhibition-row">
                <td className="px-4 py-3">{e.country === "KR" ? "한국" : "중국"}</td>
                <td className="px-4 py-3"><span className="font-semibold text-navy">{e.name.ko}</span>{e.isDemo && <span className="ml-1 rounded bg-gold-soft px-1.5 text-[11px] font-bold text-gold-dark">샘플</span>}<br /><span className="text-xs text-ink-subtle">{e.name.zh}</span></td>
                <td className="px-4 py-3">{e.startDate ? `${formatDate(e.startDate, locale)}${e.endDate && e.endDate !== e.startDate ? ` ~ ${formatDate(e.endDate, locale)}` : ""}` : <span className="text-ink-subtle">날짜 미입력</span>}<br /><span className={`text-xs font-semibold ${e.scheduleStatus === "confirmed" ? "text-success" : "text-gold-dark"}`}>{e.scheduleStatus === "confirmed" ? "공식 확인 완료" : "일정 확인 필요"}</span></td>
                <td className="px-4 py-3">{e.city.ko}</td>
                <td className="px-4 py-3">{e.isPublic ? "공개" : <span className="text-ink-subtle">비공개</span>}</td>
                <td className="px-4 py-3"><div className="flex items-center gap-3"><Link href={`/admin/exhibitions/${e.id}/edit`} className="btn-outline btn-sm min-h-[32px] text-xs">수정</Link><form action={deleteExhibition}><input type="hidden" name="id" value={e.id} /><button className="text-xs font-semibold text-danger hover:underline">삭제</button></form></div></td>
              </tr>
            ))}
          </tbody>
        </table>
        {list.length === 0 && <p className="p-6 text-center text-ink-muted">등록된 전시회가 없습니다.</p>}
      </div>
    </div>
  );
}
