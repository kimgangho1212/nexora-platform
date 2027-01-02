import { getTranslations, setRequestLocale } from "next-intl/server";
import { redirect } from "next/navigation";
import { Link } from "@/i18n/routing";
import { CheckoutForm } from "@/components/checkout/CheckoutForm";
import { OrderSummary, SellerInfo } from "@/components/checkout/OrderSummary";
import { getCurrentUser } from "@/lib/auth";
import { db, ready } from "@/lib/demo/store";
import { EXTRA_INVESTIGATION, priceOneOff, priceSubscription } from "@/lib/payments/catalog";
import { getProvider } from "@/lib/payments/provider";
import { activeSubscription } from "@/lib/payments/service";
import { pageMeta } from "@/lib/seo";
import { tr } from "@/lib/utils";

type SP = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  await ready();
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "checkout" });
  return pageMeta({ locale, path: "/checkout", title: `${t("title")} | NEXORA`, description: t("desc"), noindex: true });
}

export default async function CheckoutPage({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<SP> }) {
  await ready();
  const { locale } = await params;
  setRequestLocale(locale);
  const sp = await searchParams;
  const type = one(sp.type) === "subscription" ? "subscription" : "one_off";
  const item = one(sp.item);
  const plan = one(sp.plan);
  const cycle = one(sp.cycle) === "yearly" ? "yearly" : "monthly";
  const user = await getCurrentUser();
  const prefix = locale === "ko" ? "" : `/${locale}`;
  if (!user) {
    const here = `/checkout?${new URLSearchParams({ type, ...(item ? { item } : {}), ...(plan ? { plan, cycle } : {}) }).toString()}`;
    redirect(`${prefix}/login?next=${encodeURIComponent(here)}`);
  }
  const t = await getTranslations("checkout");
  const priced = type === "subscription"
    ? priceSubscription(db().plans.find((p) => p.code === plan), cycle)
    : priceOneOff(item, !!activeSubscription(user.id));
  const live = getProvider().live;
  return (
    <div className="bg-surface pb-20">
      <div className="bg-navy-900 text-white"><div className="container max-w-4xl py-12"><p className="eyebrow mb-3 text-gold">Checkout</p><h1 className="text-[30px] font-extrabold text-white">{t("title")}</h1><p className="mt-2 text-white/70">{t("desc")}</p></div></div>
      <div className="container max-w-4xl py-10">
        {!priced ? (
          <div className="card p-8 text-center"><p className="text-ink-muted">{t("invalidItem")}</p><Link href="/consultation" className="btn-navy mt-5">{t("customQuote")}</Link></div>
        ) : (
          <div className="grid gap-6 lg:grid-cols-[1fr_380px]">
            <div className="grid content-start gap-6">
              {!live && (
                <div className="rounded-xl border border-gold/40 bg-gold-soft p-5" role="note">
                  <p className="font-bold text-gold-dark">{t("testMode")}</p>
                  <p className="mt-1 text-sm text-ink-muted">{t("testModeDesc")}</p>
                </div>
              )}
              {type === "subscription" && (
                <div className="card p-5">
                  <p className="mb-3 text-sm font-semibold text-ink-subtle">{t("cycle")}</p>
                  <div className="grid grid-cols-2 gap-2" role="group">
                    {(["monthly", "yearly"] as const).map((c) => (
                      <Link key={c} href={`/checkout?type=subscription&plan=${plan}&cycle=${c}`} aria-current={c === cycle ? "true" : undefined} className={`flex min-h-[48px] items-center justify-center rounded-lg border px-3 text-sm font-semibold ${c === cycle ? "border-navy bg-navy text-white" : "border-line bg-white text-navy"}`}>{t(c)}</Link>
                    ))}
                  </div>
                </div>
              )}
              {item === EXTRA_INVESTIGATION.key && <p className="text-sm text-ink-muted">{t("extraNote")}</p>}
              {type === "one_off" && <p className="text-sm text-ink-muted">{t("baseScope")}</p>}
              <div className="card p-6">
                <CheckoutForm type={type} item={item || undefined} plan={plan || undefined} cycle={type === "subscription" ? cycle : undefined} needsRequest={type === "one_off"} />
              </div>
              <SellerInfo />
            </div>
            <div className="lg:sticky lg:top-24 lg:self-start">
              <OrderSummary name={tr(priced.orderName, locale)} cycle={priced.cycle} supply={priced.supplyAmount} vat={priced.vatAmount} total={priced.amount} locale={locale} />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
