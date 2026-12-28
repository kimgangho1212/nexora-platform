import { getLocale, getTranslations } from "next-intl/server";
import { ArrowRight, BadgeCheck, Building, ChevronRight, ClipboardList, FileCheck2, MapPin, MessageSquareText, SearchCheck } from "lucide-react";
import { Link } from "@/i18n/routing";
import { Icon } from "@/components/Icon";
import { EDU_AREAS, EDU_FIELDS, REGIONS } from "@/lib/demo/reference";
import type { Category, Company } from "@/lib/types";
import { cn, tr } from "@/lib/utils";

export type Section = "factories" | "wholesale" | "companies";

const EYEBROW: Record<Section, string> = { factories: "Factory", wholesale: "Wholesale", companies: "Company" };

/** Dark charcoal + gold banner at the top of a category page (/companies?category=…, /wholesale?category=…). */
export async function CategoryHero({ cat, section, basePath, companies }: { cat: Category; section: Section; basePath: string; companies: Company[] }) {
  const t = await getTranslations("categoryPage");
  const locale = await getLocale();
  const name = tr(cat.name, locale);
  // Education chips jump to a subject field; other categories search the key item.
  const chips = cat.slug === "education"
    ? EDU_FIELDS.slice(0, 6).map((f) => ({ label: tr(f.name, locale), href: `${basePath}?category=${cat.slug}&field=${f.code}` }))
    : tr(cat.keywords, locale).split(/[,，]/).map((k) => k.trim()).filter(Boolean)
        .map((k) => ({ label: k, href: `${basePath}?category=${cat.slug}&q=${encodeURIComponent(k)}` }));
  const verified = companies.filter((c) => c.verification !== "unverified").length;
  const regionCount = new Map<string, number>();
  for (const c of companies) regionCount.set(c.regionCode, (regionCount.get(c.regionCode) ?? 0) + 1);
  const topRegions = [...regionCount.entries()].sort((a, b) => b[1] - a[1]).slice(0, 2)
    .map(([code]) => tr(REGIONS.find((r) => r.code === code)?.name, locale)).filter(Boolean);
  const isProduct = (cat.group ?? "product") === "product";
  const other = section === "wholesale" ? { href: `/companies?category=${cat.slug}`, label: t("seeFactories") } : { href: `/wholesale?category=${cat.slug}`, label: t("seeWholesale") };

  const stats = [
    { icon: Building, label: t("statCompanies"), value: companies.length ? t("count", { n: companies.length }) : t("preparing") },
    { icon: BadgeCheck, label: t("statVerified"), value: verified ? t("count", { n: verified }) : "—" },
    { icon: MapPin, label: t("statRegions"), value: topRegions.length ? topRegions.join(" · ") : "—" },
  ];

  return (
    <section className="relative overflow-hidden bg-navy-900 text-white" data-testid="category-hero">
      <span aria-hidden className="svc-grid absolute inset-0 bg-[radial-gradient(rgb(255_255_255/0.07)_1px,transparent_1px)] [background-size:18px_18px] [mask-image:linear-gradient(100deg,black_10%,transparent_70%)]" />
      <span aria-hidden className="svc-glow absolute -right-24 -top-32 h-[420px] w-[420px] rounded-full bg-gold/15 blur-3xl" />
      <span aria-hidden className="svc-sweep absolute inset-0 bg-[linear-gradient(115deg,transparent_40%,rgb(var(--c-gold)/0.06)_50%,transparent_60%)] bg-[length:250%_100%]" />

      <div className="container relative grid items-center gap-10 py-10 md:py-14 lg:grid-cols-[1fr_340px]">
        <div>
          <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1 text-[13px] text-white/50">
            <Link href="/" className="hover:text-white">{t("home")}</Link>
            <ChevronRight className="h-3.5 w-3.5" aria-hidden />
            <Link href={basePath} className="hover:text-white">{t(section)}</Link>
            <ChevronRight className="h-3.5 w-3.5" aria-hidden />
            <span className="text-white/80" aria-current="page">{name}</span>
          </nav>

          <p className="mt-6 flex items-center gap-3 text-xs font-semibold uppercase tracking-[0.25em] text-gold">
            <span className="h-px w-8 bg-gold" aria-hidden />{EYEBROW[section]} · Category
          </p>
          <h1 className="mt-3 text-[30px] font-extrabold leading-tight text-white md:text-[44px]">
            {name}
            {section !== "companies" && <span className="ml-3 align-middle text-[18px] font-semibold text-white/45 md:text-[22px]">{t(section)}</span>}
          </h1>
          {cat.desc && <p className="mt-4 max-w-2xl text-[15px] leading-7 text-white/70 md:text-base">{tr(cat.desc, locale)}</p>}

          {chips.length > 0 && (
            <ul className="mt-6 flex flex-wrap gap-2" aria-label={t("keywords")}>
              {chips.map(({ label: k, href }) => (
                <li key={k}>
                  <Link href={href} className="inline-flex min-h-[34px] items-center rounded-full border border-white/15 bg-white/[0.04] px-3.5 text-[13px] text-white/80 transition-colors hover:border-gold/60 hover:text-gold">
                    #{k}
                  </Link>
                </li>
              ))}
            </ul>
          )}

          <div className="mt-8 flex flex-wrap gap-3">
            <Link href={`/consultation?service=custom-discovery&category=${cat.slug}`} className="btn-gold">
              {t("ctaRequest")}<ArrowRight className="h-4 w-4" aria-hidden />
            </Link>
            {isProduct && section !== "companies" && (
              <Link href={other.href} className="btn border border-white/25 text-white hover:border-gold hover:text-gold">{other.label}</Link>
            )}
          </div>
        </div>

        {/* Orbit badge with the category icon, echoing the ring in the NEXORA logo. */}
        <div className="hidden lg:block" aria-hidden>
          <div className="relative mx-auto grid aspect-square w-[300px] place-items-center">
            <span className="absolute inset-0 rounded-full border border-white/10" />
            <span className="absolute inset-6 animate-[spin_40s_linear_infinite] rounded-full border border-dashed border-gold/30 motion-reduce:animate-none" />
            <span className="absolute inset-[22%] rounded-full bg-gradient-to-br from-white/10 to-transparent ring-1 ring-gold/40" />
            <span className="absolute left-1/2 top-6 h-2.5 w-2.5 -translate-x-1/2 rounded-full bg-gold shadow-[0_0_16px_rgb(var(--c-gold))]" />
            <Icon name={cat.icon} className="relative h-24 w-24 text-gold [stroke-width:1.1]" />
          </div>
        </div>
      </div>

      <div className="relative border-t border-white/10 bg-black/20">
        <dl className="container grid grid-cols-3 divide-x divide-white/10">
          {stats.map((s) => (
            <div key={s.label} className="flex flex-col gap-1 px-3 py-4 first:pl-0 md:flex-row md:items-center md:gap-3 md:px-6">
              <s.icon className="hidden h-5 w-5 text-gold md:block" aria-hidden />
              <dt className="text-[12px] text-white/50 md:order-2 md:hidden">{s.label}</dt>
              <div className="md:order-1">
                <dd className="text-[15px] font-bold text-white md:text-lg">{s.value}</dd>
                <p className="hidden text-xs text-white/50 md:block">{s.label}</p>
              </div>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}

/** Horizontal row of category chips, so visitors can hop between categories without the dropdown. */
export async function CategoryStrip({ cats, current, basePath }: { cats: Category[]; current?: string; basePath: string }) {
  const t = await getTranslations("categoryPage");
  const locale = await getLocale();
  const chip = (on: boolean) => cn(
    "flex min-h-[40px] shrink-0 items-center gap-2 whitespace-nowrap rounded-full border px-4 text-[13.5px] font-medium transition-colors",
    on ? "border-navy-900 bg-navy-900 text-white" : "border-line bg-white text-ink hover:border-gold hover:text-gold-dark",
  );
  return (
    <nav aria-label={t("browse")} className="border-b border-line bg-white">
      <ul className="container flex gap-2 overflow-x-auto py-3 [scrollbar-width:thin]" data-testid="category-strip">
        <li><Link href={basePath} className={chip(!current)}>{t("all")}</Link></li>
        {cats.map((c) => (
          <li key={c.slug}>
            <Link href={`${basePath}?category=${c.slug}`} aria-current={current === c.slug ? "page" : undefined} className={chip(current === c.slug)}>
              <Icon name={c.icon} className={cn("h-4 w-4", current === c.slug ? "text-gold" : "text-gold-dark")} />{tr(c.name, locale)}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/** Empty category: explain the request service instead of showing a bare "no results". */
export async function CategoryEmpty({ cat }: { cat: Category }) {
  const t = await getTranslations("categoryPage");
  const locale = await getLocale();
  const name = tr(cat.name, locale);
  const steps = [
    { icon: MessageSquareText, title: t("step1Title"), desc: t("step1Desc") },
    { icon: SearchCheck, title: t("step2Title"), desc: t("step2Desc") },
    { icon: FileCheck2, title: t("step3Title"), desc: t("step3Desc") },
  ];
  return (
    <div className="card overflow-hidden" data-testid="category-empty">
      <div className="flex flex-col items-center px-6 pb-8 pt-12 text-center">
        <span className="grid h-16 w-16 place-items-center rounded-full border border-gold/40 bg-gold-soft text-gold-dark">
          <Icon name={cat.icon} className="h-7 w-7 [stroke-width:1.5]" />
        </span>
        <h2 className="mt-5 text-xl font-bold md:text-2xl">{t("emptyTitle", { name })}</h2>
        <p className="mt-3 max-w-lg text-[15px] leading-7 text-ink-muted">{t("emptyDesc")}</p>
      </div>
      <ol className="grid border-t border-line bg-surface md:grid-cols-3">
        {steps.map((s, i) => (
          <li key={s.title} className="flex gap-4 border-line p-6 md:border-r md:last:border-r-0 [&:not(:last-child)]:border-b md:[&:not(:last-child)]:border-b-0">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-navy-900 text-gold"><s.icon className="h-5 w-5" aria-hidden /></span>
            <div>
              <p className="font-mono text-xs tracking-widest text-gold-dark">STEP {String(i + 1).padStart(2, "0")}</p>
              <p className="mt-1 font-bold text-navy">{s.title}</p>
              <p className="mt-1 text-sm leading-6 text-ink-muted">{s.desc}</p>
            </div>
          </li>
        ))}
      </ol>
      <div className="flex flex-wrap items-center justify-center gap-3 border-t border-line px-6 py-6">
        <Link href={`/consultation?service=custom-discovery&category=${cat.slug}`} className="btn-navy">
          <ClipboardList className="h-4 w-4" aria-hidden />{t("ctaRequest")}
        </Link>
        <Link href="/support" className="btn-outline">{t("askSupport")}</Link>
      </div>
    </div>
  );
}

/** Education page: browse by subject field (IT, AI, …) and by teaching area, each with a company count. */
export async function EduBrowse({ basePath, slug, field, area, companies }: { basePath: string; slug: string; field?: string; area?: string; companies: Company[] }) {
  const t = await getTranslations("categoryPage");
  const locale = await getLocale();
  const href = (p: { field?: string; area?: string }) => {
    const n = new URLSearchParams({ category: slug });
    if (p.field) n.set("field", p.field);
    if (p.area) n.set("area", p.area);
    return `${basePath}?${n}`;
  };
  const count = (k: "eduField" | "eduArea", v: string) => companies.filter((c) => c[k] === v).length;
  const chip = (on: boolean) => cn(
    "flex min-h-[38px] shrink-0 items-center gap-2 whitespace-nowrap rounded-full border px-3.5 text-[13.5px] font-medium transition-colors",
    on ? "border-navy-900 bg-navy-900 text-white" : "border-line bg-white text-ink hover:border-gold hover:text-gold-dark",
  );
  const num = (n: number, on: boolean) => n > 0 && <span className={cn("text-xs", on ? "text-gold" : "text-ink-subtle")}>{n}</span>;
  const row = "grid gap-3 py-4 md:grid-cols-[96px_1fr] md:items-center";
  const head = "flex items-center gap-2 text-sm font-bold text-navy";
  return (
    <section className="border-b border-line bg-white" data-testid="edu-browse">
      <div className="container divide-y divide-line">
        <div className={row}>
          <p className={head}><span className="h-4 w-1 rounded bg-gold" aria-hidden />{t("byField")}</p>
          <ul className="-mx-4 flex gap-2 overflow-x-auto px-4 [scrollbar-width:none] md:mx-0 md:flex-wrap md:overflow-visible md:px-0">
            <li><Link href={href({ area })} className={chip(!field)}>{t("all")}</Link></li>
            {EDU_FIELDS.map((f) => (
              <li key={f.code}>
                <Link href={href({ field: f.code, area })} aria-current={field === f.code ? "true" : undefined} className={chip(field === f.code)}>
                  <Icon name={f.icon} className={cn("h-4 w-4", field === f.code ? "text-gold" : "text-gold-dark")} />{tr(f.name, locale)}{num(count("eduField", f.code), field === f.code)}
                </Link>
              </li>
            ))}
          </ul>
        </div>
        <div className={row}>
          <p className={head}><span className="h-4 w-1 rounded bg-gold" aria-hidden />{t("byArea")}</p>
          <ul className="-mx-4 flex gap-2 overflow-x-auto px-4 [scrollbar-width:none] md:mx-0 md:flex-wrap md:overflow-visible md:px-0">
            <li><Link href={href({ field })} className={chip(!area)}>{t("all")}</Link></li>
            {EDU_AREAS.map((a) => (
              <li key={a.code}>
                <Link href={href({ field, area: a.code })} aria-current={area === a.code ? "true" : undefined} className={chip(area === a.code)}>
                  <MapPin className={cn("h-3.5 w-3.5", area === a.code ? "text-gold" : "text-gold-dark")} aria-hidden />{tr(a.name, locale)}{num(count("eduArea", a.code), area === a.code)}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
