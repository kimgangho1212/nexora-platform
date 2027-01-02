import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/routing";
import { HBar } from "@/components/admin/Charts";
import { db, ready, recentAudit } from "@/lib/demo/store";
import { isLiveMode } from "@/lib/repo";
import { formatDate, formatKRW } from "@/lib/utils";
import { revenueSummary } from "@/lib/payments/service";
import { getCurrentUser } from "@/lib/auth";

export default async function AdminHome({ params }: { params: Promise<{ locale: string }> }) {
  await ready();
  const { locale } = await params;
  const ts = await getTranslations("status");
  const tcs = await getTranslations("consult.services");
  const d = db();
  const audit = await recentAudit(10);
  const weekAgo = Date.now() - 7 * 86400000;
  const real = d.consultations.filter((c) => !c.isDemo);
  const all = d.consultations;
  const inProgress = all.filter((c) => ["reviewing", "quoting", "approved", "awaiting_payment", "in_progress", "result_review"].includes(c.status)).length;
  const completed = all.filter((c) => c.status === "completed").length;
  const converted = all.filter((c) => ["approved", "awaiting_payment", "in_progress", "result_review", "completed"].includes(c.status)).length;
  const viewer = await getCurrentUser();
  const owner = viewer?.role === "admin";
  const rev = revenueSummary();
  const kpis = [
    { label: "신규 회원 (7일)", value: d.users.filter((u) => new Date(u.createdAt).getTime() > weekAgo).length },
    { label: "기업 회원", value: d.users.filter((u) => u.role === "kr_company" || u.role === "cn_company").length },
    { label: "상담 신청 (전체)", value: all.length, sub: `실제 ${real.length} · 데모 ${all.length - real.length}` },
    { label: "승인 대기 회원", value: d.users.filter((u) => u.approval === "pending").length },
    { label: "진행 중 업무", value: inProgress },
    { label: "완료 업무", value: completed },
    { label: "상담 → 승인 전환율", value: all.length ? `${Math.round((converted / all.length) * 100)}%` : "—" },
    // Company-wide revenue is for the owner admin only; staff see customer-level amounts instead.
    ...(owner ? [
      { label: "결제 완료 매출 (실제)", value: formatKRW(rev.realRevenue), sub: `테스트 결제 ${formatKRW(rev.testRevenue)} 별도` },
      { label: "월 반복 매출 (MRR)", value: formatKRW(rev.mrr), sub: `구독 ${rev.realSubs} · 테스트 구독 ${rev.testSubs}` },
    ] : []),
  ];
  const byService = Object.entries(all.reduce<Record<string, number>>((acc, c) => ((acc[c.service] = (acc[c.service] ?? 0) + 1), acc), {})).map(([k, v]) => ({ name: tcs.has(k) ? tcs(k) : k, value: v }));
  const bySource = Object.entries(
    all.reduce<Record<string, number>>((acc, c) => {
      let src = c.isDemo ? "DEMO" : "direct";
      try { if (c.details.source) { const s = JSON.parse(c.details.source); src = s.utm_source || s.ref || "direct"; } } catch { /* ignore */ }
      acc[src] = (acc[src] ?? 0) + 1;
      return acc;
    }, {}),
  ).map(([name, value]) => ({ name, value }));
  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div><h1 className="text-2xl font-extrabold">대시보드</h1><p className="text-sm text-ink-muted">{isLiveMode() ? "운영 모드" : "데모 모드: 데모 데이터와 실제 입력 데이터를 구분해 집계합니다."}</p></div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpis.map((k) => (
          <div key={k.label} className="card p-5"><p className="text-sm text-ink-subtle">{k.label}</p><p className="mt-2 text-2xl font-extrabold text-navy">{k.value}</p>{k.sub && <p className="mt-1 text-xs text-ink-subtle">{k.sub}</p>}</div>
        ))}
      </div>
      <div className="grid gap-6 xl:grid-cols-2">
        <section className="card p-5"><h2 className="mb-3 font-bold">서비스별 상담 수</h2><HBar data={byService} /></section>
        <section className="card p-5"><h2 className="mb-3 font-bold">고객 유입 경로 (UTM / 리퍼러)</h2><HBar data={bySource} /></section>
      </div>
      <section className="card p-5">
        <div className="mb-3 flex items-center justify-between"><h2 className="font-bold">최근 상담</h2><Link href="/admin/consultations" className="text-sm font-semibold text-primary">전체 보기 →</Link></div>
        <ul className="divide-y divide-line">
          {all.slice(0, 6).map((c) => (
            <li key={c.id} className="flex flex-wrap items-center gap-3 py-3 text-sm">
              <Link href={`/admin/consultations/${c.id}`} className="font-mono font-bold text-primary">{c.ticket}</Link>
              <span>{c.name}</span>{c.isDemo && <span className="rounded bg-gold-soft px-1.5 text-[11px] font-bold text-gold-dark">DEMO</span>}
              <span className="text-ink-subtle">{tcs.has(c.service) ? tcs(c.service) : c.service}</span>
              <span className="ml-auto rounded-full bg-primary-soft px-2.5 py-0.5 text-xs font-bold text-primary">{ts(c.status)}</span>
              <span className="text-xs text-ink-subtle">{formatDate(c.createdAt, locale)}</span>
            </li>
          ))}
        </ul>
      </section>
      <section className="card p-5">
        <h2 className="mb-3 font-bold">관리자 작업 이력</h2>
        {audit.length === 0 ? <p className="text-sm text-ink-muted">아직 기록이 없습니다.</p> : (
          <ul className="grid gap-1 text-sm">{audit.map((a) => <li key={a.id} className="flex gap-3"><span className="w-40 shrink-0 text-ink-subtle">{new Date(a.at).toLocaleString("ko-KR")}</span><span className="font-semibold">{a.action}</span><span className="text-ink-muted">{a.target}</span><span className="ml-auto text-ink-subtle">{a.actor}</span></li>)}</ul>
        )}
      </section>
    </div>
  );
}
