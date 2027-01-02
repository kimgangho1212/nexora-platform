import { getTranslations, setRequestLocale } from "next-intl/server";
import { Check, Download, Minus } from "lucide-react";
import { Link } from "@/i18n/routing";
import { PageHero } from "@/components/PageHero";
import { PriceText } from "@/components/PriceText";
import { SectionHeading } from "@/components/SectionHeading";
import { EXTRA_INVESTIGATION, planPrice, YEARLY_MONTHS } from "@/lib/payments/catalog";
import { getProvider } from "@/lib/payments/provider";
import { plans, servicePrices } from "@/lib/repo";
import { pageMeta } from "@/lib/seo";
import { PLAN_TERM_KEYS } from "@/lib/types";
import { formatKRW, tr } from "@/lib/utils";
import { ready } from "@/lib/demo/store";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  await ready();
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "pricing" });
  return pageMeta({ locale, path: "/pricing", title: `${t("title")} | ${t("brand")}`, description: t("desc") });
}

export default async function PricingPage({ params }: { params: Promise<{ locale: string }> }) {
  await ready();
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("pricing");
  const tc = await getTranslations("common");
  const list = plans();
  const paid = list.filter((p) => p.price > 0);
  const excluded = locale === "zh" ? ["验厂差旅费", "样品费", "物流费", "外部调查费"] : ["공장 방문비", "샘플비", "물류비", "외부 조사비"];
  const testMode = !getProvider().live;
  const jump = [["one-off", t("oneOff")], ["monthly", t("monthly")], ["yearly", t("yearlyTitle")], ["custom", t("customTitle")]];
  return (
    <div className="bg-surface pb-20">
      <PageHero eyebrow="Pricing" title={t("title")} desc={t("desc")}>
        <nav aria-label={t("jump")} className="mt-7 flex flex-wrap gap-2">
          {jump.map(([id, label]) => <a key={id} href={`#${id}`} className="inline-flex min-h-[40px] items-center rounded-full border border-white/25 px-4 text-sm text-white/85 hover:border-gold hover:text-gold">{label}</a>)}
          <a href={`/api/docs/price-list?lang=${locale}`} target="_blank" rel="noopener" className="inline-flex min-h-[40px] items-center gap-2 rounded-full border border-gold/60 px-4 text-sm font-semibold text-gold hover:bg-gold hover:text-navy-900" data-testid="price-list-pdf"><Download className="h-4 w-4" aria-hidden />{t("priceListPdf")}</a>
        </nav>
      </PageHero>
      <div className="container grid gap-20 py-14">
        <section id="one-off" className="min-w-0 scroll-mt-32">
          <SectionHeading title={t("oneOff")} desc={t("oneOffDesc")} />
          <div className="grid gap-6 lg:grid-cols-[1.6fr_1fr]">
            <div className="card overflow-hidden">
              <table className="w-full text-left text-[15px]">
                <caption className="sr-only">{t("oneOff")}</caption>
                <tbody className="divide-y divide-line">
                  {servicePrices().map((o) => (
                    <tr key={o.key} data-testid={`price-${o.key}`}>
                      <th scope="row" className="py-4 pl-5 pr-2 font-semibold text-navy">{tr(o.name, locale)}{o.note && <span className="mt-1 block text-sm font-normal text-ink-muted">{tr(o.note, locale)}</span>}</th>
                      <td className="px-2 py-4 text-right font-bold"><PriceText p={o} /></td>
                      <td className="w-28 py-3 pr-5 text-right">{o.price != null && o.buyable ? <Link href={`/checkout?type=one_off&item=${o.key}`} className="btn-outline btn-sm whitespace-nowrap" data-testid={`buy-${o.key}`}>{testMode ? t("apply") : t("buy")}</Link> : <Link href={`/consultation?service=${o.service}&q=${encodeURIComponent(tr(o.name, locale))}`} className="btn-outline btn-sm whitespace-nowrap">{tc("consult")}</Link>}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="card h-fit p-6">
              <h3 className="font-bold text-navy">{t("excluded")}</h3>
              <ul className="mt-3 grid gap-2 text-[15px]">{excluded.map((e) => <li key={e} className="flex gap-2"><Minus className="mt-1 h-4 w-4 text-gold-dark" aria-hidden />{e}</li>)}</ul>
              <p className="mt-5 text-sm leading-6 text-ink-muted">{t("vatNote")} {t("oneOffNote")}</p>
              <Link href="/rates" className="btn-outline btn-sm mt-5" data-testid="pricing-rates-link">{t("ratesLink")}</Link>
            </div>
          </div>
        </section>

        <section id="monthly" className="min-w-0 scroll-mt-32">
          <SectionHeading title={t("monthly")} desc={t("monthlyDesc")} />
          <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-4">
            {list.map((p) => {
              const hi = p.code === "BUSINESS";
              return (
                <div key={p.code} className={`card relative flex flex-col p-7 ${hi ? "ring-1 ring-navy" : ""}`}>
                  {hi && <span className="absolute -top-3 left-7 rounded-full bg-gold px-3 py-0.5 text-xs font-bold text-navy-900">RECOMMENDED</span>}
                  <h3 className="text-sm font-bold tracking-[0.18em] text-gold-dark">{p.code}</h3>
                  <p className="mt-3 text-3xl font-extrabold text-navy">{p.price === 0 ? t("free") : formatKRW(p.price, locale)}{p.price > 0 && <span className="text-base font-medium text-ink-subtle">{t("perMonth")}</span>}</p>
                  <ul className="mt-6 grid flex-1 content-start gap-2.5 text-[15px]">
                    {p.features.map((f, i) => <li key={i} className="flex gap-2"><Check className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden />{tr(f, locale)}</li>)}
                  </ul>
                  <Link href={p.price === 0 ? "/signup" : `/checkout?type=subscription&plan=${p.code}&cycle=monthly`} className={`${hi ? "btn-navy" : "btn-outline"} mt-7`}>{p.price === 0 ? t("startFree") : t("subscribe")}</Link>
                </div>
              );
            })}
          </div>

          <h3 className="mb-4 mt-12 text-lg font-bold text-navy">{t("termsTitle")}</h3>
          <div className="card overflow-x-auto" data-testid="plan-terms">
            <table className="w-full min-w-[680px] text-left text-[15px]">
              <thead className="border-b border-line bg-surface text-sm"><tr><th className="w-40 px-5 py-3" />{paid.map((p) => <th key={p.code} scope="col" className="px-5 py-3 font-bold tracking-wider text-gold-dark">{p.code}</th>)}</tr></thead>
              <tbody className="divide-y divide-line align-top">
                <tr><th scope="row" className="px-5 py-4 font-semibold text-navy">{t("terms.quota")}</th>{paid.map((p) => <td key={p.code} className="px-5 py-4 font-semibold">{t("quotaValue", { n: p.monthlyInvestigations })}</td>)}</tr>
                {PLAN_TERM_KEYS.map((k) => (
                  <tr key={k}><th scope="row" className="px-5 py-4 font-semibold text-navy">{t(`terms.${k}`)}</th>{paid.map((p) => <td key={p.code} className="whitespace-pre-line px-5 py-4 text-ink-muted">{p.terms?.[k] ? tr(p.terms[k], locale) : <span className="text-ink-subtle">{t("tbd")}</span>}</td>)}</tr>
                ))}
                <tr><th scope="row" className="px-5 py-4 font-semibold text-navy">{t("terms.vat")}</th>{paid.map((p) => <td key={p.code} className="px-5 py-4">{p.vatIncluded ? t("vatIncluded") : t("vatExcluded")}</td>)}</tr>
              </tbody>
            </table>
          </div>
          <p className="mt-4 text-sm leading-6 text-ink-muted">{t("extraInvestigation", { price: formatKRW(EXTRA_INVESTIGATION.price, locale) })} {t("extraNote")}</p>
        </section>

        <section id="yearly" className="min-w-0 scroll-mt-32">
          <SectionHeading title={t("yearlyTitle")} desc={t("yearlyDesc", { months: YEARLY_MONTHS })} />
          <ul className="grid gap-5 md:grid-cols-3">
            {paid.map((p) => (
              <li key={p.code} className="card flex flex-col p-7">
                <h3 className="text-sm font-bold tracking-[0.18em] text-gold-dark">{p.code}</h3>
                <p className="mt-3 text-2xl font-extrabold text-navy">{formatKRW(planPrice(p, "yearly"), locale)}<span className="text-base font-medium text-ink-subtle">{t("perYear")}</span></p>
                <p className="mt-1 flex-1 text-sm text-ink-muted">{t("yearlyCompare", { price: formatKRW(planPrice(p, "monthly") * 12, locale) })}</p>
                <Link href={`/checkout?type=subscription&plan=${p.code}&cycle=yearly`} className="btn-outline mt-6">{t("subscribeYearly")}</Link>
              </li>
            ))}
          </ul>
          <p className="mt-4 text-sm text-ink-subtle">{t("vatNote")}{testMode && ` ${t("paymentNotice")}`}</p>
        </section>

        <section id="custom" className="scroll-mt-32 rounded-2xl bg-navy-900 p-8 text-white md:p-12">
          <div className="flex flex-col justify-between gap-8 lg:flex-row lg:items-center">
            <div className="max-w-2xl"><h2 className="text-[26px] font-extrabold text-white md:text-[32px]">{t("customTitle")}</h2><p className="mt-3 break-keep leading-8 text-white/70">{t("customDesc")}</p></div>
            <Link href="/consultation" className="btn-gold shrink-0 px-8">{t("customCta")}</Link>
          </div>
        </section>
      </div>
    </div>
  );
}
