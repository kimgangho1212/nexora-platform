import { getTranslations, setRequestLocale } from "next-intl/server";
import { CompanyListing } from "@/components/companies/CompanyListing";
import { pageMeta } from "@/lib/seo";

type SP = Record<string, string | string[] | undefined>;

export async function generateMetadata({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<SP> }) {
  const { locale } = await params;
  const sp = await searchParams;
  const t = await getTranslations({ locale, namespace: "wholesale" });
  return pageMeta({ locale, path: "/wholesale", title: `${t("title")} | NEXORA`, description: t("desc"), noindex: Object.keys(sp).length > 0 });
}

/** Wholesalers live on their own page, separate from manufacturers and trading companies. */
export default async function WholesalePage({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<SP> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("wholesale");
  return <CompanyListing sp={await searchParams} basePath="/wholesale" eyebrow="Wholesale" title={t("title")} desc={t("desc")} fixedType="wholesale" />;
}
