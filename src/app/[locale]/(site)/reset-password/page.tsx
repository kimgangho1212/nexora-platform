import { getTranslations, setRequestLocale } from "next-intl/server";
import { AuthShell } from "@/components/AuthShell";
import { ResetForm } from "@/components/forms/AuthForms";
import { isDemoMode } from "@/lib/config";
import { isLiveMode } from "@/lib/repo";
import { pageMeta } from "@/lib/seo";
import { ready } from "@/lib/demo/store";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  await ready();
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "auth" });
  return pageMeta({ locale, path: "/reset-password", title: `${t("resetTitle")} | NEXORA`, description: t("resetDesc"), noindex: true });
}

export default async function ResetPage({ params }: { params: Promise<{ locale: string }> }) {
  await ready();
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("auth");
  return <AuthShell title={t("resetTitle")} desc={t("resetDesc")}><ResetForm demo={isDemoMode() && !isLiveMode()} /></AuthShell>;
}
