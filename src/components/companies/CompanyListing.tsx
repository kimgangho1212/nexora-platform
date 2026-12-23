import { getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { LayoutGrid, List, RotateCcw, SearchX } from "lucide-react";
import { cn } from "@/lib/utils";
import { Link } from "@/i18n/routing";
import { CompanyCard } from "@/components/CompanyCard";
import { SearchControls, SortSelect } from "@/components/companies/SearchControls";
import { EDU_AREAS, EDU_FIELDS, REGIONS } from "@/lib/demo/reference";
import { categories, categoryBySlug, searchCompanies, type CompanyQuery } from "@/lib/repo";
import { CategoryEmpty, CategoryHero, CategoryStrip, EduBrowse, type Section } from "./CategoryHero";
import { getCurrentUser } from "@/lib/auth";

type SP = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";


/** Company search page body, shared by /companies and /wholesale (wholesale fixes the company type). */
export async function CompanyListing({ sp, basePath, section, eyebrow, title, desc, fixedType, excludeType, notice, top }: { sp: SP; basePath: string; section: Exclude<Section, "companies">; eyebrow: string; title: string; desc: string; fixedType?: CompanyQuery["companyType"]; excludeType?: CompanyQuery["excludeType"]; notice?: React.ReactNode; top?: React.ReactNode }) {
  const t = await getTranslations("company");
  const tc = await getTranslations("common");
  const user = await getCurrentUser();
  const query: CompanyQuery = {
    q: one(sp.q),
    type: (one(sp.type) || "all") as CompanyQuery["type"],
    region: one(sp.region),
    category: one(sp.category),
    field: one(sp.field),
    area: one(sp.area),
    companyType: fixedType || (one(sp.companyType) as CompanyQuery["companyType"]),
    oem: one(sp.oem) === "1",
    odm: one(sp.odm) === "1",
    exportable: one(sp.exportable) === "1",
    maxMoq: Number(one(sp.maxMoq)) || undefined,
    verification: one(sp.verification) as CompanyQuery["verification"],
    excludeType,
    sort: (one(sp.sort) || "relevance") as CompanyQuery["sort"],
    page: Number(one(sp.page)) || 1,
  };
  const res = searchCompanies(query);
  const cat = query.category ? categoryBySlug(query.category) : undefined;
  const group = cat?.group ?? "product";
  // Service categories (logistics, education) are not factories: label them as plain company search.
  const crumb: Section = cat && group === "service" ? "companies" : section;
  const stripCats = categories().filter((c) => (c.group ?? "product") === group && c.slug !== "other");
  const mode = cat?.slug === "education" ? "education" : cat && group === "service" ? "service" : "default";
  const inCategory = cat ? searchCompanies({ category: cat.slug, companyType: fixedType, excludeType, pageSize: 10_000 }).items : [];
  const view = one(sp.view) === "list" ? "list" : "grid";
  const hasFilters = Object.entries(sp).some(([k, v]) => !["sort", "page", "view", "category"].includes(k) && typeof v === "string" && v);
  const viewHref = (v: "grid" | "list") => {
    const n = new URLSearchParams();
    for (const [k, val] of Object.entries(sp)) if (typeof val === "string" && val && k !== "view") n.set(k, val);
    if (v === "list") n.set("view", "list");
    const qs = n.toString();
    return qs ? `${basePath}?${qs}` : basePath;
  };
  const resetHref = cat ? `${basePath}?category=${cat.slug}${view === "list" ? "&view=list" : ""}` : `${basePath}${view === "list" ? "?view=list" : ""}`;
  const pageHref = (p: number) => {
    const n = new URLSearchParams();
    for (const [k, v] of Object.entries(sp)) if (typeof v === "string" && v) n.set(k, v);
    n.set("page", String(p));
    return `${basePath}?${n}`;
  };

  return (
    <div className="bg-surface pb-16">
      {cat ? (
        <CategoryHero cat={cat} section={crumb} basePath={basePath} companies={inCategory} />
      ) : (
        <div className="border-b border-line bg-white">
          <div className="container py-10">
            <p className="eyebrow mb-2">{eyebrow}</p>
            <h1 className="text-[28px] font-extrabold md:text-[36px]">{title}</h1>
            <p className="mt-2 text-ink-muted">{desc}</p>
            {notice}
          </div>
        </div>
      )}
      <CategoryStrip cats={stripCats} current={cat?.slug} basePath={basePath} />
      {mode === "education" && cat && <EduBrowse basePath={basePath} slug={cat.slug} field={query.field} area={query.area} companies={inCategory} />}
      <div className="container grid gap-8 py-8 lg:grid-cols-[300px_1fr]">
        <aside aria-label={t("filters")}>
          <Suspense><SearchControls regions={REGIONS} categories={categories()} companyTypes={fixedType ? [] : excludeType ? (["manufacturer", "trading", "wholesale"] as const).filter((x) => x !== excludeType) : undefined} mode={mode} eduFields={EDU_FIELDS} eduAreas={EDU_AREAS} /></Suspense>
        </aside>
        <section aria-live="polite">
          {top}
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm font-semibold text-navy" data-testid="result-count">{t("resultCount", { count: res.total })}</p>
            <div className="flex items-center gap-3">
              <Suspense><SortSelect /></Suspense>
              <div className="flex rounded-lg border border-line bg-white p-1" role="group" aria-label="View">
                {(["grid", "list"] as const).map((v) => {
                  const Ico = v === "grid" ? LayoutGrid : List;
                  const label = t(v === "grid" ? "viewGrid" : "viewList");
                  return (
                    <Link key={v} href={viewHref(v)} scroll={false} aria-label={label} title={label} aria-current={view === v ? "true" : undefined} data-testid={`view-${v}`}
                      className={cn("grid h-8 w-8 place-items-center rounded-md transition-colors", view === v ? "bg-navy text-gold" : "text-ink-subtle hover:text-navy")}>
                      <Ico className="h-4 w-4" aria-hidden />
                    </Link>
                  );
                })}
              </div>
            </div>
          </div>
          {res.items.length === 0 && cat && inCategory.length === 0 ? (
            <CategoryEmpty cat={cat} />
          ) : res.items.length === 0 ? (
            <div className="card relative flex flex-col items-center overflow-hidden px-6 py-16 text-center" data-testid="company-empty">
              <span aria-hidden className="absolute inset-x-0 top-0 h-28 bg-[radial-gradient(ellipse_at_top,rgb(var(--c-gold)/0.18),transparent_70%)]" />
              <span className="relative grid h-16 w-16 place-items-center rounded-2xl bg-navy-900 ring-1 ring-inset ring-gold/40">
                <SearchX className="h-8 w-8 text-gold" aria-hidden />
              </span>
              <h2 className="relative mt-5 text-xl font-bold">{t("emptyTitle")}</h2>
              <p className="relative mt-2 max-w-md text-ink-muted">{hasFilters ? t("emptyFilteredDesc") : t("emptyDesc")}</p>
              <div className="relative mt-6 flex flex-wrap justify-center gap-2">
                {hasFilters && <Link href={resetHref} className="btn-outline"><RotateCcw className="h-4 w-4" aria-hidden />{t("resetFilters")}</Link>}
                <Link href={`/consultation?service=custom-discovery${query.q ? `&q=${encodeURIComponent(query.q)}` : ""}`} className="btn-navy">{t("emptyCta")}</Link>
              </div>
            </div>
          ) : (
            <>
              <div className={view === "list" ? "grid gap-4" : "grid gap-5 md:grid-cols-2 xl:grid-cols-3"} data-testid="company-results">
                {res.items.map((c) => <CompanyCard key={c.slug} c={c} view={view} favorited={!!user?.favorites.includes(c.slug)} />)}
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
