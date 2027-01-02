import "server-only";
import { randomUUID } from "crypto";
import { audit, db, nextNumber, reload, save } from "../demo/store";
import type { Consultation, Payment, Subscription, User } from "../types";
import { ConflictError } from "../data/client";
import type { PricedItem } from "./catalog";
import { getProvider, providerById } from "./provider";

const SERVICE_BY_ITEM: Record<string, string> = {
  basic_investigation: "company-investigation",
  detail_investigation: "company-investigation",
  extra_investigation: "company-investigation",
  supplier_discovery: "china-sourcing",
  supplier_compare: "china-sourcing",
  oem_discovery: "china-oem",
  market_report: "general",
};
const KIND_BY_SERVICE: Record<string, Consultation["kind"]> = {
  "company-investigation": "investigation",
  "china-sourcing": "sourcing",
  "china-oem": "oem",
};

export function addMonths(iso: string, n: number) {
  const d = new Date(iso);
  const day = d.getUTCDate();
  d.setUTCDate(1);
  d.setUTCMonth(d.getUTCMonth() + n);
  const last = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate();
  d.setUTCDate(Math.min(day, last));
  return d.toISOString();
}

export async function nextTicket() {
  const n = await nextNumber("ticketSeq");
  const ymd = new Date().toISOString().slice(0, 10).replace(/-/g, "");
  return `NX-${ymd}-${String(n).padStart(4, "0")}`;
}

async function nextOrderId() {
  const n = await nextNumber("orderSeq");
  const ymd = new Date().toISOString().slice(0, 10).replace(/-/g, "");
  // Random suffix keeps order ids unguessable and unique across restarts.
  return `NXP-${ymd}-${String(n).padStart(4, "0")}-${randomUUID().slice(0, 6)}`;
}

// ───────── Subscriptions ─────────

/** Rolls the monthly usage window forward and expires lapsed terms. Called on every read. */
export function refreshSubscription(s: Subscription, now = new Date()) {
  const t = now.toISOString();
  if (s.status === "cancelled" || s.status === "expired") return s;
  if (s.nextBillingAt && t >= s.nextBillingAt) {
    // Term is over and no renewal payment was made (no automatic billing without a PG billing contract).
    s.status = s.status === "cancel_scheduled" ? "cancelled" : "expired";
    s.updatedAt = t;
    return s;
  }
  while (t >= s.periodEnd) {
    s.periodStart = s.periodEnd;
    s.periodEnd = addMonths(s.periodStart, 1);
  }
  return s;
}

export function activeSubscription(userId: string): Subscription | null {
  const s = db().subscriptions.find((x) => x.userId === userId && (x.status === "active" || x.status === "cancel_scheduled"));
  if (!s) return null;
  refreshSubscription(s);
  return s.status === "active" || s.status === "cancel_scheduled" ? s : null;
}

export function usedThisPeriod(s: Subscription) {
  return s.usage.filter((u) => u.at >= s.periodStart && u.at < s.periodEnd).reduce((n, u) => n + u.delta, 0);
}

export function remainingQuota(s: Subscription | null) {
  if (!s) return 0;
  return Math.max(0, s.quota - usedThisPeriod(s));
}

/** Server-side deduction. Returns false when nothing is left; the caller must not proceed. */
export function consumeQuota(userId: string, consultationId: string, by: string) {
  const s = activeSubscription(userId);
  if (!s || remainingQuota(s) <= 0) return false;
  s.usage.push({ at: new Date().toISOString(), consultationId, delta: 1, by });
  s.updatedAt = new Date().toISOString();
  return true;
}

function startSubscription(p: Payment) {
  const d = db();
  const plan = d.plans.find((x) => x.code === p.itemKey);
  if (!plan || !p.cycle) return;
  const now = new Date().toISOString();
  // Plan change: the old subscription ends now and the new one starts (no proration in this version).
  for (const old of d.subscriptions.filter((x) => x.userId === p.userId && (x.status === "active" || x.status === "cancel_scheduled"))) {
    old.status = "cancelled";
    old.updatedAt = now;
  }
  d.subscriptions.unshift({
    id: randomUUID(),
    userId: p.userId,
    planCode: plan.code,
    cycle: p.cycle,
    status: "active",
    quota: plan.monthlyInvestigations,
    periodStart: now,
    periodEnd: addMonths(now, 1),
    nextBillingAt: addMonths(now, p.cycle === "yearly" ? 12 : 1),
    usage: [],
    paymentIds: [p.id],
    isTest: p.isTest,
    createdAt: now,
    updatedAt: now,
  });
}

async function createServiceRequest(p: Payment, user: User) {
  const d = db();
  const service = SERVICE_BY_ITEM[p.itemKey] ?? "general";
  const now = new Date().toISOString();
  const id = randomUUID();
  d.consultations.unshift({
    id,
    ticket: await nextTicket(),
    kind: KIND_BY_SERVICE[service] ?? "general",
    userId: user.id,
    name: user.name,
    company: user.companyName,
    phone: user.phone,
    email: user.email,
    service,
    budget: null,
    schedule: null,
    message: p.request || "-",
    details: { orderId: p.orderId, paidItem: p.itemKey },
    attachments: [],
    relatedCompanySlug: null,
    status: "received",
    assignee: null,
    internalMemo: null,
    history: [{ status: "received", at: now, by: "system", note: p.isTest ? `테스트 결제 ${p.orderId}` : `결제 완료 ${p.orderId}` }],
    isDemo: false,
    createdAt: now,
    updatedAt: now,
  });
  p.consultationId = id;
}

