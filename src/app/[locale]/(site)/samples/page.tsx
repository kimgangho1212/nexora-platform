import Image from "next/image";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Download } from "lucide-react";
import { Link } from "@/i18n/routing";
import { PageHero } from "@/components/PageHero";
import { PriceText } from "@/components/PriceText";
import { servicePrice } from "@/lib/repo";
import { SAMPLES } from "@/lib/pdf/samples";
import pages from "@/lib/pdf/sample-pages.json";
import { pageMeta } from "@/lib/seo";
import { tr } from "@/lib/utils";
import { ready } from "@/lib/demo/store";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  await ready();
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "samples" });
  return pageMeta({ locale, path: "/samples", title: `${t("title")} | ${locale === "zh" ? "NEXORA" : "넥소라 NEXORA"}`, description: t("desc") });
}

export default async function SamplesPage({ params }: { params: Promise<{ locale: string }> }) {
  await ready();
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("samples");
  const lang = locale === "zh" ? "zh" : "ko";
  return (
    <div className="bg-surface pb-20">
      <PageHero eyebrow="Sample Reports" title={t("title")} desc={t("desc")} />
      <div className="container py-10">
        <p className="mb-8 rounded-lg border border-gold/50 bg-gold-soft px-5 py-4 text-sm leading-6 text-gold-dark" role="note"><strong className="mr-2 tracking-widest">SAMPLE</strong>{t("notice")}</p>
        <div className="grid gap-8 lg:grid-cols-2">
          {SAMPLES.map((r) => {
            const name = `${r.key}-${lang}`;
            const count = (pages as Record<string, number>)[name];
            const price = servicePrice(r.priceKey);
            return (
              <article key={r.key} id={r.key} className="card grid scroll-mt-32 content-start gap-5 p-5 md:p-6" data-testid={`sample-${r.key}`}>
                <div>
                  <span className="rounded bg-navy-900 px-2 py-0.5 text-[11px] font-bold tracking-widest text-gold">SAMPLE</span>
                  <h2 className="mt-2 text-xl font-bold text-navy">{tr(r.title, locale)}</h2>
                  <p className="mt-1 leading-7 text-ink-muted">{tr(r.desc, locale)}</p>
                  {price && <p className="mt-2 font-semibold text-navy"><PriceText p={price} /></p>}
                </div>
                {/* Page images instead of an embedded PDF: works on phones and with the site's no-framing rule. */}
                <div tabIndex={0} role="region" aria-label={t("previewOf", { name: tr(r.title, locale) })} className="flex snap-x gap-3 overflow-x-auto rounded-lg bg-surface p-3">
                  {Array.from({ length: count }, (_, i) => (
                    <a key={i} href={`/samples/${name}-${i + 1}.webp`} target="_blank" rel="noopener" className="block w-[72%] shrink-0 snap-start overflow-hidden rounded border border-line bg-white sm:w-[46%]">
                      <Image src={`/samples/${name}-${i + 1}.webp`} alt={t("pageAlt", { name: tr(r.title, locale), page: i + 1 })} width={909} height={1286} sizes="(max-width: 640px) 70vw, 300px" className="h-auto w-full" />
                    </a>
                  ))}
                </div>
                <div className="flex flex-col gap-2 sm:flex-row">
                  <a href={`/samples/NEXORA_SAMPLE_${name}.pdf`} download className="btn-outline flex-1"><Download className="h-4 w-4" aria-hidden />{t("download")}</a>
                  <Link href={`/consultation?service=${r.service}`} className="btn-navy flex-1">{t("consult")}</Link>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </div>
  );
}
