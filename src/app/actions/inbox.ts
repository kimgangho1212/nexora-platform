"use server";

import { randomUUID } from "crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { canUseInbox, getCurrentUser } from "@/lib/auth";
import { audit, db, save, ready } from "@/lib/demo/store";
import { ownsConsultation } from "@/lib/inbox";
import { rateLimit } from "@/lib/rate-limit";
import { CONSULTATION_STATUSES, type ConsultationStatus } from "@/lib/types";

async function requireAdmin() {
  const u = await getCurrentUser();
  if (!u || !canUseInbox(u)) throw new Error("FORBIDDEN");
  return u;
}

function find(id: string) {
  return db().consultations.find((x) => x.id === id);
}

function backTo(fd: FormData, id?: string) {
  const qs = String(fd.get("qs") || "").replace(/[^a-zA-Z0-9_=&%.\-]/g, "").slice(0, 200);
  const locale = String(fd.get("locale") || "ko") === "zh" ? "/zh" : "";
  return `${locale}/inbox${id ? `/${id}` : ""}${qs ? `?${qs}` : ""}`;
}

function changeStatus(c: NonNullable<ReturnType<typeof find>>, status: string, by: string, at: string) {
  if (CONSULTATION_STATUSES.includes(status as ConsultationStatus) && status !== c.status) {
    c.status = status as ConsultationStatus;
    c.history.push({ status: c.status, at, by });
    return true;
  }
  return false;
}

/** Staff reply from the inbox. The customer sees it on My Page; no email is sent from here. */
export async function staffReply(fd: FormData) {
  await ready("write");
  const admin = await requireAdmin();
  const id = String(fd.get("id"));
  const c = find(id);
  if (!c) return;
  const body = String(fd.get("body") ?? "").trim().slice(0, 5000);
  const status = String(fd.get("status") || "");
  const now = new Date().toISOString();
  if (body) {
    c.messages = [...(c.messages ?? []), { id: randomUUID(), from: "staff", body, at: now, by: admin.name }];
  }
  changeStatus(c, status, admin.name, now);
  c.staffReadAt = now;
  c.updatedAt = now;
  audit(admin.email, body ? "consultation.reply" : "consultation.update", c.ticket);
  await save();
  revalidatePath("/[locale]", "layout");
  redirect(backTo(fd, id));
}

export async function inboxSetStatus(fd: FormData) {
  await ready("write");
  const admin = await requireAdmin();
  const id = String(fd.get("id"));
  const c = find(id);
  if (!c) return;
  const now = new Date().toISOString();
  if (changeStatus(c, String(fd.get("status") || ""), admin.name, now)) {
    c.updatedAt = now;
    audit(admin.email, "consultation.update", c.ticket);
    await save();
  }
  revalidatePath("/[locale]", "layout");
  redirect(backTo(fd, id));
}

export async function inboxToggleStar(fd: FormData) {
  await ready("write");
  await requireAdmin();
  const id = String(fd.get("id"));
  const c = find(id);
  if (!c) return;
  c.starred = !c.starred;
  await save();
  revalidatePath("/[locale]/inbox", "layout");
  redirect(backTo(fd, id));
}

export async function inboxMarkUnread(fd: FormData) {
  await ready("write");
  await requireAdmin();
  const c = find(String(fd.get("id")));
  if (!c) return;
  c.staffReadAt = null;
  await save();
  revalidatePath("/[locale]", "layout");
  redirect(backTo(fd));
}

/** Customer follow-up on their own request, from My Page. */
export async function customerReply(fd: FormData) {
  await ready("write");
  const user = await getCurrentUser();
  const id = String(fd.get("id"));
  const locale = String(fd.get("locale") || "ko") === "zh" ? "/zh" : "";
  if (!user) redirect(`${locale}/login?next=/dashboard/consultations/${encodeURIComponent(id)}`);
  const c = find(id);
  // Customers can only write to their own requests.
  if (!c || !ownsConsultation(user, c)) redirect(`${locale}/dashboard`);
  const body = String(fd.get("body") ?? "").trim().slice(0, 5000);
  if (body.length >= 2 && (await rateLimit("inquiry-reply", 10, 10 * 60_000))) {
    const now = new Date().toISOString();
    c.messages = [...(c.messages ?? []), { id: randomUUID(), from: "customer", body, at: now, by: user.name }];
    c.customerReadAt = now;
    c.updatedAt = now;
    audit(user.email, "consultation.customer_reply", c.ticket);
    await save();
    revalidatePath("/[locale]", "layout");
  }
  redirect(`${locale}/dashboard/consultations/${id}`);
}
