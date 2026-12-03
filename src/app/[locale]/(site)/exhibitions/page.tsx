import { getTranslations, setRequestLocale } from "next-intl/server";
import { CalendarDays, MapPin } from "lucide-react";
import { Link } from "@/i18n/routing";
import { getCurrentUser } from "@/lib/auth";
import { CATEGORIES } from "@/lib/demo/reference";
import { exhibitionAccess, listExhibitions } from "@/lib/repo";
import { pageMeta } from "@/lib/seo";
import { tr } from "@/lib/utils";
import { ExhibitionLock, SampleBadge, locStr, scheduleText } from "@/components/exhibitions/ExhibitionParts";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "exhibitions" });
  return pageMeta({ locale, path: "/exhibitions", title: `${t("title")} | NEXORA`, description: t("desc"), noindex: true });
}

export default async function ExhibitionsPage({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<{ industry?: string; past?: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const { industry = "", past } = await searchParams;
  const t = await getTranslations("exhibitions");
  const tc = await getTranslations("common");
  const access = exhibitionAccess(await getCurrentUser());
  const showPast = past === "1";
  const list = access === "ok" ? listExhibitions({ industry: industry || undefined, past: showPast }) : [];
  const qs = (p: Record<string, string>) => {
    const u = new URLSearchParams({ ...(industry ? { industry } : {}), ...(showPast ? { past: "1" } : {}), ...p });
    for (const [k, v] of [...u.entries()]) if (!v) u.delete(k);
    const s = u.toString();
    return `/exhibitions${s ? `?${s}` : ""}`;
  };
  const chip = (on: boolean) => `min-h-[40px] rounded-full border px-4 py-2 text-sm font-semibold ${on ? "border-navy bg-navy text-white" : "border-line bg-white text-navy hover:border-navy"}`;

  return (
    <div className="bg-surface pb-20">
      <div className="border-b border-line bg-white">
        <div className="container py-10">
          <p className="eyebrow mb-2">{t("eyebrow")}</p>
          <h1 className="text-[28px] font-extrabold md:text-[36px]">{t("title")}</h1>
          <p className="mt-2 text-ink-muted">{t("desc")}</p>
        </div>
      </div>
      <div className="container py-8">
        {access !== "ok" ? <ExhibitionLock access={access} next="/exhibitions" /> : (
          <>
            <div className="mb-4 flex flex-wrap gap-2" role="tablist">
              <Link href={qs({ past: "" })} className={chip(!showPast)} aria-current={!showPast ? "page" : undefined}>{t("upcoming")}</Link>
              <Link href={qs({ past: "1" })} className={chip(showPast)} aria-current={showPast ? "page" : undefined}>{t("past")}</Link>
            </div>
            <form className="mb-8 flex flex-wrap items-center gap-2">
              {showPast && <input type="hidden" name="past" value="1" />}
              <label className="sr-only" htmlFor="ex-industry">{t("industries")}</label>
              <select id="ex-industry" name="industry" defaultValue={industry} className="input w-auto">
                <option value="">{t("allIndustries")}</option>
                {CATEGORIES.map((c) => <option key={c.slug} value={c.slug}>{tr(c.name, locale)}</option>)}
              </select>
              <button className="btn-navy btn-sm">{tc("search")}</button>
              <span className="ml-auto text-sm text-ink-muted">{t("count", { count: list.length })}</span>
            </form>
            {list.length === 0 ? <p className="card p-8 text-center text-ink-muted">{t("empty")}</p> : (
              <div className="grid gap-5 md:grid-cols-2">
                {list.map((e) => (
                  <Link key={e.id} href={`/exhibitions/${e.id}`} className="card group flex flex-col p-6 transition-all hover:-translate-y-0.5 hover:shadow-lift" data-testid="exhibition-card">
                    <div className="flex flex-wrap items-center gap-2">
                      {e.industries.slice(0, 3).map((s) => <span key={s} className="eyebrow">{tr(CATEGORIES.find((c) => c.slug === s)?.name, locale)}</span>)}
                      {e.isDemo && <SampleBadge label={t("sample")} />}
                    </div>
                    <h2 className="mt-3 text-[18px] font-bold leading-snug group-hover:text-primary">{tr(e.name, locale)}</h2>
                    <p className="mt-1 text-sm text-ink-subtle">{locale === "zh" ? e.name.ko : e.name.zh}</p>
                    <dl className="mt-4 grid gap-2 text-sm">
                      <div className="flex items-start gap-2"><CalendarDays className="mt-0.5 h-4 w-4 shrink-0 text-gold-dark" aria-hidden /><dt className="sr-only">{t("schedule")}</dt><dd className={e.startDate ? "font-semibold text-navy" : "text-ink-muted"}>{scheduleText(e, locale, t("scheduleTbd"))}</dd></div>
                      <div className="flex items-start gap-2"><MapPin className="mt-0.5 h-4 w-4 shrink-0 text-gold-dark" aria-hidden /><dt className="sr-only">{t("venue")}</dt><dd className="text-ink">{locStr(e, locale)}</dd></div>
                    </dl>
                  </Link>
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
