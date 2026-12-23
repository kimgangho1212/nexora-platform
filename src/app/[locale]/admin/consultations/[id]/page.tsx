import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/routing";
import { StatusTimeline } from "@/components/StatusTimeline";
import { updateConsultation } from "@/app/actions/admin";
import { db } from "@/lib/demo/store";
import { getCurrentUser } from "@/lib/auth";
import { CONSULTATION_STATUSES } from "@/lib/types";
import { formatDate, formatKRW, tr } from "@/lib/utils";
import { adminCreateQuotePayment } from "@/app/actions/payment";

export default async function AdminConsultationDetail({ params }: { params: Promise<{ locale: string; id: string }> }) {
  const { locale, id } = await params;
  const c = db().consultations.find((x) => x.id === id);
  if (!c) notFound();
  const ts = await getTranslations("status");
  const tcs = await getTranslations("consult.services");
  const tx = await getTranslations("consult.extra");
  const tp = await getTranslations("payment");
  const linked = db().payments.filter((p) => p.consultationId === c.id);
  const owner = (await getCurrentUser())?.role === "admin";
  const canBill = !!(c.userId || db().users.some((u) => u.email === c.email));
  return (
    <div className="grid gap-5">
      <div className="flex flex-wrap items-center justify-between gap-2"><Link href="/admin/consultations" className="text-sm text-primary">← 상담 목록</Link><Link href={`/inbox/${c.id}`} className="btn-gold btn-sm" data-testid="open-in-inbox">문의함에서 대화·답장</Link></div>
      <div className="flex flex-wrap items-center gap-3"><h1 className="font-mono text-2xl font-extrabold">{c.ticket}</h1>{c.isDemo && <span className="rounded bg-gold-soft px-2 py-0.5 text-xs font-bold text-gold-dark">DEMO</span>}<span className="rounded-full bg-primary-soft px-3 py-1 text-xs font-bold text-primary">{ts(c.status)}</span></div>
      <div className="grid gap-5 xl:grid-cols-[1fr_360px]">
        <div className="grid gap-5">
          <section className="card p-6">
            <h2 className="mb-3 font-bold">신청 정보</h2>
            <dl className="grid gap-3 text-sm sm:grid-cols-2">
              {[["이름", c.name], ["회사명", c.company], ["연락처", c.phone], ["이메일", c.email], ["관심 서비스", tcs.has(c.service) ? tcs(c.service) : c.service], ["예산", c.budget], ["희망 일정", c.schedule], ["접수일", formatDate(c.createdAt, locale)], ["관련 기업", c.relatedCompanySlug], ["회원 여부", c.userId ? "회원" : "비회원"]].map(([k, v]) => (
                <div key={k as string}><dt className="text-ink-subtle">{k}</dt><dd className="font-medium">{v || "—"}</dd></div>
              ))}
            </dl>
            <h3 className="mb-1 mt-5 text-sm font-semibold text-ink-subtle">상담 내용</h3>
            <p className="whitespace-pre-wrap rounded-lg bg-surface p-4 text-sm leading-7">{c.message}</p>
            {Object.keys(c.details).length > 0 && (
              <>
                <h3 className="mb-1 mt-5 text-sm font-semibold text-ink-subtle">추가 정보</h3>
                <dl className="grid gap-2 text-sm sm:grid-cols-2">{Object.entries(c.details).map(([k, v]) => <div key={k}><dt className="text-ink-subtle">{tx.has(k) ? tx(k) : k}</dt><dd className="break-all">{v}</dd></div>)}</dl>
              </>
            )}
            <h3 className="mb-1 mt-5 text-sm font-semibold text-ink-subtle">첨부파일</h3>
            {c.attachments.length ? <ul className="text-sm">{c.attachments.map((a, i) => <li key={i}>{a.name} ({Math.round(a.size / 1024)}KB, {a.type})</li>)}</ul> : <p className="text-sm text-ink-subtle">없음</p>}
            <p className="mt-2 text-xs text-ink-subtle">Demo Mode에서는 파일 메타데이터만 저장합니다. 운영 환경에서는 비공개 Storage에 저장 후 만료 링크로 제공합니다.</p>
          </section>
          <section className="card p-6"><h2 className="mb-3 font-bold">상태 변경 이력 (고객에게 표시됨)</h2><StatusTimeline history={c.history} /></section>
        </div>
        <div className="grid h-fit gap-5">
        <form action={updateConsultation} className="card grid h-fit gap-4 p-6">
          <h2 className="font-bold">처리</h2>
          <input type="hidden" name="id" value={c.id} />
          <label className="grid gap-1 text-sm"><span className="label mb-0">진행 상태</span>
            <select name="status" defaultValue={c.status} className="input">{CONSULTATION_STATUSES.map((s) => <option key={s} value={s}>{ts(s)}</option>)}</select>
          </label>
          <label className="grid gap-1 text-sm"><span className="label mb-0">변경 사유 (선택)</span><input name="note" className="input" /></label>
          <label className="grid gap-1 text-sm"><span className="label mb-0">담당자</span><input name="assignee" defaultValue={c.assignee ?? ""} className="input" /></label>
          <label className="grid gap-1 text-sm"><span className="label mb-0">내부 메모 (고객 비공개)</span><textarea name="memo" defaultValue={c.internalMemo ?? ""} rows={5} className="input py-2" /></label>
          <button className="btn-navy">저장</button>
        </form>
        <section className="card grid gap-3 p-6" data-testid="quote-payment">
          <h2 className="font-bold">맞춤 견적 결제 요청</h2>
          {linked.length > 0 && (
            <ul className="grid gap-1 text-sm">{linked.map((p) => <li key={p.id} className="flex flex-wrap gap-2"><span>{tr(p.orderName, "ko")}</span><span className="font-semibold">{formatKRW(p.amount)}</span><span className="rounded-full bg-surface px-2 text-xs font-bold">{tp(`status.${p.status}`)}</span></li>)}</ul>
          )}
          {!owner ? <p className="text-sm text-ink-muted" data-testid="quote-owner-only">견적 금액을 정해 결제 요청을 보내는 일은 관리자만 할 수 있어요.</p> : canBill ? (
            <form action={adminCreateQuotePayment} className="grid gap-3">
              <input type="hidden" name="consultationId" value={c.id} />
              <label className="grid gap-1 text-sm"><span className="label mb-0">견적 항목명</span><input name="title" required className="input" placeholder="예: OEM 제조업체 3곳 발굴 및 샘플 진행" /></label>
              <label className="grid gap-1 text-sm"><span className="label mb-0">공급가액 (원, 부가세 별도)</span><input name="supply" type="number" min={1000} step={1000} required className="input" /></label>
              <button className="btn-outline">결제 요청 보내기</button>
              <p className="text-xs text-ink-subtle">고객 마이페이지에 결제 요청이 표시되고, 상태가 &lsquo;결제 대기&rsquo;로 바뀝니다. 부가세 10%가 더해집니다.</p>
            </form>
          ) : <p className="text-sm text-ink-muted">비회원 상담입니다. 고객이 같은 이메일로 가입한 뒤 결제 요청을 보낼 수 있습니다.</p>}
        </section>
        </div>
      </div>
    </div>
  );
}
