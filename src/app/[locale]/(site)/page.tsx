import { getTranslations, setRequestLocale } from "next-intl/server";
import { ArrowRight, Check } from "lucide-react";
import { Link } from "@/i18n/routing";
import { HeroSearch } from "@/components/home/HeroSearch";
import { Icon } from "@/components/Icon";
import { CompanyCard } from "@/components/CompanyCard";
import { SectionHeading } from "@/components/SectionHeading";
import { FaqList } from "@/components/Faq";
import { CATEGORIES } from "@/lib/demo/reference";
import { HOME_SERVICE_CARDS } from "@/lib/services";
import { faqs, featuredCompanies, plans, publishedPosts } from "@/lib/repo";
import { getCurrentUser } from "@/lib/auth";
import { pageMeta } from "@/lib/seo";
import { formatKRW, tr } from "@/lib/utils";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "meta" });
  return pageMeta({ locale, path: "/", title: t("defaultTitle"), description: t("defaultDescription") });
}

const HOME_FAQ_IDS = ["f1", "f2", "f3", "f4", "f5"];
const INSIGHT_TABS = [
  { key: "trade", category: "trade-practice" },
  { key: "market", category: "market-trends" },
  { key: "exhibition", category: "exhibitions" },
  { key: "import", category: "import-guide" },
  { key: "oem", category: "oem-odm" },
] as const;

