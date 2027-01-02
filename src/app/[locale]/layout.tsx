import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import { NextIntlClientProvider } from "next-intl";
import { getMessages, getTranslations, setRequestLocale } from "next-intl/server";
import { routing, type Locale } from "@/i18n/routing";
import { SITE_URL } from "@/lib/config";
import { settings, siteContent } from "@/lib/repo";
import { ThemeStyle } from "@/components/site/SiteBlocks";
import { JsonLd } from "@/lib/seo";
import "../globals.css";
import { ready } from "@/lib/demo/store";

// Content comes from a live, admin-editable store and pages show per-user state → render on request.
export const dynamic = "force-dynamic";

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#121214" };

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  await ready();
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "meta" });
  const s = settings();
  const other: Record<string, string> = {};
  if (s.naverVerification) other["naver-site-verification"] = s.naverVerification;
  return {
    metadataBase: new URL(SITE_URL),
    title: { default: t("defaultTitle"), template: "%s" },
    description: t("defaultDescription"),
    applicationName: "NEXORA",
    verification: { google: s.googleVerification || undefined, other },
  };
}

export default async function LocaleLayout({ children, params }: { children: React.ReactNode; params: Promise<{ locale: string }> }) {
  await ready();
  const { locale } = await params;
  if (!routing.locales.includes(locale as Locale)) notFound();
  setRequestLocale(locale);
  const messages = await getMessages();
  return (
    <html lang={locale} suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://cdn.jsdelivr.net" crossOrigin="" />
        <link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css" />
        {locale === "zh" && (
          <>
            <link rel="preconnect" href="https://fonts.googleapis.com" />
            <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
            {/* eslint-disable-next-line @next/next/no-page-custom-font -- App Router root layout, loads on every page */}
            <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Noto+Sans+SC:wght@400;500;700;900&display=swap" />
          </>
        )}
        <JsonLd
          data={{
            "@context": "https://schema.org",
            "@type": "Organization",
            name: "NEXORA",
            alternateName: ["넥소라", "NEXORA GLOBAL AGENCY"],
            url: SITE_URL,
            slogan: "Your Business Partner in China",
            ...(settings().email ? { email: settings().email } : {}),
          }}
        />
        <ThemeStyle theme={siteContent().theme} />
      </head>
      <body className="min-h-screen">
        <NextIntlClientProvider messages={messages}>{children}</NextIntlClientProvider>
      </body>
    </html>
  );
}
