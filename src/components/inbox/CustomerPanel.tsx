import { getTranslations } from "next-intl/server";
import { CreditCard, UserRound, MessagesSquare } from "lucide-react";
import { Link } from "@/i18n/routing";
import { db } from "@/lib/demo/store";
import { activeSubscription, remainingQuota } from "@/lib/payments/service";
import type { Consultation } from "@/lib/types";
import { formatDate, formatKRW, tr } from "@/lib/utils";

const ROLE: Record<string, string> = { individual: "개인 회원", kr_company: "한국 기업 회원", cn_company: "중국 기업 회원", expert: "전문가 회원", staff: "직원", admin: "관리자" };
const SUB_STATUS: Record<string, string> = { active: "이용 중", cancel_scheduled: "해지 예약", cancelled: "해지됨", expired: "만료" };

/** Who the customer is and what they pay for, beside the conversation. Read-only for staff. */
export async function CustomerPanel({ c, locale }: { c: Consultation; locale: string }) {
  const d = db();
  const tp = await getTranslations("payment");
  const user = d.users.find((u) => u.id === c.userId) ?? d.users.find((u) => u.email === c.email);
  const others = d.consultations.filter((x) => x.id !== c.id && ((user && x.userId === user.id) || (!!c.email && x.email === c.email)));
  if (!user) {
    return (
      <div className="grid grid-cols-[minmax(0,1fr)] gap-3 text-sm" data-testid="customer-panel">
        <h3 className="flex items-center gap-1.5 font-bold text-navy"><UserRound className="h-4 w-4 text-gold-dark" aria-hidden />고객 정보</h3>
        <p className="rounded-lg bg-surface p-3 text-ink-muted">비회원 문의라 구독·결제 내역이 없어요.</p>
        {others.length > 0 && <OtherRequests list={others} />}
      </div>
    );
  }
  const sub = activeSubscription(user.id);
  const plan = sub ? d.plans.find((p) => p.code === sub.planCode) : null;
  const pays = d.payments.filter((p) => p.userId === user.id).sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
  // Same rules as the admin revenue summary: test payments never count as real money.
  const paidTotal = pays.filter((p) => p.status === "paid" || (p.status === "refunded" && !p.isTest)).reduce((s, p) => s + p.amount - p.refundedAmount, 0);
  const testTotal = pays.filter((p) => p.status === "test" || (p.status === "refunded" && p.isTest)).reduce((s, p) => s + p.amount - p.refundedAmount, 0);
  const pending = pays.filter((p) => p.status === "pending");
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-4 text-sm" data-testid="customer-panel">
      <div>
        <h3 className="mb-2 flex items-center gap-1.5 font-bold text-navy"><UserRound className="h-4 w-4 text-gold-dark" aria-hidden />고객 정보</h3>
        <dl className="grid gap-1">
          <Row k="이름" v={user.name} />
          <Row k="회사" v={user.companyName} />
          <Row k="회원 유형" v={ROLE[user.role] ?? user.role} />
          <Row k="가입일" v={formatDate(user.createdAt, locale)} />
        </dl>
      </div>
      <div className="rounded-xl border border-gold/40 bg-gold-soft/50 p-3" data-testid="customer-subscription">
        <h3 className="mb-2 flex items-center gap-1.5 font-bold text-navy"><CreditCard className="h-4 w-4 text-gold-dark" aria-hidden />구독</h3>
        {sub ? (
          <dl className="grid gap-1">
            <Row k="요금제" v={<>{sub.planCode}{sub.isTest && <span className="ml-1 rounded bg-white px-1 text-[10px] font-bold text-gold-dark">테스트</span>}</>} />
            <Row k="요금" v={plan ? `${formatKRW(sub.cycle === "yearly" ? plan.price * 10 : plan.price)} / ${sub.cycle === "yearly" ? "년" : "월"}` : "—"} />
            <Row k="상태" v={SUB_STATUS[sub.status] ?? sub.status} />
            <Row k="남은 조사" v={`${remainingQuota(sub)} / ${sub.quota}회`} />
            <Row k={sub.status === "cancel_scheduled" ? "이용 종료" : "다음 결제"} v={formatDate(sub.nextBillingAt, locale)} />
          </dl>
        ) : <p className="text-ink-muted">구독 없음 (FREE)</p>}
      </div>
      <div>
        <h3 className="mb-2 font-bold text-navy">결제</h3>
        <dl className="grid gap-1">
          <Row k="실제 결제 합계" v={<strong className="text-navy" data-testid="customer-paid-total">{formatKRW(paidTotal)}</strong>} />
          {testTotal > 0 && <Row k="테스트 결제" v={<span className="text-ink-subtle">{formatKRW(testTotal)} (매출 제외)</span>} />}
          {pending.length > 0 && <Row k="결제 대기" v={<span className="font-semibold text-gold-dark">{pending.length}건 · {formatKRW(pending.reduce((s, p) => s + p.amount, 0))}</span>} />}
        </dl>
        {pays.length > 0 ? (
          <ul className="mt-2 divide-y divide-line rounded-lg border border-line bg-white">
            {pays.slice(0, 5).map((p) => (
              <li key={p.id} className="px-3 py-2">
                <p className="truncate font-medium">{tr(p.orderName, "ko")}</p>
                <p className="flex justify-between text-xs text-ink-subtle"><span>{formatDate(p.paidAt ?? p.createdAt, locale)} · {tp(`status.${p.status}`)}</span><span className="font-semibold text-ink">{formatKRW(p.amount)}</span></p>
              </li>
            ))}
          </ul>
        ) : <p className="mt-1 text-ink-subtle">결제 내역 없음</p>}
      </div>
      {others.length > 0 && <OtherRequests list={others} />}
    </div>
  );
}

function Row({ k, v }: { k: string; v: React.ReactNode }) {
  return <div className="flex justify-between gap-3"><dt className="shrink-0 text-ink-subtle">{k}</dt><dd className="min-w-0 break-words text-right font-medium">{v || "—"}</dd></div>;
}

function OtherRequests({ list }: { list: Consultation[] }) {
  return (
    <div>
      <h3 className="mb-2 flex items-center gap-1.5 font-bold text-navy"><MessagesSquare className="h-4 w-4 text-gold-dark" aria-hidden />이 고객의 다른 문의 {list.length}건</h3>
      <ul className="grid gap-1">
        {list.slice(0, 5).map((x) => <li key={x.id}><Link href={`/inbox/${x.id}`} className="block truncate rounded px-2 py-1 text-primary hover:bg-surface"><span className="font-mono text-xs">{x.ticket}</span> {x.message}</Link></li>)}
      </ul>
    </div>
  );
}
