import { getTranslations, setRequestLocale } from "next-intl/server";
import { AuthShell } from "@/components/AuthShell";
import { LoginForm } from "@/components/forms/AuthForms";
import { isDemoMode } from "@/lib/config";
import { DEMO_ACCOUNTS, ready } from "@/lib/demo/store";
import { demoLoginsClosed } from "@/lib/auth";
import { pageMeta } from "@/lib/seo";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  await ready();
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "auth" });
  return pageMeta({ locale, path: "/login", title: `${t("loginTitle")} | NEXORA`, description: t("loginDesc"), noindex: true });
}

export default async function LoginPage({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<{ next?: string }> }) {
  await ready();
  const { locale } = await params;
  setRequestLocale(locale);
  const { next } = await searchParams;
  const t = await getTranslations("auth");
  const demo = isDemoMode() && !demoLoginsClosed() ? { admin: DEMO_ACCOUNTS.admin.email, customer: DEMO_ACCOUNTS.customer.email, password: DEMO_ACCOUNTS.admin.password } : null;
  return <AuthShell title={t("loginTitle")} desc={t("loginDesc")}><LoginForm next={next} demo={demo} /></AuthShell>;
}
