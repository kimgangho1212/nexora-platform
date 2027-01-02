import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/routing";
import { ContactChannels } from "@/components/ContactChannels";
import { FaqList } from "@/components/Faq";
import { faqs, settings } from "@/lib/repo";
import { JsonLd, pageMeta } from "@/lib/seo";
import { tr } from "@/lib/utils";
import { ready } from "@/lib/demo/store";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  await ready();
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "support" });
  return pageMeta({ locale, path: "/support", title: `${t("title")} | NEXORA`, description: t("desc") });
}

export default async function SupportPage({ params }: { params: Promise<{ locale: string }> }) {
  await ready();
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("support");
  const tc = await getTranslations("common");
  const items = faqs().map((f) => ({ q: tr(f.q, locale), a: tr(f.a, locale) }));
  const s = settings();
  return (
    <div className="bg-surface pb-20">
      <JsonLd data={{ "@context": "https://schema.org", "@type": "FAQPage", mainEntity: items.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })) }} />
      <div className="border-b border-line bg-white"><div className="container py-10"><p className="eyebrow mb-2">Support</p><h1 className="text-[28px] font-extrabold md:text-[36px]">{t("title")}</h1><p className="mt-2 text-ink-muted">{t("desc")}</p></div></div>
      <div className="container grid gap-8 py-8 lg:grid-cols-[1fr_320px]">
        <FaqList items={items} />
        <aside className="card h-fit p-6">
          <h2 className="mb-3 font-bold">{t("contact")}</h2>
          {s.email || s.phone || s.kakaoUrl || s.wechatId ? (
            <ContactChannels />
          ) : <p className="text-sm text-ink-muted">{t("contactEmpty")}</p>}
          <Link href="/consultation" className="btn-navy mt-5 w-full">{tc("freeConsult")}</Link>
          <Link href="/notices" className="btn-outline mt-2 w-full">{t("notices")}</Link>
          <Link href="/consultation?service=partnership" className="btn-outline mt-2 w-full">{t("partnership")}</Link>
        </aside>
      </div>
    </div>
  );
}
