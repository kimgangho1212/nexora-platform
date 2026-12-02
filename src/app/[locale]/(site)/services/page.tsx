import { getTranslations, setRequestLocale } from "next-intl/server";
import { ArrowRight } from "lucide-react";
import { Link } from "@/i18n/routing";
import { Icon } from "@/components/Icon";
import { SERVICES } from "@/lib/services";
import { pageMeta } from "@/lib/seo";
import { tr } from "@/lib/utils";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "service" });
  return pageMeta({ locale, path: "/services", title: `${t("breadcrumbServices")} | NEXORA`, description: SERVICES.map((s) => tr(s.cardTitle, locale)).join(", ") });
}

export default async function ServicesIndex({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("service");
  const tn = await getTranslations("nav");
  return (
    <div className="bg-surface pb-16">
      <div className="border-b border-line bg-white"><div className="container py-10"><p className="eyebrow mb-2">Services</p><h1 className="text-[28px] font-extrabold md:text-[36px]">{t("breadcrumbServices")}</h1></div></div>
      <div className="container grid gap-4 py-8 sm:grid-cols-2 lg:grid-cols-3">
        {SERVICES.map((s) => (
          <Link key={s.slug} href={`/${s.slug}`} className="card group flex gap-4 p-6 hover:shadow-lift">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-lg bg-navy text-gold"><Icon name={s.icon} className="h-5 w-5" /></span>
            <span>
              <span className="block font-bold text-navy group-hover:text-primary">{tr(s.cardTitle, locale)}</span>
              <span className="mt-1 block text-sm leading-6 text-ink-muted">{tr(s.cardDesc, locale)}</span>
            </span>
          </Link>
        ))}
        <Link href="/pricing" className="card flex items-center justify-between p-6 font-bold text-navy hover:shadow-lift">{tn("pricing")}<ArrowRight className="h-4 w-4" aria-hidden /></Link>
      </div>
    </div>
  );
}
