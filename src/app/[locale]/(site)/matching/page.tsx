import { getTranslations, setRequestLocale } from "next-intl/server";
import { Info } from "lucide-react";
import { Link } from "@/i18n/routing";
import { pageMeta } from "@/lib/seo";
import { ready } from "@/lib/demo/store";

const TYPES = ["find_cn_supplier", "find_kr_buyer", "find_oem", "find_odm", "find_kr_distributor", "find_partner", "investment", "find_expert"] as const;

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  await ready();
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "matching" });
  return pageMeta({ locale, path: "/matching", title: `${t("title")} | NEXORA`, description: t("desc") });
}

export default async function MatchingPage({ params }: { params: Promise<{ locale: string }> }) {
  await ready();
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("matching");
  return (
    <div className="bg-surface pb-20">
      <div className="bg-navy-900 text-white"><div className="container py-14"><p className="eyebrow mb-3 text-gold">Matching</p><h1 className="text-[30px] font-extrabold text-white md:text-[40px]">{t("title")}</h1><p className="mt-3 max-w-2xl text-white/70">{t("desc")}</p></div></div>
      <div className="container py-10">
        <p className="mb-8 flex gap-2 rounded-lg border border-line bg-white px-4 py-3 text-sm text-ink-muted"><Info className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden />{t("phase")}</p>
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {TYPES.map((ty) => (
            <li key={ty}><Link href={`/consultation?service=matching&plan=${ty}`} className="card flex min-h-[96px] items-center p-5 font-bold text-navy hover:border-gold hover:shadow-lift">{t(`types.${ty}`)}</Link></li>
          ))}
        </ul>
        <div className="mt-10 text-center"><Link href="/consultation?service=matching" className="btn-navy px-8">{t("request")}</Link></div>
      </div>
    </div>
  );
}
