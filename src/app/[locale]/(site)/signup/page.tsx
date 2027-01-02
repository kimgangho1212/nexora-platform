import { getTranslations, setRequestLocale } from "next-intl/server";
import { AuthShell } from "@/components/AuthShell";
import { SignupForm } from "@/components/forms/AuthForms";
import { pageMeta } from "@/lib/seo";
import { categories } from "@/lib/repo";
import { ready } from "@/lib/demo/store";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  await ready();
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "auth" });
  return pageMeta({ locale, path: "/signup", title: `${t("signupTitle")} | NEXORA`, description: t("signupDesc"), noindex: true });
}

export default async function SignupPage({ params }: { params: Promise<{ locale: string }> }) {
  await ready();
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("auth");
  return <AuthShell wide title={t("signupTitle")} desc={t("signupDesc")}><SignupForm categories={categories()} /></AuthShell>;
}
