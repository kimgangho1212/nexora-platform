import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/routing";
import { settings } from "@/lib/repo";
import { pageMeta } from "@/lib/seo";
import { tr } from "@/lib/utils";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "footer" });
  return pageMeta({ locale, path: "/about", title: `${t("about")} | NEXORA`, description: tr(settings().companyIntro, locale) });
}

export default async function AboutPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("footer");
  const tc = await getTranslations("common");
  return (
    <div className="bg-white pb-20">
      <div className="bg-navy-900 text-white"><div className="container max-w-3xl py-16"><p className="eyebrow mb-3 text-gold">About NEXORA</p><h1 className="text-[32px] font-extrabold text-white">Your Business Partner in China</h1></div></div>
      <div className="container max-w-3xl py-12">
        <h2 className="mb-3 text-xl font-bold">{t("about")}</h2>
        <p className="leading-8 text-ink-muted">{tr(settings().companyIntro, locale)}</p>
        <Link href="/consultation" className="btn-navy mt-8">{tc("freeConsult")}</Link>
      </div>
    </div>
  );
}
