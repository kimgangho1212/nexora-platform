import { NextResponse, type NextRequest } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { SITE_URL } from "@/lib/config";
import { failOrder, getOwnPayment } from "@/lib/payments/service";
import { ready } from "@/lib/demo/store";

export async function GET(req: NextRequest) {
  await ready();
  const sp = req.nextUrl.searchParams;
  const orderId = sp.get("orderId") ?? "";
  const prefix = sp.get("locale") === "zh" ? "/zh" : "";
  const p = getOwnPayment(orderId, await getCurrentUser());
  // A closed window (PAY_PROCESS_CANCELED) leaves the order pending so the customer can retry.
  if (p && sp.get("code") !== "PAY_PROCESS_CANCELED") await failOrder(p, `${sp.get("code") ?? "FAILED"} ${sp.get("message") ?? ""}`);
  if (!p) return NextResponse.redirect(new URL(`${prefix}/dashboard#payments`, SITE_URL));
  return NextResponse.redirect(new URL(`${prefix}/checkout/complete?orderId=${encodeURIComponent(orderId)}`, SITE_URL));
}
