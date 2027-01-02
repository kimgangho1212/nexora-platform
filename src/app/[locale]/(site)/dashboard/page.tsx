import { getTranslations, setRequestLocale } from "next-intl/server";
import { redirect } from "next/navigation";
import { Bell, CalendarDays, FileDown, Heart, MessageSquareText, UserRound, CreditCard, Receipt } from "lucide-react";
import { Link } from "@/i18n/routing";
import { CompanyCard } from "@/components/CompanyCard";
import { StatusTimeline } from "@/components/StatusTimeline";
import { getCurrentUser } from "@/lib/auth";
import { db, ready } from "@/lib/demo/store";
import { getCompany } from "@/lib/repo";
import { pageMeta } from "@/lib/seo";
import { formatDate, formatKRW, tr } from "@/lib/utils";
import { activeSubscription, remainingQuota, usedThisPeriod } from "@/lib/payments/service";
import { EXTRA_INVESTIGATION } from "@/lib/payments/catalog";
import { ownsConsultation, unreadStaffMessagesForCustomer } from "@/lib/inbox";
import { cancelMyPendingPayment, cancelSubscription, resumeSubscription } from "@/app/actions/payment";
import { logoutAction } from "@/app/actions/auth";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  await ready();
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "dashboard" });
  return pageMeta({ locale, path: "/dashboard", title: `${t("title")} | NEXORA`, description: t("title"), noindex: true });
}

