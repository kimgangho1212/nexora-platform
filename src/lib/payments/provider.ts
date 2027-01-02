import "server-only";
import { db } from "../demo/store";
import type { Payment, PaymentProviderId } from "../types";

/**
 * Payment Provider interface.
 * - `test`: default. Nothing is charged; an approval is recorded as status "test", never "paid".
 * - `toss`: Toss Payments, enabled only when PAYMENT_PROVIDER=toss and both keys are set.
 * Other PGs (PortOne, KG Inicis …) can be added by implementing this interface.
 * Card data never touches this server: the PG's own window collects it.
 */
export interface ConfirmResult { ok: true; providerRef: string; method: string | null; approvedAmount: number }
export interface ConfirmError { ok: false; code: string; message: string }

export interface PaymentProvider {
  id: Exclude<PaymentProviderId, "manual">;
  live: boolean; // true = real money moves
  /** Public key the browser needs to open the PG window (never a secret). */
  clientKey: string | null;
  confirm(p: Payment, params: { providerRef: string; amount: number }): Promise<ConfirmResult | ConfirmError>;
  cancel(p: Payment, amount: number, reason: string): Promise<{ ok: true } | ConfirmError>;
  /** Re-reads a payment from the PG. Used to verify webhooks instead of trusting their body. */
  lookup(providerRef: string): Promise<{ orderId: string; status: string; amount: number; method: string | null } | null>;
}

const testProvider: PaymentProvider = {
  id: "test",
  live: false,
  clientKey: null,
  async confirm(p) {
    return { ok: true, providerRef: `TEST-${p.orderId}`, method: "TEST", approvedAmount: p.amount };
  },
  async cancel() {
    return { ok: true };
  },
  async lookup() {
    return null;
  },
};

const TOSS_API = "https://api.tosspayments.com/v1";

function tossAuth() {
  const secret = process.env.TOSS_SECRET_KEY || "";
  return `Basic ${Buffer.from(`${secret}:`).toString("base64")}`;
}

async function tossFetch(path: string, init: RequestInit & { idempotencyKey?: string } = {}) {
  const headers: Record<string, string> = { Authorization: tossAuth(), "Content-Type": "application/json" };
  if (init.idempotencyKey) headers["Idempotency-Key"] = init.idempotencyKey;
  const res = await fetch(`${TOSS_API}${path}`, { ...init, headers, cache: "no-store" });
  const body = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  return { ok: res.ok, body };
}

const tossProvider: PaymentProvider = {
  id: "toss",
  live: true,
  clientKey: process.env.NEXT_PUBLIC_TOSS_CLIENT_KEY || null,
  async confirm(p, { providerRef, amount }) {
    // Amount check happens before calling the PG: the browser's amount must equal the server's order.
    if (amount !== p.amount) return { ok: false, code: "AMOUNT_MISMATCH", message: "amount mismatch" };
    const r = await tossFetch("/payments/confirm", {
      method: "POST",
      body: JSON.stringify({ paymentKey: providerRef, orderId: p.orderId, amount: p.amount }),
      idempotencyKey: `confirm-${p.orderId}`,
    });
    if (!r.ok) return { ok: false, code: String(r.body.code ?? "CONFIRM_FAILED"), message: String(r.body.message ?? "") };
    if (r.body.status !== "DONE" || Number(r.body.totalAmount) !== p.amount) {
      return { ok: false, code: "NOT_DONE", message: String(r.body.status ?? "") };
    }
    return { ok: true, providerRef, method: (r.body.method as string) ?? null, approvedAmount: Number(r.body.totalAmount) };
  },
  async cancel(p, amount, reason) {
    if (!p.providerRef) return { ok: false, code: "NO_REF", message: "missing paymentKey" };
    const r = await tossFetch(`/payments/${encodeURIComponent(p.providerRef)}/cancel`, {
      method: "POST",
      body: JSON.stringify({ cancelReason: reason.slice(0, 200), cancelAmount: amount }),
      idempotencyKey: `cancel-${p.orderId}-${p.refunds.length + 1}`,
    });
    if (!r.ok) return { ok: false, code: String(r.body.code ?? "CANCEL_FAILED"), message: String(r.body.message ?? "") };
    return { ok: true };
  },
  async lookup(providerRef) {
    const r = await tossFetch(`/payments/${encodeURIComponent(providerRef)}`);
    if (!r.ok) return null;
    return { orderId: String(r.body.orderId), status: String(r.body.status), amount: Number(r.body.totalAmount), method: (r.body.method as string) ?? null };
  },
};

export function isLivePaymentConfigured() {
  return process.env.PAYMENT_PROVIDER === "toss" && Boolean(process.env.TOSS_SECRET_KEY && process.env.NEXT_PUBLIC_TOSS_CLIENT_KEY);
}

/** Real payments need both a configured PG and the site switched to live mode. Otherwise every order is a test order. */
export function getProvider(): PaymentProvider {
  return isLivePaymentConfigured() && db().settings.operationMode === "live" ? tossProvider : testProvider;
}

export function providerById(id: PaymentProviderId): PaymentProvider | null {
  if (id === "test") return testProvider;
  if (id === "toss") return isLivePaymentConfigured() ? tossProvider : null;
  return null;
}
