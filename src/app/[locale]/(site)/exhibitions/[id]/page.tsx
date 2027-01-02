import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { ExternalLink } from "lucide-react";
import { Link } from "@/i18n/routing";
import { getCurrentUser } from "@/lib/auth";
import { categoryBySlug } from "@/lib/repo";
import { exhibitionAccess, getExhibition } from "@/lib/repo";
import { pageMeta } from "@/lib/seo";
import { tr } from "@/lib/utils";
import { ExhibitionLock, SampleBadge, scheduleText } from "@/components/exhibitions/ExhibitionParts";
import { ready } from "@/lib/demo/store";

export async function generateMetadata({ params }: { params: Promise<{ locale: string; id: string }> }) {
  await ready();
  const { locale, id } = await params;
  const t = await getTranslations({ locale, namespace: "exhibitions" });
  return pageMeta({ locale, path: `/exhibitions/${id}`, title: `${t("title")} | NEXORA`, description: t("desc"), noindex: true });
}

export default async function ExhibitionDetail({ params }: { params: Promise<{ locale: string; id: string }> }) {
  await ready();
  const { locale, id } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("exhibitions");
  const tc = await getTranslations("common");
  const access = exhibitionAccess(await getCurrentUser());
  if (access !== "ok") {
    return <div className="bg-surface py-12"><div className="container"><ExhibitionLock access={access} next={`/exhibitions/${id}`} /></div></div>;
  }
  const e = getExhibition(id);
  if (!e) notFound();
  const row = (label: string, value: React.ReactNode) => (
    <div className="grid gap-1 border-b border-line py-3 sm:grid-cols-[140px_1fr]"><dt className="text-sm text-ink-subtle">{label}</dt><dd className="text-[15px] text-ink">{value || <span className="text-ink-subtle">{tc("unknown")}</span>}</dd></div>
  );
  return (
    <div className="bg-surface pb-20">
      <div className="border-b border-line bg-white">
        <div className="container py-10">
          <Link href="/exhibitions" className="text-sm text-primary">← {t("back")}</Link>
          <div className="mt-4 flex flex-wrap items-center gap-2"><p className="eyebrow">{t("eyebrow")}</p>{e.isDemo && <SampleBadge label={t("sample")} />}</div>
          <h1 className="mt-2 text-[26px] font-extrabold md:text-[34px]">{tr(e.name, locale)}</h1>
          <p className="mt-1 text-ink-muted">{locale === "zh" ? e.name.ko : e.name.zh}</p>
        </div>
      </div>
      <div className="container grid gap-6 py-8 lg:grid-cols-[1fr_320px]">
        <div className="card p-6">
          {e.isDemo && <p className="mb-4 rounded-lg bg-gold-soft px-4 py-3 text-sm text-gold-dark" data-testid="sample-note">{t("sampleNote")}</p>}
          <dl>
            {row(t("schedule"), <>{scheduleText(e, locale, t("scheduleTbd"))}{e.scheduleNote && <span className="mt-1 block text-sm text-ink-muted">{tr(e.scheduleNote, locale)}</span>}</>)}
            {row(t("city"), tr(e.city, locale))}
            {row(t("venue"), tr(e.venue, locale))}
            {row(t("industries"), e.industries.map((s) => tr(categoryBySlug(s)?.name, locale)).filter(Boolean).join(", "))}
            {row(t("organizer"), e.organizer)}
            {row(t("website"), e.website && <a href={e.website} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-primary underline">{e.website.replace(/^https?:\/\//, "")}<ExternalLink className="h-3.5 w-3.5" aria-hidden /></a>)}
          </dl>
          {e.guide && <section className="mt-6"><h2 className="mb-2 text-lg font-bold">{t("guide")}</h2><p className="whitespace-pre-line leading-7 text-ink">{tr(e.guide, locale)}</p></section>}
        </div>
        <aside className="card h-fit p-6">
          <p className="text-sm leading-6 text-ink-muted">{t("desc")}</p>
          <Link href={`/consultation?service=expo&q=${encodeURIComponent(tr(e.name, locale))}`} className="btn-gold mt-4 w-full">{t("consult")}</Link>
        </aside>
      </div>
    </div>
  );
}
