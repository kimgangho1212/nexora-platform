import { Search, Star } from "lucide-react";
import { Link } from "@/i18n/routing";
import { db } from "@/lib/demo/store";
import { INBOX_FILTERS, type InboxFilter, inboxState, lastActivityAt, lastMessage, matchesFilter, matchesQuery, shortTime, sortByActivity, unreadForStaff } from "@/lib/inbox";
import { cn } from "@/lib/utils";

export function readInboxParams(sp: Record<string, string | string[] | undefined>) {
  const f = String(sp.f || "all") as InboxFilter;
  const filter: InboxFilter = INBOX_FILTERS.some((x) => x.id === f) ? f : "all";
  const q = String(sp.q || "").trim().slice(0, 80);
  const qs = new URLSearchParams({ ...(filter !== "all" ? { f: filter } : {}), ...(q ? { q } : {}) }).toString();
  return { filter, q, qs };
}

const STATE_BADGE = {
  needs_reply: { label: "답장 필요", cls: "bg-gold-soft text-gold-dark" },
  replied: { label: "답장 완료", cls: "bg-primary-soft text-primary" },
  closed: { label: "처리 완료", cls: "bg-surface text-ink-subtle" },
} as const;

export function InboxList({ activeId, filter, q, qs }: { activeId?: string; filter: InboxFilter; q: string; qs: string }) {
  const all = db().consultations;
  const counts = Object.fromEntries(INBOX_FILTERS.map((f) => [f.id, all.filter((c) => matchesFilter(c, f.id)).length]));
  const list = sortByActivity(all.filter((c) => matchesFilter(c, filter) && matchesQuery(c, q)));
  const now = Date.now();
  return (
    <div className="flex min-h-0 flex-col">
      <div className="border-b border-line bg-white px-4 pb-3 pt-4">
        <div className="mb-3 flex items-baseline justify-between">
          <h1 className="text-lg font-extrabold text-navy">거래처 문의</h1>
          <p className="text-xs text-ink-subtle">안 읽음 <strong className="text-gold-dark" data-testid="inbox-unread-count">{counts.unread}</strong> · 답장 필요 <strong className="text-navy">{counts.needs_reply}</strong></p>
        </div>
        <form className="relative" role="search">
          {filter !== "all" && <input type="hidden" name="f" value={filter} />}
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-subtle" aria-hidden />
          <input name="q" defaultValue={q} placeholder="이름, 회사, 이메일, 내용 검색" className="input min-h-[40px] pl-9 text-sm" aria-label="문의 검색" />
        </form>
        <ul className="-mx-1 mt-3 flex gap-1 overflow-x-auto pb-1" aria-label="문의 분류">
          {INBOX_FILTERS.map((f) => {
            const p = new URLSearchParams({ ...(f.id !== "all" ? { f: f.id } : {}), ...(q ? { q } : {}) }).toString();
            return (
              <li key={f.id}>
                <Link href={`/inbox${p ? `?${p}` : ""}`} aria-current={filter === f.id ? "page" : undefined}
                  className={cn("inline-flex min-h-[34px] items-center gap-1 whitespace-nowrap rounded-full border px-3 text-xs font-semibold",
                    filter === f.id ? "border-navy bg-navy text-white" : "border-line bg-white text-ink-muted hover:border-navy/40")}>
                  {f.label}<span className={cn("tabular-nums", filter === f.id ? "text-gold" : "text-ink-subtle")}>{counts[f.id]}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
      {list.length === 0 ? (
        <div className="p-8 text-center text-sm text-ink-subtle" data-testid="inbox-empty">
          {all.length === 0 ? <>아직 들어온 문의가 없어요.<br />고객이 상담 신청을 보내면 여기에 쌓입니다.</> : "조건에 맞는 문의가 없어요."}
        </div>
      ) : (
        <ul className="min-h-0 flex-1 divide-y divide-line overflow-y-auto bg-white" data-testid="inbox-list">
          {list.map((c) => {
            const unread = unreadForStaff(c);
            const st = STATE_BADGE[inboxState(c)];
            const last = lastMessage(c);
            return (
              <li key={c.id}>
                <Link href={`/inbox/${c.id}${qs ? `?${qs}` : ""}`} data-testid="inbox-item" data-unread={unread ? "1" : "0"}
                  aria-current={c.id === activeId ? "true" : undefined}
                  className={cn("relative block px-4 py-3.5 hover:bg-surface", c.id === activeId && "bg-gold-soft/60 hover:bg-gold-soft/60")}>
                  {c.id === activeId && <span className="absolute inset-y-0 left-0 w-1 bg-gold" aria-hidden />}
                  <div className="flex items-center gap-2">
                    {unread ? <span className="h-2 w-2 shrink-0 rounded-full bg-gold" aria-label="안 읽음" /> : <span className="h-2 w-2 shrink-0" aria-hidden />}
                    <p className={cn("truncate text-[15px]", unread ? "font-extrabold text-navy" : "font-semibold text-ink")}>{c.company || c.name}</p>
                    {c.company && <p className="truncate text-xs text-ink-subtle">{c.name}</p>}
                    {c.isDemo && <span className="rounded bg-gold-soft px-1 text-[10px] font-bold text-gold-dark">DEMO</span>}
                    {c.starred && <Star className="h-3.5 w-3.5 shrink-0 fill-gold text-gold" aria-label="중요" />}
                    <time className="ml-auto shrink-0 text-xs text-ink-subtle" dateTime={lastActivityAt(c)}>{shortTime(lastActivityAt(c), now)}</time>
                  </div>
                  <p className={cn("mt-1 line-clamp-2 pl-4 text-sm", unread ? "text-ink" : "text-ink-muted")}>
                    {last.from === "staff" && <span className="font-semibold text-gold-dark">나: </span>}{last.body}
                  </p>
                  <div className="mt-2 flex items-center gap-2 pl-4">
                    <span className={cn("rounded-full px-2 py-0.5 text-[11px] font-bold", st.cls)}>{st.label}</span>
                    <span className="font-mono text-[11px] text-ink-subtle">{c.ticket}</span>
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
