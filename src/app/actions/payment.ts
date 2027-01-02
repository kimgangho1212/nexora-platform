"use server";

import { z } from "zod";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { getLocale } from "next-intl/server";
import { getCurrentUser, isStaffOrAdmin } from "@/lib/auth";
import { audit, db, save, ready } from "@/lib/demo/store";
import { rateLimit } from "@/lib/rate-limit";
import { priceOneOff, priceQuote, priceSubscription } from "@/lib/payments/catalog";
import { getProvider } from "@/lib/payments/provider";
import {
  activeSubscription, cancelPendingOrder, confirmManual, createOrder, failOrder, findPayment, getOwnPayment, refundPayment, settleOrder,
} from "@/lib/payments/service";

export type CheckoutState = { ok: boolean; error?: string; fieldErrors?: Record<string, string> };

function lp(locale: string, p: string) {
  return locale === "ko" ? p : `/${locale}${p}`;
}

/** Live (real-money) checkout is blocked until the seller's legal details are filled in admin settings. */
function sellerInfoComplete() {
  const s = db().settings;
  return Boolean(s.bizRegNo && s.ceo && s.address && s.mailOrderNo && (s.email || s.phone));
}

const CheckoutSchema = z.object({
  type: z.enum(["one_off", "subscription"]),
  item: z.string().max(40).optional(),
  plan: z.string().max(20).optional(),
  cycle: z.enum(["monthly", "yearly"]).optional(),
  request: z.string().trim().max(2000).optional(),
  agree: z.literal("on", { errorMap: () => ({ message: "agree" }) }),
});

export async function startCheckout(_: CheckoutState, fd: FormData): Promise<CheckoutState> {
  await ready("write");
  const locale = await getLocale();
  const user = await getCurrentUser();
  if (!user) redirect(lp(locale, "/login?next=/pricing"));
  if (!(await rateLimit("checkout", 20, 10 * 60_000))) return { ok: false, error: "rateLimited" };
  const raw: Record<string, string> = {};
  for (const [k, v] of fd.entries()) if (typeof v === "string") raw[k] = v;
  const parsed = CheckoutSchema.safeParse(raw);
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const i of parsed.error.issues) fieldErrors[String(i.path[0])] ??= i.message;
    return { ok: false, fieldErrors };
  }
  const v = parsed.data;
  if (getProvider().live && !sellerInfoComplete()) return { ok: false, error: "sellerInfoMissing" };

  // Amount is always taken from the server catalog. Any amount the browser sends is ignored.
  const priced = v.type === "subscription"
    ? priceSubscription(db().plans.find((p) => p.code === v.plan), v.cycle ?? "monthly")
    : priceOneOff(v.item ?? "", !!activeSubscription(user.id));
  if (!priced) return { ok: false, error: "invalidItem" };
  if (v.type === "one_off" && (!v.request || v.request.length < 5)) return { ok: false, fieldErrors: { request: "min" } };

  const order = await createOrder(user, priced, { request: v.type === "one_off" ? v.request ?? null : null });
  audit(user.email, "payment.create", order.orderId);
  await save();
  redirect(lp(locale, `/checkout/pay?orderId=${encodeURIComponent(order.orderId)}`));
}

/** Test mode only: approves (or fails) a pending order without moving money. */
export async function testPaymentAction(fd: FormData) {
  await ready("write");
  const locale = await getLocale();
  const user = await getCurrentUser();
  const orderId = String(fd.get("orderId") || "");
  const p = getOwnPayment(orderId, user);
  if (!p || p.provider !== "test") redirect(lp(locale, "/dashboard#payments"));
  if (String(fd.get("outcome")) === "fail") {
    await failOrder(p, "TEST_DECLINED 테스트 결제 실패 시뮬레이션");
  } else {
    await settleOrder(p, { providerRef: `TEST-${p.orderId}`, amount: p.amount });
  }
  revalidatePath("/[locale]/dashboard", "page");
  redirect(lp(locale, `/checkout/complete?orderId=${encodeURIComponent(p.orderId)}`));
}

export async function cancelMyPendingPayment(fd: FormData) {
  await ready("write");
  const user = await getCurrentUser();
  const p = getOwnPayment(String(fd.get("orderId") || ""), user);
  if (p && user) await cancelPendingOrder(p, user.email);
  revalidatePath("/[locale]/dashboard", "page");
}