function advanceQuote(p: Payment) {
  const c = db().consultations.find((x) => x.id === p.consultationId);
  if (!c || c.status === "cancelled" || c.status === "completed") return;
  const now = new Date().toISOString();
  c.status = "in_progress";
  c.history.push({ status: "in_progress", at: now, by: "system", note: p.isTest ? `테스트 결제 ${p.orderId}` : `결제 완료 ${p.orderId}` });
  c.updatedAt = now;
}

// ───────── Orders ─────────

export async function createOrder(user: User, item: PricedItem, opts: { request?: string | null; consultationId?: string | null } = {}) {
  const provider = getProvider();
  const p: Payment = {
    id: randomUUID(),
    orderId: await nextOrderId(),
    userId: user.id,
    kind: item.kind,
    itemKey: item.itemKey,
    orderName: item.orderName,
    cycle: item.cycle,
    supplyAmount: item.supplyAmount,
    vatAmount: item.vatAmount,
    amount: item.amount,
    currency: "KRW",
    provider: provider.id,
    providerRef: null,
    method: null,
    status: "pending",
    request: opts.request ?? null,
    consultationId: opts.consultationId ?? null,
    refundedAmount: 0,
    refunds: [],
    failureReason: null,
    createdAt: new Date().toISOString(),
    paidAt: null,
    cancelledAt: null,
    isTest: !provider.live,
  };
  db().payments.unshift(p);
  await save();
  return p;
}

export function findPayment(orderId: string) {
  return db().payments.find((x) => x.orderId === orderId) ?? null;
}

/** Owner-only read. Admins use the admin pages. */
export function getOwnPayment(orderId: string, user: User | null) {
  const p = findPayment(orderId);
  if (!p || !user || p.userId !== user.id) return null;
  return p;
}

/**
 * Confirms a pending order with its provider, then applies its effect once.
 * Idempotent: a second call on a settled order does nothing.
 */
export async function settleOrder(p: Payment, params: { providerRef: string; amount: number }) {
  if (p.status !== "pending") return { ok: p.status === "paid" || p.status === "test" };
  const provider = providerById(p.provider);
  if (!provider) return { ok: false, code: "PROVIDER_UNAVAILABLE" };
  const r = await provider.confirm(p, params);
  const now = new Date().toISOString();
  if (!r.ok) {
    p.status = "failed";
    p.failureReason = `${r.code} ${r.message}`.trim().slice(0, 200);
    audit("system", "payment.failed", p.orderId);
    await save();
    return { ok: false, code: r.code };
  }
  return applyPaid(p, { providerRef: r.providerRef, method: r.method, live: provider.live, now });
}

/** Records an approved payment and its effect. The money has already moved, so a clash with another edit is retried, not lost. */
async function applyPaid(p: Payment, r: { providerRef: string; method: string | null; live: boolean; now: string }, tries = 3): Promise<{ ok: boolean }> {
  p.providerRef = r.providerRef;
  p.method = r.method;
  p.paidAt = r.now;
  p.status = r.live ? "paid" : "test";
  const user = db().users.find((u) => u.id === p.userId);
  if (p.kind === "subscription") startSubscription(p);
  else if (p.kind === "one_off" && user) await createServiceRequest(p, user);
  else if (p.kind === "quote") advanceQuote(p);
  audit(user?.email ?? "system", r.live ? "payment.paid" : "payment.test_approved", p.orderId);
  try {
    await save();
  } catch (e) {
    if (!(e instanceof ConflictError) || tries <= 1) throw e;
    await reload();
    const fresh = findPayment(p.orderId);
    // The same order was settled by a second request (double click, repeated redirect).
    if (!fresh || fresh.status !== "pending") return { ok: fresh?.status === "paid" || fresh?.status === "test" };
    return applyPaid(fresh, r, tries - 1);
  }
  return { ok: true };
}

export async function failOrder(p: Payment, reason: string) {
  if (p.status !== "pending") return;
  p.status = "failed";
  p.failureReason = reason.slice(0, 200);
  await save();
}

export async function cancelPendingOrder(p: Payment, by: string) {
  if (p.status !== "pending") return false;
  p.status = "cancelled";
  p.cancelledAt = new Date().toISOString();
  audit(by, "payment.cancel_pending", p.orderId);
  await save();
  return true;
}

