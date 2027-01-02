import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { ArrowLeft, CheckCircle2, ExternalLink, Mail, MailOpen, Paperclip, Phone, RotateCcw, Star } from "lucide-react";
import { Link } from "@/i18n/routing";
import { InboxList, readInboxParams } from "@/components/inbox/InboxList";
import { ReplyBox } from "@/components/inbox/ReplyBox";
import { ScrollToEnd } from "@/components/inbox/ScrollToEnd";
import { inboxMarkUnread, inboxSetStatus, inboxToggleStar, staffReply } from "@/app/actions/inbox";
import { db, save, ready } from "@/lib/demo/store";
import { getCurrentUser } from "@/lib/auth";
import { CustomerPanel } from "@/components/inbox/CustomerPanel";
import { fullTime, isClosed, messagesOf } from "@/lib/inbox";
import { CONSULTATION_STATUSES } from "@/lib/types";
import { cn } from "@/lib/utils";

type Entry =
  | { kind: "msg"; from: "staff" | "customer"; body: string; at: string; by: string; first?: boolean }
  | { kind: "status"; status: string; at: string; by: string; note?: string };

export default async function InboxThread({ params, searchParams }: {
  params: Promise<{ locale: string; id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await ready();
  const { locale, id } = await params;
  const { filter, q, qs } = readInboxParams(await searchParams);
  const c = db().consultations.find((x) => x.id === id);
  if (!c) notFound();
  // Opening the conversation marks it read.
  c.staffReadAt = new Date().toISOString();
  await save();

  const viewer = await getCurrentUser();
  const ts = await getTranslations("status");
  const tcs = await getTranslations("consult.services");
  const tx = await getTranslations("consult.extra");
  const service = tcs.has(c.service) ? tcs(c.service) : c.service;
  const isMember = !!(c.userId || db().users.some((u) => u.email === c.email));
  const closed = isClosed(c);

  const entries: Entry[] = [
    { kind: "msg" as const, from: "customer" as const, body: c.message || "(작성한 내용 없음)", at: c.createdAt, by: c.name, first: true },
    ...messagesOf(c).map((m) => ({ kind: "msg" as const, ...m })),
    // The first "received" entry is the request itself; later status changes show as small notes.
    ...c.history.slice(1).map((h) => ({ kind: "status" as const, status: h.status, at: h.at, by: h.by, note: h.note })),
  ].sort((a, b) => (a.at < b.at ? -1 : a.at > b.at ? 1 : 0));

  const hidden = { id: c.id, qs, locale };
  const details: [string, string | null][] = [
    ["관심 서비스", service], ["예산", c.budget], ["희망 일정", c.schedule],
    ...Object.entries(c.details).map(([k, v]) => [tx.has(k) ? tx(k) : k, v] as [string, string]),
  ];

  return (
    <div className="grid min-h-0 flex-1 lg:grid-cols-[400px_1fr]">
      <div className="hidden min-h-0 border-r border-line lg:block lg:h-[calc(100vh-3.5rem)] lg:overflow-hidden [&>div]:h-full">
        <InboxList activeId={c.id} filter={filter} q={q} qs={qs} />
      </div>

      <section className="flex min-w-0 flex-col lg:h-[calc(100vh-3.5rem)]" aria-label="문의 대화" data-testid="inbox-thread">
        {/* Who sent it, and quick actions */}
        <div className="border-b border-line bg-white px-4 py-3 md:px-6">
          <Link href={`/inbox${qs ? `?${qs}` : ""}`} className="mb-2 inline-flex min-h-[36px] items-center gap-1 text-sm font-semibold text-primary lg:hidden"><ArrowLeft className="h-4 w-4" aria-hidden />문의 목록</Link>
          <div className="flex flex-wrap items-start gap-3">
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="truncate text-xl font-extrabold text-navy">{c.company || c.name}</h2>
                {c.isDemo && <span className="rounded bg-gold-soft px-1.5 py-0.5 text-[11px] font-bold text-gold-dark">DEMO</span>}
                <span className={cn("rounded-full px-2.5 py-0.5 text-xs font-bold", closed ? "bg-surface text-ink-subtle" : "bg-primary-soft text-primary")} data-testid="thread-status">{ts(c.status)}</span>
              </div>
              <p className="mt-0.5 text-sm text-ink-muted">{c.company ? `${c.name} · ` : ""}{service} · <span className="font-mono text-xs">{c.ticket}</span></p>
              <p className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-sm">
                {c.email && <a href={`mailto:${c.email}?subject=${encodeURIComponent(`[NEXORA] ${c.ticket} 문의 답변`)}`} className="inline-flex items-center gap-1 text-primary hover:underline"><Mail className="h-3.5 w-3.5" aria-hidden />{c.email}</a>}
                {c.phone && <a href={`tel:${c.phone.replace(/[^0-9+]/g, "")}`} className="inline-flex items-center gap-1 text-primary hover:underline"><Phone className="h-3.5 w-3.5" aria-hidden />{c.phone}</a>}
              </p>
            </div>
            <div className="flex flex-wrap gap-1.5">
              <form action={inboxToggleStar}>
                {Object.entries(hidden).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
                <button className="btn-outline btn-sm gap-1" aria-pressed={!!c.starred} title="중요 표시"><Star className={cn("h-4 w-4", c.starred ? "fill-gold text-gold" : "text-ink-subtle")} aria-hidden /><span className="hidden sm:inline">중요</span></button>
              </form>
              <form action={inboxMarkUnread}>
                {Object.entries(hidden).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
                <button className="btn-outline btn-sm gap-1" title="안 읽음으로 표시"><MailOpen className="h-4 w-4" aria-hidden /><span className="hidden sm:inline">안 읽음</span></button>
              </form>
              <form action={inboxSetStatus}>
                {Object.entries(hidden).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
                <input type="hidden" name="status" value={closed ? "reviewing" : "completed"} />
                {closed
                  ? <button className="btn-outline btn-sm gap-1" data-testid="reopen"><RotateCcw className="h-4 w-4" aria-hidden />다시 열기</button>
                  : <button className="btn-gold btn-sm gap-1" data-testid="close-thread"><CheckCircle2 className="h-4 w-4" aria-hidden />처리 완료</button>}
              </form>
            </div>
          </div>
          <details className="group mt-3 rounded-lg bg-surface px-3 py-2 text-sm">
            <summary className="cursor-pointer select-none font-semibold text-ink-muted">신청 정보 보기</summary>
            <dl className="mt-2 grid gap-x-6 gap-y-1.5 sm:grid-cols-2">
              {details.map(([k, v]) => <div key={k} className="flex gap-2"><dt className="shrink-0 text-ink-subtle">{k}</dt><dd className="break-all font-medium">{v || "—"}</dd></div>)}
            </dl>
            {c.attachments.length > 0 && (
              <ul className="mt-2 flex flex-wrap gap-2">{c.attachments.map((a, i) => <li key={i} className="inline-flex items-center gap-1 rounded border border-line bg-white px-2 py-1 text-xs"><Paperclip className="h-3 w-3" aria-hidden />{a.file ? <a href={`/api/consultation-files/${c.id}/${i}`} className="text-primary underline">{a.name}</a> : a.name}</li>)}</ul>
            )}
            {viewer && <Link href={`/admin/consultations/${c.id}`} className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-primary">내부 메모·담당자·견적은 상세 화면에서 <ExternalLink className="h-3 w-3" aria-hidden /></Link>}
          </details>
        </div>

        <details className="border-b border-line bg-white px-4 py-2 text-sm xl:hidden md:px-6">
          <summary className="cursor-pointer select-none py-1 font-semibold text-gold-dark">고객 정보 · 구독 · 결제</summary>
          <div className="pb-3 pt-2"><CustomerPanel c={c} locale={locale} /></div>
        </details>
        <div className="flex min-h-0 flex-1">
        <div className="flex min-w-0 flex-1 flex-col">
        {/* Conversation */}
        <ol id="thread-messages" className="flex-1 space-y-4 overflow-y-auto px-4 py-5 md:px-6" data-testid="thread-messages">
          {entries.map((e, i) => e.kind === "status" ? (
            <li key={i} className="text-center">
              <span className="inline-block rounded-full bg-white px-3 py-1 text-xs text-ink-subtle shadow-sm">
                {fullTime(e.at, locale)} · 상태 <strong className="text-navy">{ts(e.status)}</strong>{e.note ? ` · ${e.note}` : ""}
              </span>
            </li>
          ) : (
            <li key={i} className={cn("flex", e.from === "staff" ? "justify-end" : "justify-start")} data-testid={e.from === "staff" ? "msg-staff" : "msg-customer"}>
              <div className="max-w-[88%] md:max-w-[70%]">
                <p className={cn("mb-1 text-xs text-ink-subtle", e.from === "staff" && "text-right")}>
                  <strong className="text-ink-muted">{e.from === "staff" ? `NEXORA · ${e.by}` : e.by}</strong> · {fullTime(e.at, locale)}{e.first ? " · 최초 문의" : ""}
                </p>
                <div className={cn("whitespace-pre-wrap break-words rounded-2xl px-4 py-3 text-[15px] leading-7",
                  e.from === "staff" ? "rounded-tr-sm bg-navy text-white" : "rounded-tl-sm border border-line bg-white text-ink")}>{e.body}</div>
              </div>
            </li>
          ))}
        </ol>

        <ScrollToEnd targetId="thread-messages" />
        {/* Composer */}
        <div className="border-t border-line bg-surface px-4 py-3 md:px-6">
          {!isMember && (
            <p className="mb-2 rounded-lg border border-gold/40 bg-gold-soft px-3 py-2 text-xs leading-5 text-gold-dark" data-testid="guest-note">
              비회원 문의예요. {c.email ? <>고객이 같은 이메일({c.email})로 가입해야 사이트에서 답장을 볼 수 있어요. 급하면 위의 이메일이나 전화로 직접 연락하세요.</> : <>이메일을 남기지 않은 고객이라 사이트에서 답장을 볼 수 없어요. 위의 전화번호로 직접 연락하세요.</>}
            </p>
          )}
          <ReplyBox action={staffReply} hidden={hidden} current={c.status}
            statuses={CONSULTATION_STATUSES.map((s) => ({ value: s, label: ts(s) }))} />
          <p className="mt-1.5 text-[11px] text-ink-subtle">답장은 고객 마이페이지 &gt; 상담 신청 내역에 표시됩니다. 이메일·문자 알림은 아직 연결하지 않았어요.</p>
        </div>
        </div>
        <aside className="hidden w-[300px] shrink-0 overflow-y-auto border-l border-line bg-white p-5 xl:block" aria-label="고객 정보">
          <CustomerPanel c={c} locale={locale} />
        </aside>
        </div>
      </section>
    </div>
  );
}
