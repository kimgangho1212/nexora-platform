import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { MapPin } from "lucide-react";
import { Link, routing } from "@/i18n/routing";
import { AboutNav, ABOUT_SECTIONS, PendingInfo, type AboutSection } from "@/components/about/AboutNav";
import { PageHero } from "@/components/PageHero";
import { about } from "@/lib/repo";
import { pageMeta } from "@/lib/seo";
import { tr } from "@/lib/utils";
import { ready } from "@/lib/demo/store";

export const dynamicParams = false;
export function generateStaticParams() {
  return routing.locales.flatMap((locale) => ABOUT_SECTIONS.map((section) => ({ locale, section })));
}

export async function generateMetadata({ params }: { params: Promise<{ locale: string; section: string }> }) {
  await ready();
  const { locale, section } = await params;
  if (!ABOUT_SECTIONS.includes(section as AboutSection)) return {};
  const t = await getTranslations({ locale, namespace: "about" });
  return pageMeta({ locale, path: `/about/${section}`, title: `${t(`tabs.${section}`)} | ${t("brand")}`, description: t(`desc.${section}`) });
}

export default async function AboutSectionPage({ params }: { params: Promise<{ locale: string; section: string }> }) {
  await ready();
  const { locale, section: raw } = await params;
  setRequestLocale(locale);
  if (!ABOUT_SECTIONS.includes(raw as AboutSection)) notFound();
  const section = raw as AboutSection;
  const t = await getTranslations("about");
  const tc = await getTranslations("common");
  const a = about();
  const lines = (v: { ko: string[]; zh: string[] }) => (locale === "zh" && v.zh.length ? v.zh : v.ko);
  const career = lines(a.ceo.career);
  const expertise = lines(a.ceo.expertise);
  const hasCeo = !!(a.ceo.name || a.ceo.message || career.length || expertise.length || a.ceo.photo);

  return (
    <div className="bg-white pb-20">
      <PageHero eyebrow="About NEXORA" title={t(`tabs.${section}`)} desc={t(`desc.${section}`)} />
      <AboutNav current={section} />
      <div className="container py-14">
        {section === "ceo" && (hasCeo ? (
          <div className="grid gap-10 lg:grid-cols-[320px_1fr]" data-testid="ceo-profile">
            {a.ceo.photo && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={a.ceo.photo} alt={tr(a.ceo.name, locale)} className="aspect-[4/5] w-full rounded-2xl bg-surface object-cover" />
            )}
            <div className={a.ceo.photo ? "" : "lg:col-span-2"}>
              {a.ceo.name && <h2 className="text-[26px] font-extrabold text-navy">{tr(a.ceo.name, locale)}{a.ceo.title && <span className="ml-3 text-base font-semibold text-gold-dark">{tr(a.ceo.title, locale)}</span>}</h2>}
              {a.ceo.message && <p className="mt-5 max-w-3xl whitespace-pre-line break-keep leading-8 text-ink-muted">{tr(a.ceo.message, locale)}</p>}
              {[[t("career"), career], [t("expertise"), expertise]].map(([label, list]) => (list as string[]).length > 0 && (
                <section key={label as string} className="mt-8"><h3 className="mb-3 font-bold text-navy">{label as string}</h3><ul className="grid gap-2 border-l-2 border-gold/50 pl-5 leading-7 text-ink">{(list as string[]).map((l) => <li key={l}>{l}</li>)}</ul></section>
              ))}
            </div>
          </div>
        ) : <PendingInfo text={t("pendingCeo")} />)}

        {section === "vision" && (
          <>
            <p className="max-w-3xl whitespace-pre-line break-keep text-[18px] leading-9 text-ink">{tr(a.vision, locale)}</p>
            <h2 className="mb-6 mt-14 text-xl font-bold text-navy">{t("values")}</h2>
            <dl className="grid gap-x-10 gap-y-8 md:grid-cols-2">
              {a.values.map((v, i) => <div key={i} className="border-t-2 border-gold pt-5"><dt className="text-lg font-bold text-navy">{tr(v.title, locale)}</dt><dd className="mt-2 break-keep leading-7 text-ink-muted">{tr(v.desc, locale)}</dd></div>)}
            </dl>
          </>
        )}

        {section === "strengths" && (
          <dl className="divide-y divide-line border-y border-line">
            {a.strengths.map((v, i) => <div key={i} className="grid gap-2 py-7 md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] md:gap-10"><dt className="break-keep text-[18px] font-bold text-navy">{tr(v.title, locale)}</dt><dd className="break-keep leading-8 text-ink-muted">{tr(v.desc, locale)}</dd></div>)}
          </dl>
        )}

        {section === "network" && (a.network.length ? (
          <ul className="grid gap-5 md:grid-cols-2 lg:grid-cols-3" data-testid="network-list">
            {a.network.map((n) => <li key={n.id} className="card p-6"><p className="flex items-center gap-2 text-sm font-semibold text-gold-dark"><MapPin className="h-4 w-4" aria-hidden />{tr(n.region, locale)}</p><p className="mt-2 text-lg font-bold text-navy">{tr(n.role, locale)}</p>{n.desc && <p className="mt-2 break-keep leading-7 text-ink-muted">{tr(n.desc, locale)}</p>}</li>)}
          </ul>
        ) : <PendingInfo text={t("pendingNetwork")} />)}

        <div className="mt-14 flex flex-col gap-3 sm:flex-row">
          <Link href={section === "network" ? "/consultation?service=partnership" : "/consultation"} className="btn-navy">{section === "network" ? t("partnerCta") : tc("freeConsult")}</Link>
        </div>
      </div>
    </div>
  );
}