/** Full or partial refund through the provider. Manual (bank transfer) payments are refunded outside the PG. */
export async function refundPayment(p: Payment, amount: number, reason: string, by: string) {
  if (p.status !== "paid" && p.status !== "test") return { ok: false, code: "NOT_REFUNDABLE" };
  const left = p.amount - p.refundedAmount;
  if (!Number.isInteger(amount) || amount <= 0 || amount > left) return { ok: false, code: "BAD_AMOUNT" };
  if (p.provider !== "manual") {
    const provider = providerById(p.provider);
    if (!provider) return { ok: false, code: "PROVIDER_UNAVAILABLE" };
    const r = await provider.cancel(p, amount, reason);
    if (!r.ok) return { ok: false, code: r.code };
  }
  const now = new Date().toISOString();
  p.refundedAmount += amount;
  p.refunds.push({ amount, reason: reason.slice(0, 200), by, at: now });
  if (p.refundedAmount >= p.amount) {
    p.status = "refunded";
    p.cancelledAt = now;
    if (p.kind === "subscription") {
      const s = db().subscriptions.find((x) => x.paymentIds.includes(p.id));
      if (s && s.status !== "cancelled") { s.status = "cancelled"; s.updatedAt = now; }
    }
  }
  audit(by, "payment.refund", `${p.orderId} ${amount}`);
  await save();
  return { ok: true };
}

/** Admin confirms a bank transfer for a pending order. This is a real payment confirmed by a person. */
export async function confirmManual(p: Payment, by: string) {
  if (p.status !== "pending") return false;
  const user = db().users.find((u) => u.id === p.userId);
  p.provider = "manual";
  p.method = "BANK_TRANSFER";
  p.status = "paid";
  p.isTest = false;
  p.paidAt = new Date().toISOString();
  if (p.kind === "subscription") startSubscription(p);
  else if (p.kind === "one_off" && user) await createServiceRequest(p, user);
  else if (p.kind === "quote") advanceQuote(p);
  audit(by, "payment.manual_confirm", p.orderId);
  await save();
  return true;
}

// ───────── Reporting ─────────
export function revenueSummary() {
  const d = db();
  const net = (list: Payment[]) => list.reduce((s, p) => s + p.amount - p.refundedAmount, 0);
  const real = d.payments.filter((p) => p.status === "paid" || (p.status === "refunded" && !p.isTest));
  const test = d.payments.filter((p) => p.status === "test" || (p.status === "refunded" && p.isTest));
  const subs = d.subscriptions.filter((s) => { refreshSubscription(s); return s.status === "active" || s.status === "cancel_scheduled"; });
  const mrrOf = (list: Subscription[]) => list.reduce((sum, s) => {
    const plan = d.plans.find((x) => x.code === s.planCode);
    if (!plan) return sum;
    return sum + (s.cycle === "yearly" ? Math.round((plan.price * 10) / 12) : plan.price);
  }, 0);
  return {
    realRevenue: net(real),
    testRevenue: net(test),
    realSubs: subs.filter((s) => !s.isTest).length,
    testSubs: subs.filter((s) => s.isTest).length,
    mrr: mrrOf(subs.filter((s) => !s.isTest)),
    testMrr: mrrOf(subs.filter((s) => s.isTest)),
    pending: d.payments.filter((p) => p.status === "pending").length,
  };
}

/** True when a payment counts as real money (test approvals never do). */
export function isRealPayment(p: Payment) {
  return !p.isTest && (p.status === "paid" || p.status === "refunded");
}
/** True when a payment is a settled test approval (shown, never counted as revenue). */
export function isSettledTestPayment(p: Payment) {
  return p.isTest && (p.status === "test" || p.status === "refunded");
}

export interface CustomerPaymentSummary {
  userId: string;
  count: number;
  realTotal: number; // net of refunds, test excluded
  testTotal: number; // net of refunds, never revenue
  refunded: number;
  pending: number;
  lastAt: string | null;
  plans: string[]; // plan codes this customer has paid for (subscription orders)
}

/** Per-customer totals for the admin payments screen, using the same rules as revenueSummary. */
export function customerPaymentSummary(payments: Payment[], userId: string): CustomerPaymentSummary {
  const mine = payments.filter((p) => p.userId === userId);
  const net = (p: Payment) => p.amount - p.refundedAmount;
  return {
    userId,
    count: mine.length,
    realTotal: mine.filter(isRealPayment).reduce((s, p) => s + net(p), 0),
    testTotal: mine.filter(isSettledTestPayment).reduce((s, p) => s + net(p), 0),
    refunded: mine.reduce((s, p) => s + p.refundedAmount, 0),
    pending: mine.filter((p) => p.status === "pending").length,
    lastAt: mine.reduce<string | null>((m, p) => (!m || p.createdAt > m ? p.createdAt : m), null),
    plans: [...new Set(mine.filter((p) => p.kind === "subscription").map((p) => p.itemKey))],
  };
}

export function customerPaymentSummaries(): CustomerPaymentSummary[] {
  const d = db();
  const ids = [...new Set(d.payments.map((p) => p.userId))];
  return ids
    .map((id) => customerPaymentSummary(d.payments, id))
    .sort((a, b) => b.realTotal - a.realTotal || b.testTotal - a.testTotal || (b.lastAt ?? "").localeCompare(a.lastAt ?? ""));
}