export default async function DashboardPage({ params }: { params: Promise<{ locale: string }> }) {
  await ready();
  const { locale } = await params;
  setRequestLocale(locale);
  const user = await getCurrentUser();
  if (!user) redirect(`${locale === "ko" ? "" : "/" + locale}/login?next=/dashboard`);
  const t = await getTranslations("dashboard");
  const ta = await getTranslations("auth");
  const ts = await getTranslations("status");
  const tcs = await getTranslations("consult.services");
  const tn = await getTranslations("nav");
  const ti = await getTranslations("inquiry");
  // Customers only ever see their own records (by account id, or by the verified email they signed up with).
  const mine = db().consultations.filter((c) => ownsConsultation(user, c));
  const sub = activeSubscription(user.id);
  const payments = db().payments.filter((p) => p.userId === user.id);
  const pendingPays = payments.filter((p) => p.status === "pending");
  const tp = await getTranslations("payment");
  const tco = await getTranslations("checkout");
  const favs = user.favorites.map((s) => getCompany(s)).filter((c): c is NonNullable<typeof c> => !!c);
  const menu = [
    { id: "profile", Icon: UserRound }, { id: "favorites", Icon: Heart }, { id: "consultations", Icon: MessageSquareText },
    { id: "subscription", Icon: CreditCard }, { id: "payments", Icon: Receipt }, { id: "reports", Icon: FileDown }, { id: "notifications", Icon: Bell },
  ];
  return (
    <div className="bg-surface pb-20">
      <div className="border-b border-line bg-white">
        <div className="container flex flex-wrap items-end justify-between gap-4 py-8">
          <div><p className="eyebrow mb-2">My Page</p><h1 className="text-[26px] font-extrabold">{t("welcome", { name: user.name })}</h1></div>
          <form action={logoutAction}><button className="btn-outline btn-sm">{tn("logout")}</button></form>
        </div>
      </div>
      {user.role === "staff" && (
        <div className="container pt-6">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-gold/50 bg-gold-soft px-5 py-4" data-testid="staff-banner">
            <p className="text-sm font-semibold text-navy">{t("staffBanner")}</p>
            <div className="flex flex-wrap gap-2"><Link href="/inbox" className="btn-gold btn-sm">{t("goInbox")}</Link><Link href="/admin" className="btn-navy btn-sm">{t("goAdmin")}</Link></div>
          </div>
        </div>
      )}
      {user.role === "admin" && (
        <div className="container pt-6">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-gold/50 bg-gold-soft px-5 py-4" data-testid="admin-banner">
            <p className="text-sm font-semibold text-navy">{t("adminBanner")}</p>
            <div className="flex flex-wrap gap-2"><Link href="/inbox" className="btn-gold btn-sm">{t("goInbox")}</Link><Link href="/admin" className="btn-navy btn-sm">{t("goAdmin")}</Link></div>
          </div>
        </div>
      )}
      <div className="container grid gap-8 py-8 lg:grid-cols-[220px_1fr]">
        <nav aria-label={t("title")} className="lg:sticky lg:top-24 lg:self-start">
          <ul className="flex gap-1 overflow-x-auto lg:grid">
            {menu.map(({ id, Icon }) => (
              <li key={id}><a href={`#${id}`} className="flex min-h-[44px] items-center gap-2 whitespace-nowrap rounded-lg px-3 text-sm font-semibold text-navy hover:bg-white"><Icon className="h-4 w-4 text-gold-dark" aria-hidden />{t(`menu.${id}`)}</a></li>
            ))}
            <li><Link href="/exhibitions" className="flex min-h-[44px] items-center gap-2 whitespace-nowrap rounded-lg px-3 text-sm font-semibold text-navy hover:bg-white" data-testid="dash-exhibitions"><CalendarDays className="h-4 w-4 text-gold-dark" aria-hidden />{t("menu.exhibitions")}</Link></li>
          </ul>
        </nav>
        <div className="grid gap-6">
          <section id="profile" className="card scroll-mt-32 p-6">
            <h2 className="mb-4 text-lg font-bold">{t("menu.profile")}</h2>
            <dl className="grid gap-3 text-[15px] sm:grid-cols-2">
              <div><dt className="text-sm text-ink-subtle">{ta("email")}</dt><dd>{user.email}</dd></div>
              <div><dt className="text-sm text-ink-subtle">{ta("role")}</dt><dd>{user.role === "admin" ? tn("admin") : ta(`roles.${user.role}`)}</dd></div>
              <div><dt className="text-sm text-ink-subtle">{ta("phone")}</dt><dd>{user.phone}</dd></div>
              <div><dt className="text-sm text-ink-subtle">{ta("companyName")}</dt><dd>{user.companyName ?? "—"}</dd></div>
              <div><dt className="text-sm text-ink-subtle">{t("approval")}</dt><dd>{t(`approvalStatus.${user.approval}`)}</dd></div>
            </dl>
          </section>

          <section id="favorites" className="scroll-mt-32">
            <h2 className="mb-4 text-lg font-bold">{t("menu.favorites")}</h2>
            {favs.length ? (
              <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">{favs.map((c) => <CompanyCard key={c.slug} c={c} favorited />)}</div>
            ) : (
              <p className="card p-6 text-ink-muted">{t("noFavorites")} <Link href="/companies" className="font-semibold text-primary">{tn("companies")} →</Link></p>
            )}
          </section>

          <section id="consultations" className="scroll-mt-32">
            <h2 className="mb-4 text-lg font-bold">{t("menu.consultations")}</h2>
            {mine.length ? (
              <ul className="grid gap-4">
                {mine.map((c) => (
                  <li key={c.id} className="card grid gap-5 p-6 md:grid-cols-[1fr_220px]" data-testid="my-consultation">
                    <div>
                      <p className="font-mono text-sm font-bold text-gold-dark">{c.ticket}</p>
                      <h3 className="mt-1 text-[16px] font-bold">{tcs.has(c.service) ? tcs(c.service) : c.service}</h3>
                      <p className="mt-1 text-sm text-ink-subtle">{t("requestedAt")}: {formatDate(c.createdAt, locale)}</p>
                      <p className="mt-3 line-clamp-2 text-sm text-ink-muted">{c.message}</p>
                      <p className="mt-3 flex flex-wrap items-center gap-2"><span className="rounded-full bg-primary-soft px-3 py-1 text-xs font-bold text-primary">{t("status")}: {ts(c.status)}</span>
                        {unreadStaffMessagesForCustomer(c) > 0 && <span className="rounded-full bg-gold px-3 py-1 text-xs font-bold text-navy-900" data-testid="new-reply-badge">{ti("newReplies", { count: unreadStaffMessagesForCustomer(c) })}</span>}</p>
                      <Link href={`/dashboard/consultations/${c.id}`} className="btn-outline btn-sm mt-4" data-testid="open-thread">{ti("open")}</Link>
                    </div>
                    <div><p className="mb-2 text-sm font-semibold text-ink-subtle">{t("timeline")}</p><StatusTimeline history={c.history} /></div>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="card p-6 text-ink-muted">{t("noConsultations")} <Link href="/consultation" className="font-semibold text-primary">{tn("support")} →</Link></p>
            )}
          </section>

          <section id="subscription" className="card scroll-mt-32 p-6" data-testid="subscription-card">
            <h2 className="mb-3 text-lg font-bold">{t("menu.subscription")}</h2>
            {sub ? (
              <>
                <dl className="grid gap-3 text-[15px] sm:grid-cols-2">
                  <div><dt className="text-sm text-ink-subtle">{t("plan")}</dt><dd className="font-bold text-navy" data-testid="sub-plan">{sub.planCode} {sub.isTest && <span className="ml-1 rounded bg-gold-soft px-1.5 text-[11px] font-bold text-gold-dark">{t("testBadge")}</span>}</dd></div>
                  <div><dt className="text-sm text-ink-subtle">{t("cycle")}</dt><dd>{tco(sub.cycle)}</dd></div>
                  <div><dt className="text-sm text-ink-subtle">{t("remaining")}</dt><dd><strong data-testid="sub-remaining">{remainingQuota(sub)}</strong> / {sub.quota} <span className="text-sm text-ink-subtle">({t("periodUsage")} {usedThisPeriod(sub)})</span></dd></div>
                  <div><dt className="text-sm text-ink-subtle">{sub.status === "cancel_scheduled" ? t("termEnd") : t("nextBilling")}</dt><dd>{formatDate(sub.nextBillingAt, locale)} · <span className="font-semibold">{t(`subStatus.${sub.status}`)}</span></dd></div>
                </dl>
                <p className="mt-4 text-sm text-ink-subtle">{t("renewNote")}</p>
                <div className="mt-4 flex flex-wrap gap-2">
                  <Link href={`/checkout?type=subscription&plan=${sub.planCode}&cycle=${sub.cycle}`} className="btn-outline btn-sm">{t("renew")}</Link>
                  <Link href="/pricing" className="btn-outline btn-sm">{t("changePlan")}</Link>
                  {remainingQuota(sub) === 0 && <Link href={`/checkout?type=one_off&item=${EXTRA_INVESTIGATION.key}`} className="btn-outline btn-sm">{t("extraBuy")}</Link>}
                  {sub.status === "active" ? (
                    <form action={cancelSubscription}><button className="btn-outline btn-sm text-danger" data-testid="cancel-sub">{t("cancelSub")}</button></form>
                  ) : (
                    <form action={resumeSubscription}><button className="btn-outline btn-sm">{t("resumeSub")}</button></form>
                  )}
                </div>
              </>
            ) : (
              <>
                <p className="text-[15px]">{t("plan")}: <strong data-testid="sub-plan">{t("planFree")}</strong></p>
                <p className="text-[15px]">{t("remaining")}: <strong>0</strong></p>
                <Link href="/pricing" className="btn-outline btn-sm mt-4">{tn("pricing")}</Link>
              </>
            )}
          </section>

          <section id="payments" className="card scroll-mt-32 p-6">
            <h2 className="mb-3 text-lg font-bold">{t("menu.payments")}</h2>
            {pendingPays.length > 0 && (
              <div className="mb-5 grid gap-2">
                <p className="text-sm font-bold text-gold-dark">{t("pendingPayments")}</p>
                {pendingPays.map((p) => (
                  <div key={p.id} className="flex flex-wrap items-center gap-3 rounded-lg border border-gold/40 bg-gold-soft px-4 py-3 text-sm" data-testid="pending-payment">
                    <span className="font-semibold">{tr(p.orderName, locale)}</span>
                    <span className="font-bold">{formatKRW(p.amount, locale)}</span>
                    <Link href={`/checkout/pay?orderId=${encodeURIComponent(p.orderId)}`} className="btn-navy btn-sm ml-auto">{t("payNow")}</Link>
                    {p.kind !== "quote" && <form action={cancelMyPendingPayment}><input type="hidden" name="orderId" value={p.orderId} /><button className="btn-outline btn-sm">{t("cancelOrder")}</button></form>}
                  </div>
                ))}
              </div>
            )}
            {payments.filter((p) => p.status !== "pending").length === 0 ? <p className="text-ink-muted">{t("noPayments")}</p> : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[560px] text-left text-sm">
                  <thead className="text-ink-subtle"><tr><th className="py-2 pr-3 font-semibold">{t("date")}</th><th className="py-2 pr-3 font-semibold">{t("item")}</th><th className="py-2 pr-3 text-right font-semibold">{t("amount")}</th><th className="py-2 font-semibold">{t("paymentStatus")}</th></tr></thead>
                  <tbody className="divide-y divide-line">
                    {payments.filter((p) => p.status !== "pending").map((p) => (
                      <tr key={p.id} data-testid="payment-row">
                        <td className="py-2.5 pr-3 whitespace-nowrap">{formatDate(p.paidAt ?? p.createdAt, locale)}</td>
                        <td className="py-2.5 pr-3"><Link href={`/checkout/complete?orderId=${encodeURIComponent(p.orderId)}`} className="font-semibold text-navy hover:text-primary">{tr(p.orderName, locale)}</Link><span className="block font-mono text-[11px] text-ink-subtle">{p.orderId}</span></td>
                        <td className="py-2.5 pr-3 text-right font-semibold whitespace-nowrap">{formatKRW(p.amount, locale)}{p.refundedAmount > 0 && p.status !== "refunded" && <span className="block text-xs font-normal text-danger">{tp("partialRefund", { amount: formatKRW(p.refundedAmount, locale) })}</span>}</td>
                        <td className="py-2.5"><span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${p.status === "test" ? "bg-gold-soft text-gold-dark" : p.status === "paid" ? "bg-green-50 text-success" : "bg-surface text-ink-muted"}`} data-testid="payment-status">{tp(`status.${p.status}`)}</span></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
          <section id="reports" className="card scroll-mt-32 p-6"><h2 className="mb-2 text-lg font-bold">{t("menu.reports")}</h2><p className="text-ink-muted">{t("noReports")}</p></section>
          <section id="notifications" className="card scroll-mt-32 p-6"><h2 className="mb-2 text-lg font-bold">{t("menu.notifications")}</h2><p className="text-ink-muted">—</p></section>
        </div>
      </div>
    </div>
  );
}
