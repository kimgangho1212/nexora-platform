"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";

type TossPayment = { requestPayment(o: Record<string, unknown>): Promise<void> };
type TossFactory = (clientKey: string) => { payment(o: { customerKey: string }): TossPayment };

function loadSdk(): Promise<TossFactory> {
  const w = window as unknown as { TossPayments?: TossFactory };
  if (w.TossPayments) return Promise.resolve(w.TossPayments);
  return new Promise((resolve, reject) => {
    const s = document.createElement("script");
    s.src = "https://js.tosspayments.com/v2/standard";
    s.onload = () => (w.TossPayments ? resolve(w.TossPayments) : reject(new Error("sdk")));
    s.onerror = () => reject(new Error("sdk"));
    document.head.appendChild(s);
  });
}

/** Opens the Toss Payments window. Card details are entered there, never on NEXORA. */
export function TossPayButton({ clientKey, customerKey, orderId, orderName, amount, email, name, locale }: { clientKey: string; customerKey: string; orderId: string; orderName: string; amount: number; email: string; name: string; locale: string }) {
  const t = useTranslations("checkout");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  async function pay() {
    setBusy(true);
    setErr(null);
    try {
      const factory = await loadSdk();
      const origin = window.location.origin;
      await factory(clientKey).payment({ customerKey }).requestPayment({
        method: "CARD",
        amount: { currency: "KRW", value: amount },
        orderId,
        orderName,
        customerEmail: email,
        customerName: name,
        successUrl: `${origin}/api/payments/toss/success?locale=${locale}`,
        failUrl: `${origin}/api/payments/toss/fail?locale=${locale}`,
      });
    } catch (e) {
      setErr(e instanceof Error ? e.message : "error");
      setBusy(false);
    }
  }
  return (
    <div className="grid gap-2">
      <button type="button" onClick={pay} disabled={busy} className="btn-navy w-full">{busy ? t("processing") : t("openPg")}</button>
      {err && <p role="alert" className="text-sm text-danger">{err}</p>}
    </div>
  );
}
