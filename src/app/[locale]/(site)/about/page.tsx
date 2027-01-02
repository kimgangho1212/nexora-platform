import { getTranslations, setRequestLocale } from "next-intl/server";
import { ArrowRight, Download } from "lucide-react";
import { Link } from "@/i18n/routing";
import { AboutNav, ABOUT_SECTIONS } from "@/components/about/AboutNav";
import { PageHero } from "@/components/PageHero";
import { about, settings } from "@/lib/repo";
import { pageMeta } from "@/lib/seo";
import { tr } from "@/lib/utils";
import { ready } from "@/lib/demo/store";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  await ready();
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "about" });
  return pageMeta({ locale, path: "/about", title: `${t("tabs.intro")} | ${t("brand")}`, description: tr(settings().companyIntro, locale) });
}

export default async function AboutPage({ params }: { params: Promise<{ locale: string }> }) {
  await ready();
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("about");
  const tc = await getTranslations("common");
  const a = about();
  return (
    <div className="bg-white">
      <PageHero eyebrow="Your Business Partner in China" title={t("heroTitle")} desc={tr(settings().companyIntro, locale)} />
      <AboutNav current="intro" />
      <section className="section">
        <div className="container grid items-center gap-10 lg:grid-cols-2">
          <div>
            <h2 className="text-[26px] font-extrabold text-navy md:text-[34px]">{t("nameTitle")}</h2>
            <p className="mt-5 max-w-xl break-keep text-[16.5px] leading-8 text-ink-muted">{t("nameDesc")}</p>
          </div>
          <dl className="grid overflow-hidden rounded-2xl bg-navy-900 text-white sm:grid-cols-2">
            {(["nexus", "aura"] as const).map((k) => (
              <div key={k} className="border-white/10 p-8 first:border-b sm:first:border-b-0 sm:first:border-r">
                <dt><span className="block text-[30px] font-extrabold text-gold">{t(`${k}.word`)}</span><span className="mt-1 block text-sm font-semibold text-white/70">{t(`${k}.mean`)}</span></dt>
                <dd className="mt-5 break-keep leading-7 text-white/75">{t(`${k}.desc`)}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>
      <section className="section bg-surface">
        <div className="container grid gap-10 lg:grid-cols-2">
          <div><h2 className="text-xl font-bold text-navy">{t("purpose")}</h2><p className="mt-4 whitespace-pre-line break-keep leading-8 text-ink-muted">{tr(a.purpose, locale)}</p></div>
          <div><h2 className="text-xl font-bold text-navy">{t("role")}</h2><p className="mt-4 whitespace-pre-line break-keep leading-8 text-ink-muted">{tr(a.role, locale)}</p></div>
        </div>
      </section>
      <section className="section">
        <div className="container">
          <h2 className="mb-6 text-xl font-bold text-navy">{t("more")}</h2>
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {ABOUT_SECTIONS.map((k) => (
              <li key={k}><Link href={`/about/${k}`} className="card group flex min-h-[72px] items-center justify-between p-5 font-bold text-navy hover:shadow-lift">{t(`tabs.${k}`)}<ArrowRight className="h-4 w-4 text-gold-dark transition-transform group-hover:translate-x-1" aria-hidden /></Link></li>
            ))}
          </ul>
          <div className="mt-10 flex flex-col gap-3 sm:flex-row">
            <a href={`/api/docs/brochure?lang=${locale}`} target="_blank" rel="noopener" className="btn-outline"><Download className="h-4 w-4" aria-hidden />{t("brochure")}</a>
            <Link href="/consultation" className="btn-navy">{tc("freeConsult")}</Link>
          </div>
        </div>
      </section>
    </div>
  );
}
