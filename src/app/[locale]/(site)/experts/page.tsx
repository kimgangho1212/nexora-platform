import { getTranslations, setRequestLocale } from "next-intl/server";
import { Languages, MapPin } from "lucide-react";
import { Link } from "@/i18n/routing";
import { DemoBadge } from "@/components/Badges";
import { EXPERT_FIELDS } from "@/lib/demo/content";
import { publicExperts } from "@/lib/repo";
import { pageMeta } from "@/lib/seo";
import { formatKRW, tr } from "@/lib/utils";
import { ready } from "@/lib/demo/store";

export async function generateMetadata({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<{ q?: string; field?: string }> }) {
  await ready();
  const { locale } = await params;
  const sp = await searchParams;
  const t = await getTranslations({ locale, namespace: "experts" });
  return pageMeta({ locale, path: "/experts", title: `${t("title")} | NEXORA`, description: t("desc"), noindex: !!(sp.q || sp.field) });
}

const LANG: Record<string, string> = { ko: "한국어", zh: "中文", en: "English" };

export default async function ExpertsPage({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<{ q?: string; field?: string }> }) {
  await ready();
  const { locale } = await params;
  setRequestLocale(locale);
  const { q, field } = await searchParams;
  const t = await getTranslations("experts");
  const tc = await getTranslations("common");
  const needle = (q ?? "").toLowerCase();
  const list = publicExperts().filter((e) =>
    (!field || e.fields.includes(field)) &&
    (!needle || [e.displayName, ...e.fields.map((f) => `${EXPERT_FIELDS[f]?.ko} ${EXPERT_FIELDS[f]?.zh}`), e.regions.ko, e.regions.zh].join(" ").toLowerCase().includes(needle)),
  );
  return (
    <div className="bg-surface pb-20">
      <div className="border-b border-line bg-white"><div className="container py-10"><p className="eyebrow mb-2">Experts</p><h1 className="text-[28px] font-extrabold md:text-[36px]">{t("title")}</h1><p className="mt-2 text-ink-muted">{t("desc")}</p></div></div>
      <div className="container py-8">
        <div className="mb-8 flex flex-wrap gap-2">
          <Link href="/experts" className={`min-h-[40px] rounded-full border px-4 py-2 text-sm font-semibold ${!field ? "border-navy bg-navy text-white" : "border-line bg-white text-navy"}`}>{tc("all")}</Link>
          {Object.entries(EXPERT_FIELDS).map(([k, v]) => (
            <Link key={k} href={`/experts?field=${k}`} className={`min-h-[40px] rounded-full border px-4 py-2 text-sm font-semibold ${field === k ? "border-navy bg-navy text-white" : "border-line bg-white text-navy"}`}>{tr(v, locale)}</Link>
          ))}
        </div>
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {list.map((e) => (
            <article key={e.id} className="card flex flex-col p-6">
              <div className="flex flex-wrap items-center gap-2">
                <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ${e.verification === "verified" ? "bg-emerald-50 text-success ring-emerald-200" : "bg-slate-100 text-ink-muted ring-slate-200"}`}>{e.verification === "verified" ? t("verified") : t("unverified")}</span>
                {e.isDemo && <DemoBadge />}
              </div>
              <h2 className="mt-3 text-lg font-bold">{e.displayName}</h2>
              <p className="text-sm font-semibold text-primary">{e.fields.map((f) => tr(EXPERT_FIELDS[f], locale)).join(" · ")}</p>
              <p className="mt-3 text-sm leading-6 text-ink-muted">{tr(e.intro, locale)}</p>
              <ul className="mt-4 grid gap-1.5 text-sm">
                <li>{t("career", { years: e.careerYears })}</li>
                <li className="flex items-center gap-1.5"><Languages className="h-4 w-4 text-gold-dark" aria-hidden />{e.languages.map((l) => LANG[l]).join(", ")}</li>
                <li className="flex items-center gap-1.5"><MapPin className="h-4 w-4 text-gold-dark" aria-hidden />{tr(e.regions, locale)}</li>
              </ul>
              <div className="mt-auto flex items-center justify-between pt-5">
                <span className="text-sm font-bold text-navy">{e.priceFrom ? t("priceFrom", { price: formatKRW(e.priceFrom, locale) }) : t("priceQuote")}</span>
                <span className={`text-xs font-semibold ${e.available ? "text-success" : "text-ink-subtle"}`}>{e.available ? t("available") : t("unavailable")}</span>
              </div>
              <Link href={`/consultation?service=matching&plan=expert:${e.slug}`} className="btn-outline btn-sm mt-4">{t("apply")}</Link>
            </article>
          ))}
        </div>
      </div>
    </div>
  );
}
