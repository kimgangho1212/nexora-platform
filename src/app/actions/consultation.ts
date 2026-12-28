"use server";

import { z } from "zod";
import { randomUUID } from "crypto";
import { cookies } from "next/headers";
import { getTranslations } from "next-intl/server";
import { storeAttachments } from "@/lib/consult-files";
import { notifyNewConsultation } from "@/lib/notify";
import { getCurrentUser } from "@/lib/auth";
import { audit, db, save } from "@/lib/demo/store";
import { rateLimit } from "@/lib/rate-limit";
import type { Consultation } from "@/lib/types";
import { activeSubscription, consumeQuota, remainingQuota } from "@/lib/payments/service";

export type ConsultState = { ok: boolean; ticket?: string; error?: string; fieldErrors?: Record<string, string>; quotaUsed?: boolean };

const KIND_BY_SERVICE: Record<string, Consultation["kind"]> = {
  "company-investigation": "investigation",
  "factory-inspection": "investigation",
  "china-sourcing": "sourcing",
  "china-factory": "sourcing",
  "china-oem": "oem",
  "china-trade": "trade",
  "company-contact": "company_contact",
  "custom-discovery": "custom_discovery",
};

const EXTRA_KEYS = ["targetCompany", "targetCompanyZh", "link", "purpose", "items", "dueDate", "productName", "productLink", "quantity", "targetPrice", "certification", "importCountry", "spec", "logo", "packaging", "sample", "mold", "partner", "amount", "currency", "tasks", "plan"];

const Schema = z.object({
  name: z.string().trim().min(1, "required").max(50, "max"),
  company: z.string().trim().max(100).optional(),
  // One of the two is enough; the check is below the object.
  phone: z.string().trim().regex(/^[0-9+\-\s()]{7,20}$/, "phone").or(z.literal("")).optional().default(""),
  email: z.string().trim().email("email").max(120).or(z.literal("")).optional().default(""),
  service: z.string().trim().min(1, "required").max(40),
  budget: z.string().trim().max(40).optional(),
  schedule: z.string().trim().max(40).optional(),
  message: z.string().trim().max(5000, "max").optional().default(""),
  privacy: z.literal("on", { errorMap: () => ({ message: "agree" }) }),
  company_slug: z.string().max(80).optional(),
  channel: z.enum(["web", "expo", "qr"]).catch("web"),
  campaign: z.string().max(40).optional(),
}).refine((v) => v.phone || v.email, { path: ["phone"], message: "contact" });

export async function submitConsultation(_: ConsultState, fd: FormData): Promise<ConsultState> {
  // Honeypot: bots fill hidden "website" field.
  if (String(fd.get("website") || "")) return { ok: true, ticket: "NX-IGNORED" };
  if (!(await rateLimit("consult", 5, 10 * 60_000))) return { ok: false, error: "rateLimited" };

  const raw: Record<string, string> = {};
  for (const [k, v] of fd.entries()) if (typeof v === "string") raw[k] = v;
  const parsed = Schema.safeParse(raw);
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const i of parsed.error.issues) fieldErrors[String(i.path[0])] ??= i.message;
    return { ok: false, fieldErrors };
  }

  const files = fd.getAll("attachments").filter((f): f is File => f instanceof File && f.size > 0);

  const v = parsed.data;
  const details: Record<string, string> = {};
  for (const k of EXTRA_KEYS) {
    const val = raw[`x_${k}`];
    if (val) details[k] = val.slice(0, 1000);
  }
  try {
    const src = (await cookies()).get("nx_src")?.value;
    if (src) details.source = decodeURIComponent(src).slice(0, 400);
  } catch { /* ignore */ }

  const user = await getCurrentUser();
  // Subscription quota is checked and deducted on the server only.
  const wantsQuota = raw.use_quota === "on";
  if (wantsQuota && (!user || v.service !== "company-investigation" || remainingQuota(activeSubscription(user.id)) <= 0)) {
    return { ok: false, error: "noQuota" };
  }
  const attachments = await storeAttachments(files);
  if (typeof attachments === "string") return { ok: false, fieldErrors: { attachments } };
  const d = db();
  d.ticketSeq += 1;
  const ymd = new Date().toISOString().slice(0, 10).replace(/-/g, "");
  const ticket = `NX-${ymd}-${String(d.ticketSeq).padStart(4, "0")}`;
  const now = new Date().toISOString();
  const companySlug = v.company_slug && d.companies.some((c) => c.slug === v.company_slug) ? v.company_slug : null;

  const id = randomUUID();
  d.consultations.unshift({
    id,
    ticket,
    kind: KIND_BY_SERVICE[v.service] ?? "general",
    userId: user?.id ?? null,
    name: v.name,
    company: v.company || null,
    phone: v.phone,
    email: v.email.toLowerCase(),
    service: v.service,
    budget: v.budget || null,
    schedule: v.schedule || null,
    message: v.message,
    details,
    attachments,
    relatedCompanySlug: companySlug,
    status: "received",
    assignee: null,
    internalMemo: null,
    history: [{ status: "received", at: now, by: "system" }],
    channel: v.channel,
    campaign: v.campaign && d.qrCampaigns.some((q) => q.code === v.campaign) ? v.campaign : null,
    isDemo: false,
    createdAt: now,
    updatedAt: now,
  });
  let quotaUsed = false;
  if (wantsQuota && user) {
    quotaUsed = consumeQuota(user.id, id, user.email);
    if (quotaUsed) d.consultations[0].details.subscriptionQuota = "used";
  }
  const ts = await getTranslations({ locale: "ko", namespace: "consult.services" });
  await notifyNewConsultation(d.consultations.find((c) => c.id === id)!, ts.has(v.service) ? ts(v.service) : v.service);
  audit(user?.email ?? "guest", "consultation.create", ticket);
  save();
  return { ok: true, ticket, quotaUsed };
}
