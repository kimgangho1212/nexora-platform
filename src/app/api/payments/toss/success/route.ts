import { NextResponse, type NextRequest } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { SITE_URL } from "@/lib/config";
import { getOwnPayment, settleOrder } from "@/lib/payments/service";
import { ready } from "@/lib/demo/store";

/** Toss redirects here after the customer authorises a payment. The server confirms it and checks the amount. */
export async function GET(req: NextRequest) {
  await ready();
  const sp = req.nextUrl.searchParams;
  const orderId = sp.get("orderId") ?? "";
  const paymentKey = sp.get("paymentKey") ?? "";
  const amount = Number(sp.get("amount"));
  const prefix = sp.get("locale") === "zh" ? "/zh" : "";
  const user = await getCurrentUser();
  const p = getOwnPayment(orderId, user);
  if (!p || p.provider !== "toss" || !paymentKey) return NextResponse.redirect(new URL(`${prefix}/dashboard#payments`, SITE_URL));
  await settleOrder(p, { providerRef: paymentKey, amount });
  return NextResponse.redirect(new URL(`${prefix}/checkout/complete?orderId=${encodeURIComponent(orderId)}`, SITE_URL));
}
