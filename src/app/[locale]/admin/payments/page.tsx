import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/routing";
import { adminAdjustUsage, adminCancelPending, adminConfirmManual, adminRefund } from "@/app/actions/payment";
import { db, ready } from "@/lib/demo/store";
import { getCurrentUser } from "@/lib/auth";
import { getProvider } from "@/lib/payments/provider";
import { customerPaymentSummaries, refreshSubscription, remainingQuota, revenueSummary } from "@/lib/payments/service";
import type { PaymentStatus } from "@/lib/types";
import { formatDate, formatKRW, tr } from "@/lib/utils";

type SP = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";
const STATUSES: PaymentStatus[] = ["pending", "test", "paid", "failed", "cancelled", "refunded"];

export default async function AdminPayments({ searchParams }: { searchParams: Promise<SP> }) {
  await ready();
  const sp = await searchParams;
  const status = one(sp.status);
  const q = one(sp.q).trim().toLowerCase();
  const tp = await getTranslations("payment");
  const d = db();
  const users = new Map(d.users.map((u) => [u.id, u]));
  const list = d.payments.filter((p) => (!status || p.status === status) && (!q || p.orderId.toLowerCase().includes(q) || (users.get(p.userId)?.email ?? "").includes(q)));
  const viewer = await getCurrentUser();
  const owner = viewer?.role === "admin";
  const r = revenueSummary();
  const subs = d.subscriptions.map((s) => refreshSubscription(s));
  const live = getProvider().live;
  const customers = customerPaymentSummaries();
  const kpis = !owner ? [
    { label: "결제 대기", value: `${r.pending}건` },
  ] : [
    { label: "결제 완료 매출 (실제)", value: formatKRW(r.realRevenue), sub: "환불 차감 · 테스트 제외" },
    { label: "테스트 결제 합계", value: formatKRW(r.testRevenue), sub: "매출에 포함하지 않음" },
    { label: "월 반복 매출 (MRR)", value: formatKRW(r.mrr), sub: `테스트 구독 기준 ${formatKRW(r.testMrr)}` },
    { label: "구독 회원", value: `${r.realSubs}`, sub: `테스트 구독 ${r.testSubs}` },
    { label: "결제 대기", value: `${r.pending}건` },
  ];
  return (
    <div className="grid gap-6">
      <div>
        <h1 className="text-2xl font-extrabold">결제·구독 관리</h1>
        <p className="text-sm text-ink-muted">결제 방식: {live ? "토스페이먼츠 실제 결제" : "테스트 결제 (PG 계약 전, 실제 돈이 오가지 않음)"}</p>
      </div>
      {!owner && <p className="rounded-lg border border-gold/40 bg-gold-soft px-4 py-3 text-sm text-gold-dark" data-testid="staff-payments-note">직원 계정은 회사 전체 매출 합계를 볼 수 없고, 환불·입금 확인처럼 금액을 바꾸는 작업도 관리자만 할 수 있어요. 거래처별 결제·구독 내역은 아래와 문의함에서 볼 수 있어요.</p>}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        {kpis.map((k) => <div key={k.label} className="card p-5"><p className="text-sm text-ink-subtle">{k.label}</p><p className="mt-2 text-xl font-extrabold text-navy">{k.value}</p>{k.sub && <p className="mt-1 text-xs text-ink-subtle">{k.sub}</p>}</div>)}
      </div>

      <section className="card p-5" data-testid="customer-summary">
        <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-bold">거래처별 결제 현황 ({customers.length})</h2>
          <p className="text-xs text-ink-subtle">거래처를 누르면 요금제별 결제 내역을 볼 수 있습니다. 테스트 결제는 매출에 넣지 않습니다.</p>
        </div>
        {customers.length === 0 ? <p className="text-sm text-ink-muted">아직 결제한 거래처가 없습니다.</p> : (
          <ul className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
            {customers.map((c) => {
              const u = users.get(c.userId);
              return (
                <li key={c.userId}>
                  <Link href={`/admin/payments/customers/${c.userId}`} className="group flex h-full items-start justify-between gap-3 rounded-xl border border-line p-4 transition hover:border-gold hover:bg-surface" data-testid="customer-link">
                    <div className="min-w-0">
                      <p className="truncate font-bold group-hover:text-gold-dark">{u?.companyName || u?.name || "탈퇴/삭제된 회원"}</p>
                      <p className="truncate text-xs text-ink-subtle">{u?.companyName ? `${u.name} · ` : ""}{u?.email}</p>
                      <p className="mt-2 text-xs text-ink-muted">{c.count}건{c.plans.length > 0 && ` · ${c.plans.join(", ")}`}{c.pending > 0 && ` · 대기 ${c.pending}`} · 최근 {formatDate(c.lastAt)}</p>
                    </div>
                    <div className="shrink-0 text-right">
                      <p className="text-sm font-extrabold text-navy">{formatKRW(c.realTotal)}</p>
                      <p className="text-[11px] text-ink-subtle">실결제</p>
                      {c.testTotal > 0 && <p className="mt-1 text-[11px] font-semibold text-gold-dark">테스트 {formatKRW(c.testTotal)}</p>}
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section className="card p-5">
        <form className="mb-4 flex flex-wrap gap-2">
          <input name="q" defaultValue={q} placeholder="주문번호 또는 이메일" className="input max-w-xs" />
          <select name="status" defaultValue={status} className="input max-w-[180px]"><option value="">전체 상태</option>{STATUSES.map((s) => <option key={s} value={s}>{tp(`status.${s}`)}</option>)}</select>
          <button className="btn-navy">검색</button>
        </form>
        <h2 className="mb-3 font-bold">결제 내역 ({list.length})</h2>
        {list.length === 0 ? <p className="text-sm text-ink-muted">결제 내역이 없습니다.</p> : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[980px] text-left text-sm">
              <thead className="bg-surface text-ink-subtle"><tr>{["주문", "고객", "유형", "금액", "상태", "처리"].map((h) => <th key={h} className="px-3 py-2 font-semibold">{h}</th>)}</tr></thead>
              <tbody className="divide-y divide-line">
                {list.map((p) => {
                  const u = users.get(p.userId);
                  const left = p.amount - p.refundedAmount;
                  return (
                    <tr key={p.id} className="align-top" data-testid="admin-payment-row">
                      <td className="px-3 py-3"><p className="font-semibold">{tr(p.orderName, "ko")}</p><p className="font-mono text-[11px] text-ink-subtle">{p.orderId}</p><p className="text-xs text-ink-subtle">{formatDate(p.createdAt)} · {p.provider}{p.method ? ` · ${p.method}` : ""}</p></td>
                      <td className="px-3 py-3"><Link href={`/admin/payments/customers/${p.userId}`} className="font-semibold text-primary hover:text-gold-dark hover:underline">{u?.companyName || u?.name || "탈퇴/삭제된 회원"}</Link><p className="text-xs text-ink-subtle">{u?.email}</p></td>
                      <td className="px-3 py-3">{tp(`kind.${p.kind}`)}{p.consultationId && <Link href={`/admin/consultations/${p.consultationId}`} className="block text-xs text-primary">상담 보기</Link>}</td>
                      <td className="px-3 py-3 whitespace-nowrap"><p className="font-bold">{formatKRW(p.amount)}</p><p className="text-xs text-ink-subtle">공급가 {formatKRW(p.supplyAmount)} · VAT {formatKRW(p.vatAmount)}</p>{p.refundedAmount > 0 && <p className="text-xs text-danger">환불 {formatKRW(p.refundedAmount)}</p>}</td>
                      <td className="px-3 py-3"><span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${p.status === "test" ? "bg-gold-soft text-gold-dark" : p.status === "paid" ? "bg-green-50 text-success" : "bg-surface text-ink-muted"}`} data-testid="admin-payment-status">{tp(`status.${p.status}`)}</span>{p.failureReason && <p className="mt-1 max-w-[160px] text-xs text-danger">{p.failureReason}</p>}</td>
                      <td className="px-3 py-3">
                        {p.status === "pending" && (
                          <div className="flex flex-wrap gap-1">
                            {owner && <form action={adminConfirmManual}><input type="hidden" name="orderId" value={p.orderId} /><button className="btn-outline btn-sm" title="계좌이체 입금을 확인한 경우">입금 확인</button></form>}
                            <form action={adminCancelPending}><input type="hidden" name="orderId" value={p.orderId} /><button className="btn-outline btn-sm">주문 취소</button></form>
                          </div>
                        )}
                        {owner && (p.status === "paid" || p.status === "test") && left > 0 && (
                          <form action={adminRefund} className="flex flex-wrap gap-1" data-testid="refund-form">
                            <input type="hidden" name="orderId" value={p.orderId} />
                            <input name="amount" type="number" min={1} max={left} defaultValue={left} aria-label="환불 금액" className="input min-h-[36px] w-28 text-sm" />
                            <input name="reason" placeholder="환불 사유" aria-label="환불 사유" className="input min-h-[36px] w-32 text-sm" />
                            <button className="btn-outline btn-sm text-danger">환불</button>
                          </form>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="card p-5">
        <h2 className="mb-3 font-bold">구독 회원 ({subs.length})</h2>
        {subs.length === 0 ? <p className="text-sm text-ink-muted">구독 회원이 없습니다.</p> : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[860px] text-left text-sm">
              <thead className="bg-surface text-ink-subtle"><tr>{["회원", "플랜", "상태", "이번 달 사용", "다음 결제/종료", "사용량 조정"].map((h) => <th key={h} className="px-3 py-2 font-semibold">{h}</th>)}</tr></thead>
              <tbody className="divide-y divide-line">
                {subs.map((s) => (
                  <tr key={s.id}>
                    <td className="px-3 py-3"><Link href={`/admin/payments/customers/${s.userId}`} className="text-primary hover:text-gold-dark hover:underline">{users.get(s.userId)?.email}</Link></td>
                    <td className="px-3 py-3 font-semibold">{s.planCode} · {s.cycle === "yearly" ? "연간" : "월간"}{s.isTest && <span className="ml-1 rounded bg-gold-soft px-1.5 text-[11px] font-bold text-gold-dark">테스트</span>}</td>
                    <td className="px-3 py-3">{{ active: "이용 중", cancel_scheduled: "해지 예약", cancelled: "해지됨", expired: "만료" }[s.status]}</td>
                    <td className="px-3 py-3">{s.quota - remainingQuota(s)} / {s.quota}</td>
                    <td className="px-3 py-3">{formatDate(s.nextBillingAt)}</td>
                    <td className="px-3 py-3">
                      <form action={adminAdjustUsage} className="flex gap-1">
                        <input type="hidden" name="subscriptionId" value={s.id} />
                        <input name="delta" type="number" min={-10} max={10} defaultValue={-1} aria-label="조정 횟수 (음수는 복구)" className="input min-h-[36px] w-20 text-sm" />
                        <input name="note" placeholder="사유" aria-label="사유" className="input min-h-[36px] w-28 text-sm" />
                        <button className="btn-outline btn-sm">적용</button>
                      </form>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <p className="mt-3 text-xs text-ink-subtle">조정 값이 -1이면 이용 횟수 1회를 돌려주고, +1이면 1회를 차감합니다. 모든 조정은 작업 이력에 남습니다.</p>
      </section>
    </div>
  );
}
