import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { AlertCircle, ArrowRight, Check, Info } from "lucide-react";
import { Link } from "@/i18n/routing";
import { Icon } from "@/components/Icon";
import { ServicePriceList } from "@/components/PriceText";
import { FaqList } from "@/components/Faq";
import { SectionHeading } from "@/components/SectionHeading";
import { getService, SERVICES, SERVICE_SLUGS } from "@/lib/services";
import { publishedPosts } from "@/lib/repo";
import { breadcrumbLd, JsonLd, localizedUrl, pageMeta } from "@/lib/seo";
import { routing } from "@/i18n/routing";
import { tr } from "@/lib/utils";
import { ready } from "@/lib/demo/store";

const CONSULT_SERVICE: Record<string, string> = {
  "china-odm": "china-oem", "china-mold": "china-oem", oem: "china-oem", odm: "china-oem",
  "import-agency": "china-trade", "trading-company": "china-trade", "subscription-service": "subscription",
};

export const dynamicParams = false;

export function generateStaticParams() {
  return routing.locales.flatMap((locale) => SERVICE_SLUGS.map((service) => ({ locale, service })));
}

export async function generateMetadata({ params }: { params: Promise<{ locale: string; service: string }> }) {
  await ready();
  const { locale, service } = await params;
  const s = getService(service);
  if (!s) return {};
  return pageMeta({ locale, path: `/${s.slug}`, title: tr(s.seoTitle, locale), description: tr(s.metaDesc, locale) });
}