export default async function HomePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("home");
  const tp = await getTranslations("pricing");
  const tc = await getTranslations("common");
  const user = await getCurrentUser();
  const featured = featuredCompanies();
  const posts = publishedPosts().slice(0, 3);
  const homeFaqs = faqs().filter((f) => HOME_FAQ_IDS.includes(f.id));
  const paidPlans = plans().filter((p) => p.code !== "FREE");

  return (
    <>
      {/* HERO */}
      <section className="relative overflow-hidden bg-navy-900 text-white">
        <div aria-hidden className="pointer-events-none absolute inset-0 opacity-[0.07] [background-image:linear-gradient(#fff_1px,transparent_1px),linear-gradient(90deg,#fff_1px,transparent_1px)] [background-size:56px_56px]" />
        <div aria-hidden className="pointer-events-none absolute -right-40 -top-40 h-[520px] w-[520px] rounded-full bg-primary/25 blur-3xl" />
        <div className="container relative py-16 md:py-24 lg:py-28">
          <p className="eyebrow mb-5 text-gold">{t("eyebrow")}</p>
          <h1 className="max-w-3xl text-[34px] font-extrabold leading-[1.2] text-white md:text-[52px]">
            {t("heroTitle1")}<br />{t.rich("heroTitle2", { b: (c) => <span className="text-gold">{c}</span> })}
          </h1>
          <p className="mt-6 max-w-2xl text-[16.5px] leading-8 text-white/75 md:text-lg">{t("heroDesc")}</p>
          <div className="mt-10 max-w-3xl"><HeroSearch /></div>
          <div className="mt-10 flex flex-col gap-3 sm:flex-row">
            <Link href="/companies" className="btn-gold px-7">{t("ctaFind")}<ArrowRight className="h-4 w-4" aria-hidden /></Link>
            <Link href="/consultation" className="btn-ghost-light px-7">{t("ctaConsult")}</Link>
          </div>
        </div>
      </section>

      {/* SERVICES */}
      <section className="section bg-white">
        <div className="container">
          <SectionHeading eyebrow="Services" title={t("servicesTitle")} desc={t("servicesDesc")} />
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {HOME_SERVICE_CARDS.map((s) => (
              <Link key={s.href} href={s.href} className="card group flex flex-col p-6 transition-all hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-lift">
                <span className="mb-5 grid h-12 w-12 place-items-center rounded-lg bg-navy text-gold"><Icon name={s.icon} className="h-6 w-6" /></span>
                <h3 className="text-[17px] font-bold">{tr(s.title, locale)}</h3>
                <p className="mt-2 flex-1 text-sm leading-6 text-ink-muted">{tr(s.desc, locale)}</p>
                <span className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-primary">{tc("viewDetail")}<ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden /></span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* INDUSTRIES */}
      <section className="section bg-surface">
        <div className="container">
          <SectionHeading eyebrow="Industries" title={t("industriesTitle")} desc={t("industriesDesc")} />
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-8">
            {CATEGORIES.map((c) => (
              <li key={c.slug}>
                <Link href={`/companies?category=${c.slug}`} className="flex h-full min-h-[104px] flex-col items-center justify-center gap-2 rounded-xl border border-line bg-white p-3 text-center text-[13.5px] font-semibold text-navy transition-colors hover:border-gold hover:text-primary">
                  <Icon name={c.icon} className="h-6 w-6 text-primary" />
                  {tr(c.name, locale)}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* FEATURED */}
      <section className="section bg-white">
        <div className="container">
          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <SectionHeading eyebrow="Featured" title={t("featuredTitle")} desc={t("featuredDesc")} className="mb-0" />
            <Link href="/companies" className="btn-outline btn-sm self-start md:self-auto">{tc("more")}<ArrowRight className="h-4 w-4" aria-hidden /></Link>
          </div>
          {featured.length ? (
            <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {featured.map((c) => <CompanyCard key={c.slug} c={c} favorited={!!user?.favorites.includes(c.slug)} />)}
            </div>
          ) : (
            <p className="mt-10 text-ink-muted">{t("featuredEmpty")}</p>
          )}
        </div>
      </section>

      {/* PROCESS */}
      <section className="section bg-navy text-white">
        <div className="container">
          <SectionHeading eyebrow="Process" title={t("processTitle")} light />
          <ol className="grid gap-px overflow-hidden rounded-xl bg-white/10 sm:grid-cols-2 lg:grid-cols-6">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <li key={n} className="bg-navy p-6">
                <span className="font-mono text-sm font-bold text-gold">0{n}</span>
                <h3 className="mt-3 text-[16px] font-bold text-white">{t(`process.s${n}`)}</h3>
                <p className="mt-2 text-sm leading-6 text-white/65">{t(`process.s${n}d`)}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* PLANS */}
      <section className="section bg-surface">
        <div className="container">
          <SectionHeading eyebrow="Subscription" title={t("plansTitle")} desc={t("plansDesc")} align="center" />
          <div className="grid gap-5 md:grid-cols-3">
            {paidPlans.map((p) => {
              const hi = p.code === "BUSINESS";
              return (
                <div key={p.code} className={`card relative flex flex-col p-7 ${hi ? "border-navy ring-1 ring-navy" : ""}`}>
                  {hi && <span className="absolute -top-3 left-7 rounded-full bg-gold px-3 py-0.5 text-xs font-bold text-navy-900">RECOMMENDED</span>}
                  <h3 className="text-sm font-bold tracking-[0.18em] text-gold-dark">{p.code}</h3>
                  <p className="mt-3 text-3xl font-extrabold text-navy">{formatKRW(p.price, locale)}<span className="text-base font-medium text-ink-subtle">{tp("perMonth")}</span></p>
                  <ul className="mt-6 grid flex-1 gap-2.5 text-[15px]">
                    {p.features.map((f, i) => <li key={i} className="flex gap-2"><Check className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden />{tr(f, locale)}</li>)}
                  </ul>
                  <Link href="/pricing" className={`${hi ? "btn-navy" : "btn-outline"} mt-7`}>{tp("subscribe")}</Link>
                </div>
              );
            })}
          </div>
          <p className="mt-6 text-center text-sm text-ink-subtle">{tp("vatNote")} {tp("extraNote")}</p>
        </div>
      </section>

      {/* INSIGHTS */}
      <section className="section bg-white">
        <div className="container">
          <SectionHeading eyebrow="Insights" title={t("insightsTitle")} desc={t("insightsDesc")} />
          <div className="mb-8 flex flex-wrap gap-2">
            {INSIGHT_TABS.map((tab) => (
              <Link key={tab.key} href={`/insights?category=${tab.category}`} className="min-h-[40px] rounded-full border border-line px-4 py-2 text-sm font-semibold text-navy hover:border-gold hover:text-primary">
                {t(`insightsTabs.${tab.key}`)}
              </Link>
            ))}
          </div>
          <div className="grid gap-5 md:grid-cols-3">
            {posts.map((p) => (
              <Link key={p.slug} href={`/insights/${p.slug}`} className="card group p-6 hover:shadow-lift">
                <p className="eyebrow">{p.category.toUpperCase()}</p>
                <h3 className="mt-3 text-[17px] font-bold leading-snug group-hover:text-primary">{tr(p.title, locale)}</h3>
                <p className="mt-3 line-clamp-3 text-sm leading-6 text-ink-muted">{tr(p.excerpt, locale)}</p>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="section bg-surface">
        <div className="container max-w-3xl">
          <SectionHeading eyebrow="FAQ" title={t("faqTitle")} align="center" />
          <FaqList items={homeFaqs.map((f) => ({ q: tr(f.q, locale), a: tr(f.a, locale) }))} />
        </div>
      </section>

      {/* CTA */}
      <section className="bg-navy-900">
        <div className="container flex flex-col items-start justify-between gap-8 py-16 md:flex-row md:items-center">
          <div>
            <h2 className="text-[26px] font-extrabold leading-snug text-white md:text-[32px]">{t("ctaTitle1")}<br /><span className="text-gold">{t("ctaTitle2")}</span></h2>
            <p className="mt-3 text-white/70">{t("ctaDesc")}</p>
          </div>
          <Link href="/consultation" className="btn-gold shrink-0 px-8">{tc("freeConsult")}<ArrowRight className="h-4 w-4" aria-hidden /></Link>
        </div>
      </section>
    </>
  );
}
