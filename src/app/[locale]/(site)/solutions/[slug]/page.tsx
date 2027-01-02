import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { ArrowRight } from "lucide-react";
import { Link, routing } from "@/i18n/routing";
import { Icon } from "@/components/Icon";
import { PageHero } from "@/components/PageHero";
import { SectionHeading } from "@/components/SectionHeading";
import { AUDIENCES, getAudience } from "@/lib/audience";
import { getService } from "@/lib/services";
import { breadcrumbLd, JsonLd, pageMeta } from "@/lib/seo";
import { cn, tr } from "@/lib/utils";
import { ready } from "@/lib/demo/store";

export const dynamicParams = false;
export function generateStaticParams() {
  return routing.locales.flatMap((locale) => AUDIENCES.map((a) => ({ locale, slug: a.slug })));
}

export async function generateMetadata({ params }: { params: Promise<{ locale: string; slug: string }> }) {
  await ready();
  const { locale, slug } = await params;
  const a = getAudience(slug);
  if (!a) return {};
  const t = await getTranslations({ locale, namespace: "service" });
  return pageMeta({ locale, path: `/solutions/${slug}`, title: `${tr(a.title, locale)} | ${t("brand")}`, description: tr(a.lead, locale) });
}

export default async function SolutionPage({ params }: { params: Promise<{ locale: string; slug: string }> }) {
  await ready();
  const { locale, slug } = await params;
  setRequestLocale(locale);
  const a = getAudience(slug);
  if (!a) notFound();
  const t = await getTranslations("solution");
  const ts = await getTranslations("service");
  const tc = await getTranslations("common");
  return (
    <>
      <JsonLd data={breadcrumbLd(locale, [{ name: tc("home"), path: "/" }, { name: ts("breadcrumbServices"), path: "/services" }, { name: tr(a.title, locale), path: `/solutions/${slug}` }])} />
      <PageHero eyebrow={ts("audienceTitle")} title={tr(a.title, locale)} desc={tr(a.lead, locale)}>
        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <Link href={`/consultation?service=${a.consult}`} className="btn-gold px-7" data-testid="solution-consult">{tc("freeConsult")}<ArrowRight className="h-4 w-4" aria-hidden /></Link>
          <Link href="/samples" className="btn-ghost-light px-7">{t("seeSamples")}</Link>
        </div>
      </PageHero>
      <section className="section bg-white">
        <div className="container">
          <SectionHeading title={t("recommended")} />
          <ul className="grid gap-5 md:grid-cols-3">
            {a.services.map(({ slug: sv, why }, i) => {
              const s = getService(sv)!;
              return (
                <li key={sv}>
                  <Link href={`/${sv}`} className="card group flex h-full flex-col overflow-hidden hover:shadow-lift" data-testid="solution-service">
                    <span aria-hidden className="relative grid h-48 place-items-center bg-navy-900">
                      <span className="absolute left-5 top-4 font-mono text-sm text-white/40">{String(i + 1).padStart(2, "0")}</span>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={`/home/3d/${s.art}.webp`} alt="" width={640} height={640} loading="lazy" className="h-44 w-44 object-contain transition-transform duration-500 group-hover:scale-105" />
                    </span>
                    <span className="flex flex-1 flex-col p-6">
                      <span className="text-[17px] font-bold text-navy group-hover:text-primary">{tr(s.cardTitle, locale)}</span>
                      <span className="mt-2 flex-1 break-keep leading-7 text-ink-muted">{tr(why, locale)}</span>
                      <span className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-gold-dark">{tc("viewDetail")}<ArrowRight className="h-4 w-4" aria-hidden /></span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      </section>
      <section className="section bg-surface">
        <div className="container">
          <SectionHeading title={t("steps")} />
          <ol className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {a.steps.map((s, i) => (
              <li key={i} className="card p-6"><span className="font-mono text-sm font-bold text-gold-dark">STEP {i + 1}</span><p className="mt-2 font-bold text-navy">{tr(s, locale)}</p></li>
            ))}
          </ol>
          <h2 className="mb-4 mt-14 text-lg font-bold">{t("others")}</h2>
          <ul className="flex flex-wrap gap-2">
            {AUDIENCES.filter((x) => x.slug !== slug).map((x) => (
              <li key={x.slug}><Link href={`/solutions/${x.slug}`} className={cn("inline-flex min-h-[44px] items-center gap-2 rounded-full border border-line bg-white px-4 text-sm font-semibold text-navy hover:border-gold")}><Icon name={x.icon} className="h-4 w-4 text-gold-dark" />{tr(x.title, locale)}</Link></li>
            ))}
          </ul>
        </div>
      </section>
    </>
  );
}
