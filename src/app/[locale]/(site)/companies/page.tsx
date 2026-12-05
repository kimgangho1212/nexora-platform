import { getTranslations, setRequestLocale } from "next-intl/server";
import { Suspense } from "react";
import { SearchX } from "lucide-react";
import { Link } from "@/i18n/routing";
import { CompanyCard } from "@/components/CompanyCard";
import { AdBannerSlot } from "@/components/site/SiteBlocks";
import { SearchControls, SortSelect } from "@/components/companies/SearchControls";
import { CATEGORIES, REGIONS } from "@/lib/demo/reference";
import { searchCompanies, type CompanyQuery } from "@/lib/repo";
import { getCurrentUser } from "@/lib/auth";
import { pageMeta } from "@/lib/seo";

type SP = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

export async function generateMetadata({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<SP> }) {
  const { locale } = await params;
  const sp = await searchParams;
  const t = await getTranslations({ locale, namespace: "company" });
  const filtered = Object.keys(sp).length > 0; // filter combinations are not indexed
  return pageMeta({ locale, path: "/companies", title: `${t("listTitle")} | NEXORA`, description: t("listDesc"), noindex: filtered });
}

export default async function CompaniesPage({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<SP> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const sp = await searchParams;
  const t = await getTranslations("company");
  const tc = await getTranslations("common");
  const user = await getCurrentUser();
  const query: CompanyQuery = {
    q: one(sp.q),
    type: (one(sp.type) || "all") as CompanyQuery["type"],
    region: one(sp.region),
    category: one(sp.category),
    companyType: one(sp.companyType) as CompanyQuery["companyType"],
    oem: one(sp.oem) === "1",
    odm: one(sp.odm) === "1",
    exportable: one(sp.exportable) === "1",
    maxMoq: Number(one(sp.maxMoq)) || undefined,
    verification: one(sp.verification) as CompanyQuery["verification"],
    sort: (one(sp.sort) || "relevance") as CompanyQuery["sort"],
    page: Number(one(sp.page)) || 1,
  };
  const res = searchCompanies(query);
  const pageHref = (p: number) => {
    const n = new URLSearchParams();
    for (const [k, v] of Object.entries(sp)) if (typeof v === "string" && v) n.set(k, v);
    n.set("page", String(p));
    return `/companies?${n}`;
  };

  return (
    <div className="bg-surface pb-16">
      <div className="border-b border-line bg-white">
        <div className="container py-10">
          <p className="eyebrow mb-2">Company Search</p>
          <h1 className="text-[28px] font-extrabold md:text-[36px]">{t("listTitle")}</h1>
          <p className="mt-2 text-ink-muted">{t("listDesc")}</p>
        </div>
      </div>
      <div className="container grid gap-8 py-8 lg:grid-cols-[300px_1fr]">
        <aside aria-label={t("filters")}>
          <Suspense><SearchControls regions={REGIONS} categories={CATEGORIES} /></Suspense>
        </aside>
        <section aria-live="polite">
          <AdBannerSlot placement="companies_top" locale={locale} className="mb-6" />
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm font-semibold text-navy" data-testid="result-count">{t("resultCount", { count: res.total })}</p>
            <Suspense><SortSelect /></Suspense>
          </div>
          {res.items.length === 0 ? (
            <div className="card flex flex-col items-center px-6 py-16 text-center">
              <SearchX className="h-10 w-10 text-gold" aria-hidden />
              <h2 className="mt-4 text-xl font-bold">{t("emptyTitle")}</h2>
              <p className="mt-2 text-ink-muted">{t("emptyDesc")}</p>
              <Link href={`/consultation?service=custom-discovery${query.q ? `&q=${encodeURIComponent(query.q)}` : ""}`} className="btn-navy mt-6">{t("emptyCta")}</Link>
            </div>
          ) : (
            <>
              <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
                {res.items.map((c) => <CompanyCard key={c.slug} c={c} favorited={!!user?.favorites.includes(c.slug)} />)}
              </div>
              {res.totalPages > 1 && (
                <nav aria-label="Pagination" className="mt-10 flex items-center justify-center gap-3">
                  {res.page > 1 ? <Link className="btn-outline btn-sm" href={pageHref(res.page - 1)}>{tc("prev")}</Link> : <span className="btn-outline btn-sm opacity-40">{tc("prev")}</span>}
                  <span className="text-sm text-ink-muted">{tc("page", { page: res.page, total: res.totalPages })}</span>
                  {res.page < res.totalPages ? <Link className="btn-outline btn-sm" href={pageHref(res.page + 1)}>{tc("next")}</Link> : <span className="btn-outline btn-sm opacity-40">{tc("next")}</span>}
                </nav>
              )}
            </>
          )}
        </section>
      </div>
    </div>
  );
}
