import "server-only";
import { randomUUID } from "crypto";
import { db } from "./demo/store";
import type { Consultation } from "./types";

/**
 * Tells admins and staff about a new consultation: a notice in /admin/notifications, and optionally a message to
 * ADMIN_NOTIFY_WEBHOOK (Slack-compatible). Only the ticket and service leave the site, never customer details.
 */
export async function notifyNewConsultation(c: Consultation, serviceLabel: string) {
  const via = c.channel === "expo" ? " · 박람회" : c.channel === "qr" ? " · QR" : "";
  const title = `새 상담 ${c.ticket} · ${serviceLabel}${via}`;
  db().notifications.unshift({ id: randomUUID(), kind: "consultation", title, href: `/admin/consultations/${c.id}`, at: c.createdAt, readBy: [] });
  db().notifications = db().notifications.slice(0, 300);
  const url = process.env.ADMIN_NOTIFY_WEBHOOK;
  if (!url || !/^https:\/\//.test(url)) return;
  try {
    await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ text: `[NEXORA] ${title}` }), signal: AbortSignal.timeout(3000) });
  } catch {
    /* A failed notice must never fail the customer's request. */
  }
}

export const unreadNotifications = (userId: string) => db().notifications.filter((n) => !n.readBy.includes(userId)).length;
