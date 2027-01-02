import { getTranslations, setRequestLocale } from "next-intl/server";
import { redirect } from "next/navigation";
import { OrderSummary, SellerInfo } from "@/components/checkout/OrderSummary";
import { TossPayButton } from "@/components/checkout/TossPayButton";
import { getCurrentUser } from "@/lib/auth";
import { providerById } from "@/lib/payments/provider";
import { getOwnPayment } from "@/lib/payments/service";
import { testPaymentAction } from "@/app/actions/payment";
import { pageMeta } from "@/lib/seo";
import { tr } from "@/lib/utils";
import { ready } from "@/lib/demo/store";

type SP = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  await ready();
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "checkout" });
  return pageMeta({ locale, path: "/checkout/pay", title: `${t("title")} | NEXORA`, description: t("desc"), noindex: true });
}

export default async function PayPage({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<SP> }) {
  await ready();
  const { locale } = await params;
  setRequestLocale(locale);
  const orderId = one((await searchParams).orderId);
  const prefix = locale === "ko" ? "" : `/${locale}`;
  const user = await getCurrentUser();
  if (!user) redirect(`${prefix}/login?next=${encodeURIComponent(`/checkout/pay?orderId=${orderId}`)}`);
  // Only the order's owner can open it; anyone else is sent to their own page.
  const p = getOwnPayment(orderId, user);
  if (!p) redirect(`${prefix}/dashboard#payments`);
  if (p.status !== "pending") redirect(`${prefix}/checkout/complete?orderId=${encodeURIComponent(orderId)}`);
  const t = await getTranslations("checkout");
  const provider = providerById(p.provider);
  return (
    <div className="bg-surface pb-20">
      <div className="bg-navy-900 text-white"><div className="container max-w-4xl py-12"><p className="eyebrow mb-3 text-gold">Payment</p><h1 className="text-[30px] font-extrabold text-white">{t("title")}</h1></div></div>
      <div className="container grid max-w-4xl gap-6 py-10 lg:grid-cols-[1fr_380px]">
        <div className="grid content-start gap-6">
          {p.provider === "test" ? (
            <div className="card p-6" data-testid="test-pay-panel">
              <p className="font-bold text-gold-dark">{t("testMode")}</p>
              <p className="mt-2 text-sm text-ink-muted">{t("testModeDesc")}</p>
              <form action={testPaymentAction} className="mt-5 grid gap-2 sm:grid-cols-2">
                <input type="hidden" name="orderId" value={p.orderId} />
                <button name="outcome" value="approve" className="btn-navy">{t("testApprove")}</button>
                <button name="outcome" value="fail" className="btn-outline">{t("testFail")}</button>
              </form>
            </div>
          ) : provider?.clientKey ? (
            <div className="card p-6">
              <p className="mb-4 text-sm text-ink-muted">{t("liveNote")}</p>
              <TossPayButton clientKey={provider.clientKey} customerKey={user.id} orderId={p.orderId} orderName={tr(p.orderName, "ko").slice(0, 100)} amount={p.amount} email={user.email} name={user.name} locale={locale} />
            </div>
          ) : (
            <p className="card p-6 text-danger">{t("sellerInfoMissing")}</p>
          )}
          <SellerInfo />
        </div>
        <OrderSummary name={tr(p.orderName, locale)} cycle={p.cycle} supply={p.supplyAmount} vat={p.vatAmount} total={p.amount} locale={locale} orderId={p.orderId} />
      </div>
    </div>
  );
}
