import { getTranslations, setRequestLocale } from "next-intl/server";
import { CalendarDays, Check, Download } from "lucide-react";
import { Link } from "@/i18n/routing";
import { ContactChannels } from "@/components/ContactChannels";
import { ConsultationForm } from "@/components/forms/ConsultationForm";
import { PageHero } from "@/components/PageHero";
import { getCurrentUser } from "@/lib/auth";
import { pageMeta } from "@/lib/seo";
import { ready } from "@/lib/demo/store";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  await ready();
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "expo" });
  return pageMeta({ locale, path: "/expo", title: `${t("title")} | ${t("brand")}`, description: t("desc") });
}

export default async function ExpoPage({ params }: { params: Promise<{ locale: string }> }) {
  await ready();
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("expo");
  const user = await getCurrentUser();
  return (
    <div className="bg-surface pb-20">
      <PageHero eyebrow="Trade Fair" title={t("title")} desc={t("desc")}>
        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <a href="#expo-form" className="btn-gold px-7">{t("cta")}</a>
          <a href={`/api/docs/brochure?lang=${locale}`} target="_blank" rel="noopener" className="btn-ghost-light px-7"><Download className="h-4 w-4" aria-hidden />{t("brochure")}</a>
          <a href={`/api/docs/price-list?lang=${locale}`} target="_blank" rel="noopener" className="btn-ghost-light px-7"><Download className="h-4 w-4" aria-hidden />{t("priceList")}</a>
        </div>
      </PageHero>
      <div className="container grid gap-10 py-12 lg:grid-cols-[1fr_1.4fr]">
        <div className="grid content-start gap-8">
          {(["before", "during", "after"] as const).map((k) => (
            <section key={k}>
              <h2 className="border-b-2 border-gold pb-3 text-lg font-bold text-navy">{t(`${k}.title`)}</h2>
              <ul className="mt-4 grid gap-2.5">{[1, 2, 3].map((n) => <li key={n} className="flex gap-2 leading-7"><Check className="mt-1.5 h-4 w-4 shrink-0 text-gold-dark" aria-hidden />{t(`${k}.i${n}`)}</li>)}</ul>
            </section>
          ))}
          <Link href="/exhibitions" className="btn-outline"><CalendarDays className="h-4 w-4" aria-hidden />{t("schedule")}</Link>
          <ContactChannels />
        </div>
        <div id="expo-form" className="scroll-mt-32">
          <ConsultationForm channel="expo" defaults={{ service: "expo", name: user?.name, email: user?.email, phone: user?.phone, company: user?.companyName ?? undefined }} />
        </div>
      </div>
    </div>
  );
}
