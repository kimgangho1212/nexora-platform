import { getTranslations, setRequestLocale } from "next-intl/server";
import { ArrowRight } from "lucide-react";
import { Link } from "@/i18n/routing";
import { Icon } from "@/components/Icon";
import { PageHero } from "@/components/PageHero";
import { AUDIENCES } from "@/lib/audience";
import { CORE_SERVICE_SLUGS, SERVICES } from "@/lib/services";
import { pageMeta } from "@/lib/seo";
import { tr } from "@/lib/utils";
import { ready } from "@/lib/demo/store";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  await ready();
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "service" });
  return pageMeta({ locale, path: "/services", title: `${t("breadcrumbServices")} | ${t("brand")}`, description: SERVICES.map((s) => tr(s.cardTitle, locale)).join(", ") });
}

export default async function ServicesIndex({ params }: { params: Promise<{ locale: string }> }) {
  await ready();
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("service");
  const tc = await getTranslations("common");
  const core = CORE_SERVICE_SLUGS.map((slug) => SERVICES.find((s) => s.slug === slug)!);
  const more = SERVICES.filter((s) => !CORE_SERVICE_SLUGS.includes(s.slug as never));
  return (
    <div className="bg-surface pb-16">
      <PageHero eyebrow="Services" title={t("breadcrumbServices")} desc={t("indexDesc")} />
      <div className="container py-12">
        <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {core.map((s) => (
            <li key={s.slug} className="card flex flex-col overflow-hidden" data-testid="service-index-card">
              <Link href={`/${s.slug}`} className="group flex flex-1 flex-col">
                <span aria-hidden className="grid h-44 place-items-center bg-navy-900">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={`/home/3d/${s.art}.webp`} alt="" width={640} height={640} loading="lazy" className="h-40 w-40 object-contain transition-transform duration-500 group-hover:scale-105" />
                </span>
                <span className="flex flex-1 flex-col p-5">
                  <span className="flex items-center gap-2 font-bold text-navy group-hover:text-primary"><Icon name={s.icon} className="h-4 w-4 shrink-0 text-gold-dark" />{tr(s.cardTitle, locale)}</span>
                  <span className="mt-2 text-sm leading-6 text-ink-muted">{tr(s.cardDesc, locale)}</span>
                </span>
              </Link>
              <div className="grid grid-cols-2 gap-2 p-5 pt-0">
                <Link href={`/${s.slug}`} className="btn-outline btn-sm">{tc("viewDetail")}</Link>
                <Link href={`/consultation?service=${s.slug === "subscription-service" ? "subscription" : s.slug}`} className="btn-navy btn-sm">{tc("consult")}</Link>
              </div>
            </li>
          ))}
        </ul>

        <h2 className="mb-5 mt-16 text-xl font-bold">{t("audienceTitle")}</h2>
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {AUDIENCES.map((a) => (
            <li key={a.slug}><Link href={`/solutions/${a.slug}`} className="card flex min-h-[64px] items-center gap-3 p-4 font-semibold text-navy hover:shadow-lift"><Icon name={a.icon} className="h-5 w-5 shrink-0 text-gold-dark" />{tr(a.title, locale)}<ArrowRight className="ml-auto h-4 w-4 shrink-0 text-ink-subtle" aria-hidden /></Link></li>
          ))}
        </ul>

        <h2 className="mb-5 mt-16 text-xl font-bold">{t("moreServices")}</h2>
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {more.map((s) => (
            <li key={s.slug}><Link href={`/${s.slug}`} className="card group flex h-full gap-4 p-5 hover:shadow-lift">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-lg bg-navy text-gold"><Icon name={s.icon} className="h-5 w-5" /></span>
              <span><span className="block font-bold text-navy group-hover:text-primary">{tr(s.cardTitle, locale)}</span><span className="mt-1 block text-sm leading-6 text-ink-muted">{tr(s.cardDesc, locale)}</span></span>
            </Link></li>
          ))}
        </ul>
      </div>
    </div>
  );
}
