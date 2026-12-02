import { getTranslations, setRequestLocale } from "next-intl/server";
import { redirect } from "next/navigation";
import { Bell, FileDown, Heart, MessageSquareText, UserRound, CreditCard } from "lucide-react";
import { Link } from "@/i18n/routing";
import { CompanyCard } from "@/components/CompanyCard";
import { StatusTimeline } from "@/components/StatusTimeline";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/demo/store";
import { getCompany } from "@/lib/repo";
import { pageMeta } from "@/lib/seo";
import { formatDate } from "@/lib/utils";
import { logoutAction } from "@/app/actions/auth";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "dashboard" });
  return pageMeta({ locale, path: "/dashboard", title: `${t("title")} | NEXORA`, description: t("title"), noindex: true });
}

export default async function DashboardPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const user = await getCurrentUser();
  if (!user) redirect(`${locale === "ko" ? "" : "/" + locale}/login?next=/dashboard`);
  const t = await getTranslations("dashboard");
  const ta = await getTranslations("auth");
  const ts = await getTranslations("status");
  const tcs = await getTranslations("consult.services");
  const tn = await getTranslations("nav");
  // Customers only ever see their own records (by account id, or by the verified email they signed up with).
  const mine = db().consultations.filter((c) => c.userId === user.id || c.email === user.email);
  const favs = user.favorites.map((s) => getCompany(s)).filter((c): c is NonNullable<typeof c> => !!c);
  const menu = [
    { id: "profile", Icon: UserRound }, { id: "favorites", Icon: Heart }, { id: "consultations", Icon: MessageSquareText },
    { id: "subscription", Icon: CreditCard }, { id: "reports", Icon: FileDown }, { id: "notifications", Icon: Bell },
  ];
  return (
    <div className="bg-surface pb-20">
      <div className="border-b border-line bg-white">
        <div className="container flex flex-wrap items-end justify-between gap-4 py-8">
          <div><p className="eyebrow mb-2">My Page</p><h1 className="text-[26px] font-extrabold">{t("welcome", { name: user.name })}</h1></div>
          <form action={logoutAction}><button className="btn-outline btn-sm">{tn("logout")}</button></form>
        </div>
      </div>
      <div className="container grid gap-8 py-8 lg:grid-cols-[220px_1fr]">
        <nav aria-label={t("title")} className="lg:sticky lg:top-24 lg:self-start">
          <ul className="flex gap-1 overflow-x-auto lg:grid">
            {menu.map(({ id, Icon }) => (
              <li key={id}><a href={`#${id}`} className="flex min-h-[44px] items-center gap-2 whitespace-nowrap rounded-lg px-3 text-sm font-semibold text-navy hover:bg-white"><Icon className="h-4 w-4 text-gold-dark" aria-hidden />{t(`menu.${id}`)}</a></li>
            ))}
          </ul>
        </nav>
        <div className="grid gap-6">
          <p className="rounded-lg border border-line bg-white px-4 py-3 text-sm text-ink-muted">{t("phase2")}</p>

          <section id="profile" className="card scroll-mt-24 p-6">
            <h2 className="mb-4 text-lg font-bold">{t("menu.profile")}</h2>
            <dl className="grid gap-3 text-[15px] sm:grid-cols-2">
              <div><dt className="text-sm text-ink-subtle">{ta("email")}</dt><dd>{user.email}</dd></div>
              <div><dt className="text-sm text-ink-subtle">{ta("role")}</dt><dd>{user.role === "admin" ? tn("admin") : ta(`roles.${user.role}`)}</dd></div>
              <div><dt className="text-sm text-ink-subtle">{ta("phone")}</dt><dd>{user.phone}</dd></div>
              <div><dt className="text-sm text-ink-subtle">{ta("companyName")}</dt><dd>{user.companyName ?? "—"}</dd></div>
              <div><dt className="text-sm text-ink-subtle">{t("approval")}</dt><dd>{t(`approvalStatus.${user.approval}`)}</dd></div>
            </dl>
          </section>

          <section id="favorites" className="scroll-mt-24">
            <h2 className="mb-4 text-lg font-bold">{t("menu.favorites")}</h2>
            {favs.length ? (
              <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">{favs.map((c) => <CompanyCard key={c.slug} c={c} favorited />)}</div>
            ) : (
              <p className="card p-6 text-ink-muted">{t("noFavorites")} <Link href="/companies" className="font-semibold text-primary">{tn("companies")} →</Link></p>
            )}
          </section>

          <section id="consultations" className="scroll-mt-24">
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
                      <p className="mt-3"><span className="rounded-full bg-primary-soft px-3 py-1 text-xs font-bold text-primary">{t("status")}: {ts(c.status)}</span></p>
                    </div>
                    <div><p className="mb-2 text-sm font-semibold text-ink-subtle">{t("timeline")}</p><StatusTimeline history={c.history} /></div>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="card p-6 text-ink-muted">{t("noConsultations")} <Link href="/consultation" className="font-semibold text-primary">{tn("support")} →</Link></p>
            )}
          </section>

          <section id="subscription" className="card scroll-mt-24 p-6">
            <h2 className="mb-2 text-lg font-bold">{t("menu.subscription")}</h2>
            <p className="text-[15px]">{t("plan")}: <strong>{t("planFree")}</strong></p>
            <p className="text-[15px]">{t("remaining")}: <strong>0</strong></p>
            <Link href="/pricing" className="btn-outline btn-sm mt-4">{tn("pricing")}</Link>
          </section>
          <section id="reports" className="card scroll-mt-24 p-6"><h2 className="mb-2 text-lg font-bold">{t("menu.reports")}</h2><p className="text-ink-muted">{t("noReports")}</p></section>
          <section id="notifications" className="card scroll-mt-24 p-6"><h2 className="mb-2 text-lg font-bold">{t("menu.notifications")}</h2><p className="text-ink-muted">—</p></section>
        </div>
      </div>
    </div>
  );
}