export default async function ServicePage({ params }: { params: Promise<{ locale: string; service: string }> }) {
  await ready();
  const { locale, service } = await params;
  setRequestLocale(locale);
  const s = getService(service);
  if (!s) notFound();
  const t = await getTranslations("service");
  const tc = await getTranslations("common");
  const related = s.related.map((r) => SERVICES.find((x) => x.slug === r)).filter(Boolean) as typeof SERVICES;
  const posts = publishedPosts().filter((p) => s.relatedPosts.includes(p.slug));
  // Detail pages without their own form entry use the closest consultation type.
  const consultHref = `/consultation?service=${CONSULT_SERVICE[s.slug] ?? s.slug}`;

  return (
    <>
      <JsonLd data={breadcrumbLd(locale, [{ name: tc("home"), path: "/" }, { name: t("breadcrumbServices"), path: "/services" }, { name: tr(s.cardTitle, locale), path: `/${s.slug}` }])} />
      <JsonLd data={{ "@context": "https://schema.org", "@type": "Service", name: tr(s.cardTitle, locale), description: tr(s.metaDesc, locale), provider: { "@type": "Organization", name: "NEXORA", alternateName: "넥소라" }, areaServed: ["KR", "CN"], url: localizedUrl(locale, `/${s.slug}`) }} />
      <JsonLd data={{ "@context": "https://schema.org", "@type": "FAQPage", mainEntity: s.faqs.map((f) => ({ "@type": "Question", name: tr(f.q, locale), acceptedAnswer: { "@type": "Answer", text: tr(f.a, locale) } })) }} />

      <section className="bg-navy-900 text-white">
        <div className="container py-14 md:py-20">
          <nav aria-label="Breadcrumb" className="mb-6 text-sm text-white/55">
            <Link href="/" className="hover:text-white">{tc("home")}</Link> / <Link href="/services" className="hover:text-white">{t("breadcrumbServices")}</Link> / <span className="text-white/80">{tr(s.cardTitle, locale)}</span>
          </nav>
          <div className="flex items-start gap-5">
            <span className="hidden h-14 w-14 shrink-0 place-items-center rounded-xl bg-gold text-navy-900 md:grid lg:hidden"><Icon name={s.icon} className="h-7 w-7" /></span>
            <div className="min-w-0 flex-1">
              <h1 className="max-w-3xl text-[28px] font-extrabold leading-tight text-white md:text-[42px]">{tr(s.h1, locale)}</h1>
              <p className="mt-5 max-w-3xl text-[16.5px] leading-8 text-white/75">{tr(s.lead, locale)}</p>
              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <Link href={consultHref} className="btn-gold px-7">{t("apply")}<ArrowRight className="h-4 w-4" aria-hidden /></Link>
                <Link href="/pricing" className="btn-ghost-light px-7">{t("seePricing")}</Link>
              </div>
            </div>
            {s.art && (
              <span aria-hidden className="relative hidden h-72 w-72 shrink-0 lg:block">
                <span className="svc-glow absolute inset-6 rounded-full bg-gold/20 blur-3xl" />
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`/home/3d/${s.art}.webp`} alt="" width={640} height={640} className="svc-float relative h-full w-full object-contain" />
              </span>
            )}
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container grid gap-10 lg:grid-cols-2">
          <div>
            <SectionHeading eyebrow="Problem" title={t("problems")} />
            <ul className="grid gap-3">
              {s.problems.map((p, i) => (
                <li key={i} className="flex gap-3 rounded-xl border border-line bg-white p-5"><AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-gold-dark" aria-hidden /><span className="leading-7">{tr(p, locale)}</span></li>
              ))}
            </ul>
          </div>
          <div>
            <SectionHeading eyebrow="Solution" title={t("solutions")} />
            <ul className="grid gap-3">
              {s.solutions.map((p, i) => (
                <li key={i} className="flex gap-3 rounded-xl border border-navy/10 bg-navy-50 p-5"><Check className="mt-0.5 h-5 w-5 shrink-0 text-primary" aria-hidden /><span className="leading-7">{tr(p, locale)}</span></li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <section className="section bg-surface">
        <div className="container">
          <SectionHeading eyebrow="Scope" title={t("scope")} />
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {s.scope.map((p, i) => <li key={i} className="card flex items-center gap-3 p-5 font-semibold text-navy"><span className="h-2 w-2 rounded-full bg-gold" aria-hidden />{tr(p, locale)}</li>)}
          </ul>
          {s.note && <p className="mt-6 flex gap-2 text-sm text-ink-muted"><Info className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden />{tr(s.note, locale)}</p>}
        </div>
      </section>

      <section className="section">
        <div className="container">
          <SectionHeading eyebrow="Process" title={t("process")} />
          <ol className="grid gap-4 md:grid-cols-5">
            {s.process.map((p, i) => (
              <li key={i} className="relative rounded-xl border border-line bg-white p-5">
                <span className="font-mono text-sm font-bold text-gold-dark">STEP {i + 1}</span>
                <p className="mt-2 font-bold text-navy">{tr(p, locale)}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="bg-navy">
        <div className="container flex flex-col justify-between gap-6 py-12 md:flex-row md:items-center">
          <div>
            <p className="eyebrow text-gold">{t("pricing")}</p>
            <ServicePriceList keys={s.priceKeys} />
            <p className={s.priceKeys.length ? "mt-3 text-sm text-white/65" : "mt-3 text-lg font-bold text-white"}>{tr(s.priceNote, locale)}</p>
          </div>
          <Link href="/pricing" className="btn-ghost-light shrink-0">{t("seePricing")}</Link>
        </div>
      </section>

      <section className="section bg-surface">
        <div className="container max-w-3xl">
          <SectionHeading eyebrow="FAQ" title={t("faq")} align="center" />
          <FaqList items={s.faqs.map((f) => ({ q: tr(f.q, locale), a: tr(f.a, locale) }))} />
        </div>
      </section>

      <section className="section">
        <div className="container grid gap-10 lg:grid-cols-2">
          <div>
            <h2 className="mb-5 text-xl font-bold">{t("related")}</h2>
            <ul className="grid gap-3">
              {related.map((r) => (
                <li key={r.slug}><Link href={`/${r.slug}`} className="card flex items-center gap-4 p-4 hover:border-primary/40"><Icon name={r.icon} className="h-5 w-5 text-primary" /><span className="font-semibold text-navy">{tr(r.cardTitle, locale)}</span><ArrowRight className="ml-auto h-4 w-4 text-ink-subtle" aria-hidden /></Link></li>
              ))}
            </ul>
          </div>
          {posts.length > 0 && <div>
            <h2 className="mb-5 text-xl font-bold">{t("relatedPosts")}</h2>
            <ul className="grid gap-3">
              {posts.map((p) => (
                <li key={p.slug}><Link href={`/insights/${p.slug}`} className="card block p-4 font-semibold text-navy hover:border-primary/40">{tr(p.title, locale)}</Link></li>
              ))}
              <li><Link href="/insights" className="text-sm font-semibold text-primary">{tc("more")} →</Link></li>
            </ul>
          </div>}
        </div>
      </section>

      <section className="bg-navy-900">
        <div className="container flex flex-col items-start justify-between gap-6 py-14 md:flex-row md:items-center">
          <h2 className="text-2xl font-extrabold text-white">{tr(s.cardTitle, locale)} · {tc("freeConsult")}</h2>
          <Link href={consultHref} className="btn-gold px-8">{t("apply")}</Link>
        </div>
      </section>
    </>
  );
}