/** Customer cancels at period end. Access stays until then; no further billing happens. */
export async function cancelSubscription() {
  await ready("write");
  const user = await getCurrentUser();
  if (!user) return;
  const s = activeSubscription(user.id);
  if (s && s.status === "active") {
    s.status = "cancel_scheduled";
    s.updatedAt = new Date().toISOString();
    audit(user.email, "subscription.cancel_scheduled", s.planCode);
    await save();
  }
  revalidatePath("/[locale]/dashboard", "page");
}

export async function resumeSubscription() {
  await ready("write");
  const user = await getCurrentUser();
  if (!user) return;
  const s = activeSubscription(user.id);
  if (s && s.status === "cancel_scheduled") {
    s.status = "active";
    s.updatedAt = new Date().toISOString();
    audit(user.email, "subscription.resume", s.planCode);
    await save();
  }
  revalidatePath("/[locale]/dashboard", "page");
}

// ───────── Admin ─────────
async function requireAdmin() {
  const u = await getCurrentUser();
  if (!u || !isStaffOrAdmin(u)) throw new Error("FORBIDDEN");
  return u;
}

/** Money changes (refund, manual confirm, quote amounts) stay with the owner admin. */
async function requireOwner() {
  const u = await getCurrentUser();
  if (!u || u.role !== "admin") throw new Error("FORBIDDEN");
  return u;
}

function adminDone() {
  revalidatePath("/[locale]/admin", "layout");
}

export async function adminRefund(fd: FormData) {
  await ready("write");
  const admin = await requireOwner();
  const p = findPayment(String(fd.get("orderId") || ""));
  if (!p) return;
  const amount = Math.round(Number(fd.get("amount") || 0));
  const reason = String(fd.get("reason") || "").trim() || "관리자 환불";
  await refundPayment(p, amount, reason, admin.email);
  adminDone();
}

export async function adminConfirmManual(fd: FormData) {
  await ready("write");
  const admin = await requireOwner();
  const p = findPayment(String(fd.get("orderId") || ""));
  if (p) await confirmManual(p, admin.email);
  adminDone();
}

export async function adminCancelPending(fd: FormData) {
  await ready("write");
  const admin = await requireAdmin();
  const p = findPayment(String(fd.get("orderId") || ""));
  if (p) await cancelPendingOrder(p, admin.email);
  adminDone();
}

const QuoteSchema = z.object({
  consultationId: z.string().min(1).max(80),
  title: z.string().trim().min(2).max(100),
  supply: z.coerce.number().int().min(1000).max(1_000_000_000),
});

/** Admin issues a payment request for a custom quote; the customer pays it from My Page. */
export async function adminCreateQuotePayment(fd: FormData) {
  await ready("write");
  const admin = await requireOwner();
  const v = QuoteSchema.safeParse({ consultationId: fd.get("consultationId"), title: fd.get("title"), supply: fd.get("supply") });
  if (!v.success) return;
  const c = db().consultations.find((x) => x.id === v.data.consultationId);
  if (!c) return;
  const owner = c.userId ? db().users.find((u) => u.id === c.userId) : db().users.find((u) => u.email === c.email);
  if (!owner) return; // guests must sign up with the same email before paying
  const order = await createOrder(owner, priceQuote(c.id, v.data.title, v.data.supply), { consultationId: c.id });
  if (c.status !== "awaiting_payment") {
    const now = new Date().toISOString();
    c.status = "awaiting_payment";
    c.history.push({ status: "awaiting_payment", at: now, by: admin.name, note: order.orderId });
    c.updatedAt = now;
  }
  audit(admin.email, "payment.quote_request", `${c.ticket} ${order.orderId}`);
  await save();
  adminDone();
}

const UsageSchema = z.object({ subscriptionId: z.string().min(1), delta: z.coerce.number().int().min(-10).max(10), note: z.string().max(200).optional() });

export async function adminAdjustUsage(fd: FormData) {
  await ready("write");
  const admin = await requireAdmin();
  const v = UsageSchema.safeParse({ subscriptionId: fd.get("subscriptionId"), delta: fd.get("delta"), note: fd.get("note") || undefined });
  if (!v.success || v.data.delta === 0) return;
  const s = db().subscriptions.find((x) => x.id === v.data.subscriptionId);
  if (!s) return;
  s.usage.push({ at: new Date().toISOString(), consultationId: null, delta: v.data.delta, by: admin.email, note: v.data.note });
  audit(admin.email, "subscription.usage_adjust", `${s.planCode} ${v.data.delta}`);
  await save();
  adminDone();
}
