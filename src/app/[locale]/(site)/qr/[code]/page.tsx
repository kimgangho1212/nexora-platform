import { getTranslations, setRequestLocale } from "next-intl/server";
import { Download } from "lucide-react";
import { ContactChannels } from "@/components/ContactChannels";
import { ConsultationForm } from "@/components/forms/ConsultationForm";
import { getCurrentUser } from "@/lib/auth";
import { countQrScan, db, ready } from "@/lib/demo/store";
import { pageMeta } from "@/lib/seo";

export async function generateMetadata({ params }: { params: Promise<{ locale: string; code: string }> }) {
  await ready();
  const { locale, code } = await params;
  const t = await getTranslations({ locale, namespace: "expo" });
  return pageMeta({ locale, path: `/qr/${encodeURIComponent(code)}`, title: `${t("qrTitle")} | ${t("brand")}`, description: t("qrDesc"), noindex: true });
}

/** Short page behind printed QR codes: the form comes first. An unknown code still works, without a campaign. */
export default async function QrPage({ params }: { params: Promise<{ locale: string; code: string }> }) {
  await ready();
  const { locale, code } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("expo");
  const campaign = db().qrCampaigns.find((q) => q.code === code);
  if (campaign) await countQrScan(campaign.id);
  const user = await getCurrentUser();
  return (
    <div className="bg-surface pb-16">
      <div className="bg-navy-900 text-white">
        <div className="container max-w-2xl py-8">
          <p className="text-sm font-semibold text-gold">{t("qrEyebrow")}</p>
          <h1 className="mt-2 break-keep text-[24px] font-extrabold leading-snug text-white">{t("qrTitle")}</h1>
          <p className="mt-2 break-keep text-[15px] leading-7 text-white/70">{t("qrDesc")}</p>
        </div>
      </div>
      <div className="container max-w-2xl py-6">
        <ConsultationForm compact channel="qr" campaign={campaign?.code} defaults={{ service: "expo", name: user?.name, email: user?.email, phone: user?.phone, company: user?.companyName ?? undefined }} />
        <div className="mt-6 grid gap-2 sm:grid-cols-2">
          <a href={`/api/docs/brochure?lang=${locale}`} target="_blank" rel="noopener" className="btn-outline"><Download className="h-4 w-4" aria-hidden />{t("brochure")}</a>
          <a href={`/api/docs/price-list?lang=${locale}`} target="_blank" rel="noopener" className="btn-outline"><Download className="h-4 w-4" aria-hidden />{t("priceList")}</a>
        </div>
        <ContactChannels className="mt-6" />
      </div>
    </div>
  );
}
