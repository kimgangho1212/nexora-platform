import { NextResponse, type NextRequest } from "next/server";
import { audit, save, ready } from "@/lib/demo/store";
import { getProvider } from "@/lib/payments/provider";
import { findPayment } from "@/lib/payments/service";

/**
 * PG webhook. The body is never trusted: the payment is re-read from the PG API with our secret key,
 * and only a matching orderId + amount is accepted. Repeated deliveries are harmless (idempotent).
 */
export async function POST(req: NextRequest) {
  await ready();
  const provider = getProvider();
  if (!provider.live) return NextResponse.json({ ok: false, error: "test mode" }, { status: 404 });
  const body = (await req.json().catch(() => null)) as { data?: { paymentKey?: string } } | null;
  const key = body?.data?.paymentKey;
  if (!key) return NextResponse.json({ ok: false }, { status: 400 });
  const remote = await provider.lookup(key);
  if (!remote) return NextResponse.json({ ok: false }, { status: 400 });
  const p = findPayment(remote.orderId);
  if (!p || p.providerRef !== key || remote.amount !== p.amount) return NextResponse.json({ ok: false }, { status: 400 });
  // Cancellations made in the PG dashboard are mirrored here; confirmations go through the success route.
  if ((remote.status === "CANCELED" || remote.status === "ABORTED" || remote.status === "EXPIRED") && p.status === "paid") {
    p.status = "refunded";
    p.refundedAmount = p.amount;
    p.cancelledAt = new Date().toISOString();
    audit("webhook", "payment.cancelled_at_pg", p.orderId);
    await save();
  }
  return NextResponse.json({ ok: true });
}
