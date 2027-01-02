import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/routing";
import { db, ready } from "@/lib/demo/store";
import { customerPaymentSummary, isRealPayment, isSettledTestPayment, refreshSubscription, remainingQuota } from "@/lib/payments/service";
import type { Payment } from "@/lib/types";
import { formatDate, formatKRW, tr } from "@/lib/utils";

function StatusBadge({ p, label }: { p: Payment; label: string }) {
  const tone = p.status === "test" ? "bg-gold-soft text-gold-dark"
    : p.status === "paid" ? "bg-green-50 text-success"
    : p.status === "failed" ? "bg-red-50 text-danger"
    : "bg-surface text-ink-muted";
  return <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-bold ${tone}`} data-testid="customer-payment-status">{label}</span>;
}

/** Real money vs test approval, so the admin never mistakes a test for revenue. */
function MoneyTag({ p }: { p: Payment }) {
  if (isRealPayment(p)) return <span className="rounded bg-navy-900 px-1.5 py-0.5 text-[11px] font-bold text-gold">실결제</span>;
  if (p.isTest) return <span className="rounded bg-gold-soft px-1.5 py-0.5 text-[11px] font-bold text-gold-dark">테스트</span>;
  return null;
}

export default async function AdminCustomerPayments({ params }: { params: Promise<{ userId: string }> }) {
  await ready();
  const { userId } = await params;
  const d = db();
  const user = d.users.find((u) => u.id === userId);
  const payments = d.payments.filter((p) => p.userId === userId).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  if (!user && payments.length === 0) notFound();
  const tp = await getTranslations("payment");
  const sum = customerPaymentSummary(d.payments, userId);
  const subs = d.subscriptions.filter((s) => s.userId === userId).map((s) => refreshSubscription(s));
  const current = subs.find((s) => s.status === "active" || s.status === "cancel_scheduled") ?? null;

  // Totals per plan / item, so "which plan, how much" is answered at a glance.
  const byItem = new Map<string, { name: string; kind: Payment["kind"]; count: number; real: number; test: number }>();
  for (const p of payments) {
    const key = p.kind === "subscription" ? `plan:${p.itemKey}:${p.cycle}` : `${p.kind}:${p.itemKey}`;
    const row = byItem.get(key) ?? { name: tr(p.orderName, "ko"), kind: p.kind, count: 0, real: 0, test: 0 };
    row.count += 1;
    if (isRealPayment(p)) row.real += p.amount - p.refundedAmount;
    if (isSettledTestPayment(p)) row.test += p.amount - p.refundedAmount;
    byItem.set(key, row);
  }
  const items = [...byItem.values()].sort((a, b) => b.real - a.real || b.test - a.test);

  const kpis = [
    { label: "실결제 합계", value: formatKRW(sum.realTotal), sub: "환불 차감 · 테스트 제외", testid: "customer-real-total" },
    { label: "테스트 결제 합계", value: formatKRW(sum.testTotal), sub: "매출에 포함하지 않음", testid: "customer-test-total" },
    { label: "환불 금액", value: formatKRW(sum.refunded), sub: "실결제·테스트 포함", testid: "customer-refunded" },
    { label: "결제 건수", value: `${sum.count}건`, sub: sum.pending > 0 ? `결제 대기 ${sum.pending}건` : "모든 상태 포함", testid: "customer-count" },
  ];

  return (
    <div className="grid gap-6">
      <Link href="/admin/payments" className="text-sm text-primary">← 결제·구독 관리</Link>

      <div className="card overflow-hidden">
        <div className="flex flex-wrap items-start justify-between gap-4 bg-navy-900 p-5 text-white">
          <div className="min-w-0">
            <p className="text-xs font-semibold tracking-widest text-gold">거래처 결제 내역</p>
            <h1 className="mt-1 break-words text-2xl font-extrabold text-white" data-testid="customer-name">{user?.companyName || user?.name || "탈퇴/삭제된 회원"}</h1>
            <p className="mt-1 break-all text-sm text-white/70">{user ? `${user.companyName ? `${user.name} · ` : ""}${user.email}` : userId}</p>
            {user?.isDemo && <span className="mt-2 inline-block rounded bg-gold px-1.5 text-[11px] font-bold text-navy-900">DEMO</span>}
          </div>
          <div className="w-full sm:w-auto sm:text-right">
            <p className="text-xs text-white/60">현재 구독</p>
            {current ? (
              <p className="mt-1 text-lg font-extrabold text-gold" data-testid="customer-current-plan">
                {current.planCode} · {current.cycle === "yearly" ? "연간" : "월간"}
                {current.isTest && <span className="ml-1 rounded bg-gold-soft px-1.5 align-middle text-[11px] font-bold text-gold-dark">테스트</span>}
              </p>
            ) : <p className="mt-1 text-lg font-bold text-white/80">FREE (구독 없음)</p>}
            {current && <p className="text-xs text-white/60">이번 달 {current.quota - remainingQuota(current)} / {current.quota}회 사용 · 다음 결제 {formatDate(current.nextBillingAt) ?? "-"}</p>}
          </div>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpis.map((k) => (
          <div key={k.label} className="card p-5">
            <p className="text-sm text-ink-subtle">{k.label}</p>
            <p className="mt-2 text-xl font-extrabold text-navy" data-testid={k.testid}>{k.value}</p>
            <p className="mt-1 text-xs text-ink-subtle">{k.sub}</p>
          </div>
        ))}
      </div>

      <section className="card p-5">
        <h2 className="mb-3 font-bold">요금제·항목별 합계</h2>
        {items.length === 0 ? <p className="text-sm text-ink-muted">결제 내역이 없습니다.</p> : (
          <ul className="divide-y divide-line">
            {items.map((it) => (
              <li key={it.name} className="flex items-start justify-between gap-3 py-3" data-testid="customer-item-row">
                <div className="min-w-0">
                  <p className="font-semibold">{it.name}</p>
                  <p className="text-xs text-ink-subtle">{tp(`kind.${it.kind}`)} · {it.count}건</p>
                </div>
                <div className="shrink-0 text-right">
                  <p className="whitespace-nowrap font-extrabold text-navy">{formatKRW(it.real)} <span className="text-xs font-normal text-ink-subtle">실결제</span></p>
                  {it.test > 0 && <p className="text-xs font-semibold text-gold-dark">테스트 {formatKRW(it.test)}</p>}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="card p-5">
        <h2 className="mb-3 font-bold">결제 건별 내역 ({payments.length})</h2>
        {payments.length === 0 ? <p className="text-sm text-ink-muted">결제 내역이 없습니다.</p> : (
          <>
            {/* Desktop table */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full min-w-[820px] text-left text-sm">
                <thead className="bg-surface text-ink-subtle"><tr>{["결제일", "요금제·항목", "유형", "금액", "상태", "구분"].map((h) => <th key={h} className="px-3 py-2 font-semibold">{h}</th>)}</tr></thead>
                <tbody className="divide-y divide-line">
                  {payments.map((p) => (
                    <tr key={p.id} className="align-top" data-testid="customer-payment-row">
                      <td className="whitespace-nowrap px-3 py-3">{formatDate(p.paidAt ?? p.createdAt)}<p className="text-[11px] text-ink-subtle">{p.paidAt ? "승인일" : "주문일"}</p></td>
                      <td className="px-3 py-3"><p className="font-semibold">{tr(p.orderName, "ko")}</p><p className="font-mono text-[11px] text-ink-subtle">{p.orderId}</p><p className="text-xs text-ink-subtle">{p.provider}{p.method ? ` · ${p.method}` : ""}</p></td>
                      <td className="px-3 py-3">{tp(`kind.${p.kind}`)}{p.consultationId && <Link href={`/admin/consultations/${p.consultationId}`} className="block text-xs text-primary">상담 보기</Link>}</td>
                      <td className="whitespace-nowrap px-3 py-3"><p className="font-bold">{formatKRW(p.amount)}</p><p className="text-xs text-ink-subtle">공급가 {formatKRW(p.supplyAmount)} · VAT {formatKRW(p.vatAmount)}</p>{p.refundedAmount > 0 && <p className="text-xs text-danger">환불 {formatKRW(p.refundedAmount)}</p>}</td>
                      <td className="px-3 py-3"><StatusBadge p={p} label={tp(`status.${p.status}`)} />{p.failureReason && <p className="mt-1 max-w-[180px] text-xs text-danger">{p.failureReason}</p>}</td>
                      <td className="px-3 py-3"><MoneyTag p={p} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {/* Mobile cards */}
            <ul className="grid gap-3 md:hidden">
              {payments.map((p) => (
                <li key={p.id} className="rounded-xl border border-line p-4" data-testid="customer-payment-card">
                  <div className="flex items-start justify-between gap-2">
                    <p className="font-semibold">{tr(p.orderName, "ko")}</p>
                    <MoneyTag p={p} />
                  </div>
                  <p className="mt-0.5 break-all font-mono text-[11px] text-ink-subtle">{p.orderId}</p>
                  <div className="mt-3 flex items-end justify-between gap-2">
                    <div className="text-xs text-ink-subtle">
                      <p>{formatDate(p.paidAt ?? p.createdAt)} {p.paidAt ? "승인" : "주문"} · {tp(`kind.${p.kind}`)}</p>
                      <div className="mt-1"><StatusBadge p={p} label={tp(`status.${p.status}`)} /></div>
                    </div>
                    <div className="text-right">
                      <p className="text-lg font-extrabold text-navy">{formatKRW(p.amount)}</p>
                      <p className="text-[11px] text-ink-subtle">VAT {formatKRW(p.vatAmount)} 포함</p>
                      {p.refundedAmount > 0 && <p className="text-xs text-danger">환불 {formatKRW(p.refundedAmount)}</p>}
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </>
        )}
        <p className="mt-4 text-xs text-ink-subtle">환불·입금 확인 같은 처리는 <Link href={`/admin/payments?q=${encodeURIComponent(user?.email ?? "")}`} className="text-primary underline">결제·구독 관리</Link>에서 할 수 있습니다.</p>
      </section>
    </div>
  );
}
