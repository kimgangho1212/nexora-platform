import { setRequestLocale } from "next-intl/server";
import { LegalPage } from "@/components/LegalPage";
import { LEGAL } from "@/lib/legal";
import { pageMeta } from "@/lib/seo";
import { tr } from "@/lib/utils";
import { ready } from "@/lib/demo/store";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  await ready();
  const { locale } = await params;
  return pageMeta({ locale, path: "/privacy", title: `${tr(LEGAL.privacy.title, locale)} | NEXORA`, description: tr(LEGAL.privacy.sections[0].p, locale) });
}

export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  await ready();
  const { locale } = await params;
  setRequestLocale(locale);
  return <LegalPage doc="privacy" locale={locale} />;
}
