import { getTranslations, setRequestLocale } from "next-intl/server";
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
  const t = await getTranslations({ locale, namespace: "wholesale" });
  const cat = typeof sp.category === "string" ? categoryBySlug(sp.category) : undefined;
  if (cat) {
    const tp = await getTranslations({ locale, namespace: "categoryPage" });
    const section = (cat.group ?? "product") === "service" ? tp("companies") : tp("wholesale");
    // Single-category pages are indexed; other filter combinations are not.
    return pageMeta({ locale, path: `/wholesale?category=${cat.slug}`, title: `${tr(cat.name, locale)} ${section} | NEXORA`, description: tr(cat.desc, locale) || tr(cat.name, locale), noindex: Object.keys(sp).length > 1 });
  }
  return pageMeta({ locale, path: "/wholesale", title: `${t("title")} | NEXORA`, description: t("desc"), noindex: Object.keys(sp).length > 0 });
}

/** Wholesalers live on their own page, separate from manufacturers and trading companies. */
export default async function WholesalePage({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<SP> }) {
  await ready();
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("wholesale");
  return <CompanyListing sp={await searchParams} basePath="/wholesale" section="wholesale" eyebrow="Wholesale" title={t("title")} desc={t("desc")} fixedType="wholesale" />;
}
