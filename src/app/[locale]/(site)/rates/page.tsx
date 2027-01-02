import { getTranslations, setRequestLocale } from "next-intl/server";
import { Plane } from "lucide-react";
import { Link } from "@/i18n/routing";
import { liveRateGroups } from "@/lib/rates-live";
import { pageMeta } from "@/lib/seo";
import { formatKRW, tr } from "@/lib/utils";
import { ready } from "@/lib/demo/store";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  await ready();
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "rates" });
  return pageMeta({ locale, path: "/rates", title: `${t("title")} | NEXORA`, description: t("desc") });
}

export default async function RatesPage({ params }: { params: Promise<{ locale: string }> }) {
  await ready();
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("rates");
  const tp = await getTranslations("pricing");
  const groups = liveRateGroups();
  return (
    <div className="bg-surface pb-20">
      <div className="bg-navy-900 text-white">
        <div className="container py-14">
          <p className="eyebrow mb-3 text-gold">Rates</p>
          <h1 className="text-[30px] font-extrabold text-white md:text-[40px]">{t("title")}</h1>
          <p className="mt-3 max-w-2xl text-white/70">{t("desc")}</p>
          <nav aria-label={t("jump")} className="mt-7 flex flex-wrap gap-2">
            {groups.map((g) => (
              <a key={g.id} href={`#${g.id}`} className="rounded-full border border-white/25 px-4 py-1.5 text-sm text-white/85 hover:border-gold hover:text-gold">{tr(g.title, locale)}</a>
            ))}
          </nav>
        </div>
      </div>

      <div className="container grid gap-12 py-14">
        {groups.map((g) => (
          <section key={g.id} id={g.id} className="min-w-0 scroll-mt-24" data-testid={`rate-group-${g.id}`}>
            <h2 className="text-2xl font-extrabold text-navy">{tr(g.title, locale)}</h2>
            <p className="mt-2 text-ink-muted">{tr(g.lead, locale)}</p>
            <div className="card mt-5 overflow-x-auto">
              <table className="w-full text-left text-[15px]">
                <thead className="border-b border-line text-sm text-ink-subtle">
                  <tr>
                    <th scope="col" className="px-5 py-3 font-semibold">{t("colService")}</th>
                    <th scope="col" className="px-5 py-3 text-right font-semibold">{t("colPrice")}</th>
                    <th scope="col" className="px-3 py-3 md:w-32 md:px-5"><span className="sr-only">{t("colAction")}</span></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {g.items.map((it) => (
                    <tr key={it.key} data-testid={`rate-${it.key}`}>
                      <th scope="row" className="py-4 pl-4 pr-2 align-top font-normal md:px-5">
                        <span className="block font-semibold text-navy">{tr(it.name, locale)}</span>
                        <span className="mt-1 block text-sm text-ink-muted">{tr(it.desc, locale)}</span>
                        {it.travelExtra && (
                          <span className="mt-2 inline-flex items-center gap-1 rounded-full bg-gold/15 px-2.5 py-0.5 text-xs font-semibold text-gold-dark">
                            <Plane className="h-3.5 w-3.5" aria-hidden />{t("travelExtra")}
                          </span>
                        )}
                      </th>
                      <td className="whitespace-nowrap px-3 py-4 text-right align-top md:px-5">
                        <span className={it.price == null ? "font-bold text-gold-dark" : "font-bold text-navy"}>{it.price == null ? tp("customQuote") : formatKRW(it.price, locale)}</span>
                        {it.price != null && it.from !== false && <span className="text-sm text-ink-subtle"> {t("from")}</span>}
                        <span className="block text-sm text-ink-subtle">{tr(it.unit, locale)}</span>
                      </td>
                      <td className="py-4 pl-1 pr-3 text-right align-top md:px-5">
                        <Link href={`/consultation?service=${it.service}&q=${encodeURIComponent(tr(it.name, locale))}`} className="btn-outline btn-sm whitespace-nowrap">{t("quote")}</Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        ))}

        <section className="card p-7" aria-labelledby="rates-notes">
          <h2 id="rates-notes" className="text-lg font-bold text-navy">{t("notesTitle")}</h2>
          <ul className="mt-4 grid list-disc gap-2 pl-5 text-[15px] leading-7 text-ink-muted">
            <li>{t("noteVat")}</li>
            <li>{t("noteFrom")}</li>
            <li>{t("noteTravel")}</li>
            <li>{t("noteDeposit")}</li>
            <li>{t("noteSubscription")} <Link href="/pricing" className="font-semibold text-primary underline">{t("pricingLink")}</Link></li>
          </ul>
          <Link href="/consultation" className="btn-navy mt-7">{t("cta")}</Link>
        </section>
      </div>
    </div>
  );
}
