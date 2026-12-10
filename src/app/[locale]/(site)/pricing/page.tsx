import { getTranslations, setRequestLocale } from "next-intl/server";
import { Check, Minus } from "lucide-react";
import { Link } from "@/i18n/routing";
import { SectionHeading } from "@/components/SectionHeading";
import { ONE_OFF_PRICES } from "@/lib/demo/content";
import { plans } from "@/lib/repo";
import { pageMeta } from "@/lib/seo";
import { formatKRW, tr } from "@/lib/utils";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "pricing" });
  return pageMeta({ locale, path: "/pricing", title: `${t("title")} | NEXORA`, description: t("desc") });
}

export default async function PricingPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("pricing");
  const tc = await getTranslations("common");
  const list = plans();
  const excluded = locale === "zh" ? ["验厂差旅费", "样品费", "物流费", "外部调查费"] : ["공장 방문비", "샘플비", "물류비", "외부 조사비"];
  return (
    <div className="bg-surface pb-20">
      <div className="bg-navy-900 text-white"><div className="container py-14"><p className="eyebrow mb-3 text-gold">Pricing</p><h1 className="text-[30px] font-extrabold text-white md:text-[40px]">{t("title")}</h1><p className="mt-3 text-white/70">{t("desc")}</p></div></div>
      <div className="container py-14">
        <SectionHeading title={t("monthly")} />
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-4">
          {list.map((p) => {
            const hi = p.code === "BUSINESS";
            return (
              <div key={p.code} className={`card relative flex flex-col p-7 ${hi ? "ring-1 ring-navy" : ""}`}>
                {hi && <span className="absolute -top-3 left-7 rounded-full bg-gold px-3 py-0.5 text-xs font-bold text-navy-900">RECOMMENDED</span>}
                <h2 className="text-sm font-bold tracking-[0.18em] text-gold-dark">{p.code}</h2>
                <p className="mt-3 text-3xl font-extrabold text-navy">{p.price === 0 ? t("free") : formatKRW(p.price, locale)}{p.price > 0 && <span className="text-base font-medium text-ink-subtle">{t("perMonth")}</span>}</p>
                <ul className="mt-6 grid flex-1 gap-2.5 text-[15px]">
                  {p.features.map((f, i) => <li key={i} className="flex gap-2"><Check className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden />{tr(f, locale)}</li>)}
                </ul>
                <Link href={p.price === 0 ? "/signup" : `/checkout?type=subscription&plan=${p.code}&cycle=monthly`} className={`${hi ? "btn-navy" : "btn-outline"} mt-7`}>{p.price === 0 ? t("startFree") : t("subscribe")}</Link>
              </div>
            );
          })}
        </div>
        <p className="mt-4 text-sm text-ink-subtle">{t("vatNote")} · {t("yearly")} · {t("paymentNotice")}</p>

        <div className="mt-16 grid gap-8 lg:grid-cols-[1.4fr_1fr]">
          <section>
            <SectionHeading title={t("oneOff")} />
            <div className="card overflow-hidden">
              <table className="w-full text-left text-[15px]">
                <tbody className="divide-y divide-line">
                  {ONE_OFF_PRICES.map((o) => (
                    <tr key={o.key}>
                      <th scope="row" className="px-5 py-4 font-semibold text-navy">{tr(o.name, locale)}</th>
                      <td className="px-5 py-4 text-right font-bold">{o.price ? <>{formatKRW(o.price, locale)} <span className="text-sm font-normal text-ink-subtle">{t("from")}</span></> : <span className="text-gold-dark">{t("customQuote")}</span>}</td>
                      <td className="w-28 py-3 pr-5 text-right">{o.price ? <Link href={`/checkout?type=one_off&item=${o.key}`} className="btn-outline btn-sm" data-testid={`buy-${o.key}`}>{t("buy")}</Link> : <Link href="/consultation" className="btn-outline btn-sm">{tc("consult")}</Link>}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
          <section>
            <SectionHeading title={`${t("included")} / ${t("excluded")}`} />
            <div className="card p-6">
              <p className="mb-3 text-sm font-bold text-navy">{t("excluded")}</p>
              <ul className="grid gap-2 text-[15px]">{excluded.map((e) => <li key={e} className="flex gap-2"><Minus className="mt-1 h-4 w-4 text-gold-dark" aria-hidden />{e}</li>)}</ul>
              <p className="mt-5 text-sm leading-6 text-ink-muted">{t("extraNote")}</p>
              <Link href="/rates" className="btn-outline btn-sm mt-5" data-testid="pricing-rates-link">{t("ratesLink")}</Link>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
