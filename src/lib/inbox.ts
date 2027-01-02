import { isLiveMode } from "./repo";
import type { Consultation, ConsultationMessage } from "./types";

export type InboxFilter = "all" | "unread" | "needs_reply" | "replied" | "closed" | "starred";
export const INBOX_FILTERS: { id: InboxFilter; label: string }[] = [
  { id: "all", label: "전체" },
  { id: "unread", label: "안 읽음" },
  { id: "needs_reply", label: "답장 필요" },
  { id: "replied", label: "답장 완료" },
  { id: "closed", label: "처리 완료" },
  { id: "starred", label: "중요" },
];

export function messagesOf(c: Consultation): ConsultationMessage[] {
  return c.messages ?? [];
}

/** Time of the newest customer-side activity (first request or a later reply). */
export function lastCustomerAt(c: Consultation): string {
  const last = [...messagesOf(c)].reverse().find((m) => m.from === "customer");
  return last?.at ?? c.createdAt;
}

export function lastActivityAt(c: Consultation): string {
  const m = messagesOf(c);
  return m.length ? m[m.length - 1].at : c.createdAt;
}

export function lastMessage(c: Consultation): { from: "staff" | "customer"; body: string } {
  const m = messagesOf(c);
  return m.length ? m[m.length - 1] : { from: "customer", body: c.message };
}

export function isClosed(c: Consultation) {
  return c.status === "completed" || c.status === "cancelled";
}

export function unreadForStaff(c: Consultation) {
  return !c.staffReadAt || lastCustomerAt(c) > c.staffReadAt;
}

export function inboxState(c: Consultation): "needs_reply" | "replied" | "closed" {
  if (isClosed(c)) return "closed";
  return lastMessage(c).from === "customer" ? "needs_reply" : "replied";
}

export function unreadStaffMessagesForCustomer(c: Consultation) {
  return messagesOf(c).filter((m) => m.from === "staff" && (!c.customerReadAt || m.at > c.customerReadAt)).length;
}

export function matchesFilter(c: Consultation, f: InboxFilter) {
  switch (f) {
    case "unread": return unreadForStaff(c);
    case "needs_reply": return inboxState(c) === "needs_reply";
    case "replied": return inboxState(c) === "replied";
    case "closed": return inboxState(c) === "closed";
    case "starred": return !!c.starred;
    default: return true;
  }
}

export function matchesQuery(c: Consultation, q: string) {
  if (!q) return true;
  const hay = [c.name, c.company, c.email, c.phone, c.ticket, c.message, ...messagesOf(c).map((m) => m.body)].join(" ").toLowerCase();
  return hay.includes(q.toLowerCase());
}

export function sortByActivity(list: Consultation[]) {
  return [...list].sort((a, b) => (lastActivityAt(b) > lastActivityAt(a) ? 1 : -1));
}

/** Short relative time for list rows: "방금", "5분 전", "3시간 전", then the date. */
export function shortTime(iso: string, now = Date.now()) {
  const d = new Date(iso);
  const min = Math.floor((now - d.getTime()) / 60000);
  if (min < 1) return "방금";
  if (min < 60) return `${min}분 전`;
  if (min < 60 * 24) return `${Math.floor(min / 60)}시간 전`;
  return d.toLocaleDateString("ko-KR", { month: "2-digit", day: "2-digit", timeZone: "Asia/Seoul" });
}

export function fullTime(iso: string, locale = "ko") {
  return new Date(iso).toLocaleString(locale === "zh" ? "zh-CN" : "ko-KR", {
    year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Seoul",
  });
}

/**
 * Whether a customer may see a consultation. A guest request is matched by email only in demo mode:
 * sign-up does not verify email yet, so in live mode anyone could claim someone else's address.
 */
export function ownsConsultation(user: { id: string; email: string }, c: Consultation) {
  return c.userId === user.id || (!isLiveMode() && !!c.email && c.email === user.email);
}
