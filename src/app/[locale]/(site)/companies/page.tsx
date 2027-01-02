import { getTranslations, setRequestLocale } from "next-intl/server";
import { Store } from "lucide-react";
import { Link } from "@/i18n/routing";
import { AdBannerSlot } from "@/components/site/SiteBlocks";
import { CompanyListing } from "@/components/companies/CompanyListing";
import { pageMeta } from "@/lib/seo";
import { categoryBySlug } from "@/lib/repo";
import { tr } from "@/lib/utils";
import { ready } from "@/lib/demo/store";

type SP = Record<string, string | string[] | undefined>;
export async function generateMetadata({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<SP> }) {
  await ready();
  const { locale } = await params;
  const sp = await searchParams;
  const t = await getTranslations({ locale, namespace: "company" });
  const filtered = Object.keys(sp).length > 0; // filter combinations are not indexed
  const cat = typeof sp.category === "string" ? categoryBySlug(sp.category) : undefined;
  if (cat) {
    const tp = await getTranslations({ locale, namespace: "categoryPage" });
    const section = (cat.group ?? "product") === "service" ? tp("companies") : tp("factories");
    // Single-category pages are indexed; other filter combinations are not.
    return pageMeta({ locale, path: `/companies?category=${cat.slug}`, title: `${tr(cat.name, locale)} ${section} | NEXORA`, description: tr(cat.desc, locale) || tr(cat.name, locale), noindex: Object.keys(sp).length > 1 });
  }
  return pageMeta({ locale, path: "/companies", title: `${t("listTitle")} | NEXORA`, description: t("listDesc"), noindex: filtered });
}

export default async function CompaniesPage({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<SP> }) {
  await ready();
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("company");
  const tw = await getTranslations("wholesale");
  return (
    <CompanyListing
      sp={await searchParams}
      basePath="/companies"
      section="factories"
      eyebrow="Company Search"
      title={t("listTitle")}
      desc={t("listDesc")}
      excludeType="wholesale"
      top={<AdBannerSlot placement="companies_top" locale={locale} className="mb-6" />}
      notice={
        <Link href="/wholesale" className="mt-4 inline-flex min-h-[40px] items-center gap-2 rounded-full border border-gold/50 bg-gold-soft px-4 text-sm font-semibold text-gold-dark hover:border-gold">
          <Store className="h-4 w-4" aria-hidden />{tw("notice")}
        </Link>
      }
    />
  );
}
