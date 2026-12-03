import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/routing";
import { DemoBadge } from "@/components/Badges";
import { POST_CATEGORIES } from "@/lib/demo/content";
import { publishedPosts } from "@/lib/repo";
import { pageMeta } from "@/lib/seo";
import { formatDate, tr } from "@/lib/utils";

export async function generateMetadata({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<{ category?: string }> }) {
  const { locale } = await params;
  const sp = await searchParams;
  const t = await getTranslations({ locale, namespace: "insights" });
  return pageMeta({ locale, path: "/insights", title: `${t("title")} | NEXORA`, description: t("desc"), noindex: !!sp.category });
}

export default async function InsightsPage({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<{ category?: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const { category } = await searchParams;
  const t = await getTranslations("insights");
  const tc = await getTranslations("common");
  const tn = await getTranslations("nav");
  const posts = publishedPosts().filter((p) => !category || p.category === category);
  return (
    <div className="bg-surface pb-20">
      <div className="border-b border-line bg-white"><div className="container py-10"><p className="eyebrow mb-2">Insights</p><h1 className="text-[28px] font-extrabold md:text-[36px]">{t("title")}</h1><p className="mt-2 text-ink-muted">{t("desc")}</p></div></div>
      <div className="container py-8">
        <Link href="/exhibitions" className="card mb-6 flex flex-wrap items-center justify-between gap-3 border-gold/50 bg-gold-soft p-5 hover:shadow-lift">
          <span><span className="eyebrow">Trade Shows</span><span className="mt-1 block font-bold text-navy">{tn("exhibitions")}</span></span>
          <span className="text-sm font-semibold text-gold-dark">→</span>
        </Link>
        <div className="mb-8 flex flex-wrap gap-2">
          <Link href="/insights" className={`min-h-[40px] rounded-full border px-4 py-2 text-sm font-semibold ${!category ? "border-navy bg-navy text-white" : "border-line bg-white text-navy"}`}>{tc("all")}</Link>
          {POST_CATEGORIES.map((c) => (
            <Link key={c.slug} href={`/insights?category=${c.slug}`} className={`min-h-[40px] rounded-full border px-4 py-2 text-sm font-semibold ${category === c.slug ? "border-navy bg-navy text-white" : "border-line bg-white text-navy"}`}>{tr(c.name, locale)}</Link>
          ))}
        </div>
        {posts.length === 0 ? <p className="card p-8 text-center text-ink-muted">{t("empty")}</p> : (
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {posts.map((p) => (
              <Link key={p.slug} href={`/insights/${p.slug}`} className="card group flex flex-col p-6 hover:shadow-lift">
                <div className="flex items-center gap-2"><span className="eyebrow">{tr(POST_CATEGORIES.find((c) => c.slug === p.category)?.name, locale)}</span>{p.isDemo && <DemoBadge />}</div>
                <h2 className="mt-3 text-[17px] font-bold leading-snug group-hover:text-primary">{tr(p.title, locale)}</h2>
                <p className="mt-3 line-clamp-3 flex-1 text-sm leading-6 text-ink-muted">{tr(p.excerpt, locale)}</p>
                <p className="mt-4 text-xs text-ink-subtle">{formatDate(p.publishedAt, locale)}</p>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
