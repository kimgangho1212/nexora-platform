import { getTranslations, setRequestLocale } from "next-intl/server";
import { redirect } from "next/navigation";
import { CheckCircle2, Clock3, XCircle } from "lucide-react";
import { Link } from "@/i18n/routing";
import { getCurrentUser } from "@/lib/auth";
import { db, ready } from "@/lib/demo/store";
import { getOwnPayment } from "@/lib/payments/service";
import { pageMeta } from "@/lib/seo";
import { formatKRW, tr } from "@/lib/utils";

type SP = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  await ready();
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "checkout" });
  return pageMeta({ locale, path: "/checkout/complete", title: `${t("title")} | NEXORA`, description: t("desc"), noindex: true });
}

export default async function CompletePage({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<SP> }) {
  await ready();
  const { locale } = await params;
  setRequestLocale(locale);
  const orderId = one((await searchParams).orderId);
  const prefix = locale === "ko" ? "" : `/${locale}`;
  const user = await getCurrentUser();
  const p = getOwnPayment(orderId, user);
  if (!p) redirect(`${prefix}/dashboard#payments`);
  const t = await getTranslations("checkout");
  const tp = await getTranslations("payment");
  const td = await getTranslations("dashboard");
  const ok = p.status === "paid" || p.status === "test";
  const ticket = p.consultationId ? db().consultations.find((c) => c.id === p.consultationId)?.ticket : null;
  const title = p.status === "test" ? t("completeTitle") : p.status === "paid" ? t("completePaid") : p.status === "pending" ? t("completePending") : t("completeFailed");
  const Icon = ok ? CheckCircle2 : p.status === "pending" ? Clock3 : XCircle;
  return (
    <div className="bg-surface pb-20">
      <div className="container max-w-2xl py-16">
        <div className="card p-8 text-center" role="status" data-testid="payment-result" data-status={p.status}>
          <Icon className={`mx-auto h-12 w-12 ${ok ? "text-success" : p.status === "pending" ? "text-gold-dark" : "text-danger"}`} aria-hidden />
          <h1 className="mt-4 text-2xl font-extrabold">{title}</h1>
          {p.status === "test" && <p className="mt-2 text-ink-muted">{t("completeTestDesc")}</p>}
          {ok && p.kind === "subscription" && <p className="mt-2 text-ink-muted">{t("completeSubDesc")}</p>}
          {ok && p.kind === "one_off" && <p className="mt-2 text-ink-muted">{t("completeServiceDesc")}</p>}
          <dl className="mx-auto mt-6 grid max-w-sm gap-2 rounded-lg bg-navy-50 p-4 text-left text-sm">
            <div className="flex justify-between gap-3"><dt className="text-ink-subtle">{t("orderId")}</dt><dd className="font-mono">{p.orderId}</dd></div>
            <div className="flex justify-between gap-3"><dt className="text-ink-subtle">{t("item")}</dt><dd className="text-right font-semibold">{tr(p.orderName, locale)}</dd></div>
            <div className="flex justify-between gap-3"><dt className="text-ink-subtle">{t("total")}</dt><dd className="font-bold">{formatKRW(p.amount, locale)}</dd></div>
            <div className="flex justify-between gap-3"><dt className="text-ink-subtle">{td("paymentStatus")}</dt><dd><span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${p.status === "test" ? "bg-gold-soft text-gold-dark" : ok ? "bg-green-50 text-success" : "bg-red-50 text-danger"}`}>{tp(`status.${p.status}`)}</span></dd></div>
            {ticket && <div className="flex justify-between gap-3"><dt className="text-ink-subtle">{t("ticket")}</dt><dd className="font-mono font-bold text-gold-dark" data-testid="paid-ticket">{ticket}</dd></div>}
          </dl>
          <div className="mt-6 flex flex-wrap justify-center gap-2">
            {(p.status === "failed" || p.status === "pending") && p.kind !== "quote" && (
              <Link href={p.kind === "subscription" ? `/checkout?type=subscription&plan=${p.itemKey}&cycle=${p.cycle ?? "monthly"}` : `/checkout?type=one_off&item=${p.itemKey}`} className="btn-outline">{t("retry")}</Link>
            )}
            <Link href="/dashboard#payments" className="btn-navy">{t("toDashboard")}</Link>
          </div>
        </div>
      </div>
    </div>
  );
}
