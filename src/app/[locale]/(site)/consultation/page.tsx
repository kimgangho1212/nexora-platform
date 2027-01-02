import { getTranslations, setRequestLocale } from "next-intl/server";
import { ContactChannels } from "@/components/ContactChannels";
import { ConsultationForm } from "@/components/forms/ConsultationForm";
import { getCompany } from "@/lib/repo";
import { getCurrentUser } from "@/lib/auth";
import { pageMeta } from "@/lib/seo";
import { activeSubscription, remainingQuota } from "@/lib/payments/service";
import { ready } from "@/lib/demo/store";

type SP = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  await ready();
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "consult" });
  return pageMeta({ locale, path: "/consultation", title: `${t("title")} | ${locale === "zh" ? "NEXORA" : "넥소라 NEXORA"}`, description: t("desc") });
}

export default async function ConsultationPage({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<SP> }) {
  await ready();
  const { locale } = await params;
  setRequestLocale(locale);
  const sp = await searchParams;
  const t = await getTranslations("consult");
  const user = await getCurrentUser();
  const company = one(sp.company) ? getCompany(one(sp.company)) : null;
  return (
    <div className="bg-surface pb-20">
      <div className="bg-navy-900 text-white"><div className="container max-w-3xl py-12"><p className="eyebrow mb-3 text-gold">Consultation</p><h1 className="text-[30px] font-extrabold text-white">{t("title")}</h1><p className="mt-2 text-white/70">{t("desc")}</p></div></div>
      <div className="container max-w-3xl py-10">
        <ContactChannels className="card mb-6 px-6 py-4 sm:grid-cols-2" />
        <ConsultationForm
          quota={user && activeSubscription(user.id) ? remainingQuota(activeSubscription(user.id)) : null}
          defaults={{
            service: one(sp.service) || "general",
            companySlug: company?.slug,
            companyName: company ? (locale === "zh" ? company.nameZh : company.nameKo) : undefined,
            plan: one(sp.plan) || undefined,
            q: one(sp.q) || undefined,
            name: user?.name,
            email: user?.email,
            phone: user?.phone,
            company: user?.companyName ?? undefined,
          }}
        />
      </div>
    </div>
  );
}
