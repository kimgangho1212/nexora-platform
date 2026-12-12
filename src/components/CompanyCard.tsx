import { getLocale, getTranslations } from "next-intl/server";
import { MapPin } from "lucide-react";
import { Link } from "@/i18n/routing";
import type { Category, Company } from "@/lib/types";
import { REGIONS } from "@/lib/demo/reference";
import { categoryBySlug } from "@/lib/repo";
import { cn, tr } from "@/lib/utils";
import { DemoBadge, VerificationBadge } from "./Badges";
import { FavoriteButton } from "./FavoriteButton";
import { Icon } from "./Icon";

/** First Chinese character of the company name (without the demo suffix), used when no logo is uploaded. */
function monogram(c: Company) {
  const zh = c.nameZh.replace(/（演示）$/, "").trim();
  return (zh || c.nameKo || c.nameEn || "N").slice(0, 1).toUpperCase();
}

/**
 * Square company mark: the uploaded logo on white, or a generated monogram
 * (first Chinese character, gold on charcoal) with the industry icon.
 */
export function CompanyThumb({ c, cat, size = "md", className }: { c: Company; cat?: Category; size?: "md" | "lg"; className?: string }) {
  const box = size === "lg" ? "h-24 w-24 rounded-2xl" : "h-16 w-16 rounded-xl";
  if (c.logo) {
    return (
      <span className={cn("grid shrink-0 place-items-center overflow-hidden border border-line bg-white", box, className)} data-testid="company-logo">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={c.logo} alt="" loading="lazy" className="h-full w-full object-contain p-2" />
      </span>
    );
  }
  return (
    <span
      aria-hidden
      data-testid="company-monogram"
      className={cn("relative grid shrink-0 place-items-center overflow-hidden bg-[linear-gradient(140deg,rgb(var(--c-navy-700)),rgb(var(--c-navy-900)))] ring-1 ring-inset ring-gold/35", box, className)}
    >
      <span className="absolute inset-0 bg-[radial-gradient(circle_at_30%_20%,rgb(var(--c-gold)/0.28),transparent_60%)]" />
      <span className={cn("relative font-serif font-bold leading-none text-gold", size === "lg" ? "text-[40px]" : "text-[28px]")}>{monogram(c)}</span>
      {cat && (
        <span className={cn("absolute bottom-1 right-1 grid place-items-center rounded-md bg-gold/90 text-navy-900", size === "lg" ? "h-6 w-6" : "h-[18px] w-[18px]")}>
          <Icon name={cat.icon} className={size === "lg" ? "h-3.5 w-3.5" : "h-3 w-3"} strokeWidth={2.2} />
        </span>
      )}
    </span>
  );
}

const MAX_TAGS = 3;

export async function CompanyCard({ c, favorited = false, view = "grid" }: { c: Company; favorited?: boolean; view?: "grid" | "list" }) {
  const locale = await getLocale();
  const t = await getTranslations("company");
  const tc = await getTranslations("common");
  const region = REGIONS.find((r) => r.code === c.regionCode);
  const cat = categoryBySlug(c.categorySlug);
  const primaryName = locale === "zh" ? c.nameZh : c.nameKo;
  const secondaryName = locale === "zh" ? c.nameEn : c.nameZh;
  const href = `/companies/${c.slug}`;
  const place = `${tr(region?.name, locale)}${c.city ? ` · ${tr(c.city, locale)}` : ""}`;
  const products = c.products.map((p) => tr(p, locale));
  const caps = [
    c.oem && "OEM",
    c.odm && "ODM",
    c.moq !== null && `MOQ ${c.moq.toLocaleString()}${c.moqUnit ? tr(c.moqUnit, locale) : ""}`,
  ].filter(Boolean) as string[];

  const tags = (
    <ul className="flex flex-wrap gap-1.5" aria-label={t("mainProducts")}>
      {products.length ? (
        <>
          {products.slice(0, MAX_TAGS).map((p) => (
            <li key={p} className="rounded-full border border-line bg-surface px-2.5 py-1 text-xs font-medium text-ink">{p}</li>
          ))}
          {products.length > MAX_TAGS && <li className="rounded-full px-1.5 py-1 text-xs font-semibold text-ink-subtle">+{products.length - MAX_TAGS}</li>}
        </>
      ) : (
        <li className="text-xs text-ink-subtle">{t("mainProducts")}: {tc("unknown")}</li>
      )}
    </ul>
  );

  const capRow = caps.length > 0 && (
    <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-semibold text-gold-dark">
      {caps.map((x, i) => (
        <span key={x} className="flex items-center gap-2">{i > 0 && <span className="h-1 w-1 rounded-full bg-gold/60" aria-hidden />}{x}</span>
      ))}
    </p>
  );

  const actions = (
    <>
      <Link href={href} className="btn-navy btn-sm flex-1">{tc("viewDetail")}</Link>
      <Link href={`/consultation?service=company-investigation&company=${c.slug}`} className="btn-outline btn-sm flex-1">{tc("consult")}</Link>
      <FavoriteButton slug={c.slug} initial={favorited} compact />
    </>
  );

  if (view === "list") {
    return (
      <article className="co-card group card relative flex flex-col gap-3 p-5 md:flex-row md:gap-5 md:items-center" data-testid="company-card" data-view="list">
        <CompanyThumb c={c} cat={cat} size="lg" className="co-thumb hidden md:grid" />
        <div className="flex items-start gap-4 md:hidden">
          <CompanyThumb c={c} cat={cat} className="co-thumb" />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-1.5"><VerificationBadge status={c.verification} />{c.isDemo && <DemoBadge />}</div>
            <h3 className="mt-1.5 text-[17px] font-bold leading-snug"><Link href={href} className="hover:text-gold-dark">{primaryName}</Link></h3>
          </div>
        </div>
        <div className="min-w-0 flex-1">
          <div className="hidden flex-wrap items-center gap-2 md:flex">
            <VerificationBadge status={c.verification} />
            <span className="rounded-full bg-primary-soft px-2.5 py-0.5 text-xs font-semibold text-primary">{t(`type.${c.type}`)}</span>
            {c.isDemo && <DemoBadge />}
          </div>
          <h3 className="mt-2 hidden text-lg font-bold leading-snug md:block"><Link href={href} className="hover:text-gold-dark">{primaryName}</Link></h3>
          <p className="text-sm text-ink-subtle md:mt-0.5">{secondaryName}</p>
          <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-ink-muted">
            <span className="flex items-center gap-1"><MapPin className="h-3.5 w-3.5 text-gold-dark" aria-hidden />{place}</span>
            {cat && <span className="flex items-center gap-1"><Icon name={cat.icon} className="h-3.5 w-3.5 text-gold-dark" />{tr(cat.name, locale)}</span>}
            <span className="md:hidden">{t(`type.${c.type}`)}</span>
          </p>
          <div className="mt-3">{tags}</div>
          {capRow && <div className="mt-2.5">{capRow}</div>}
        </div>
        <div className="flex gap-2 md:w-[260px] md:shrink-0">{actions}</div>
      </article>
    );
  }

  return (
    <article className="co-card group card relative flex h-full flex-col overflow-hidden" data-testid="company-card" data-view="grid">
      {/* charcoal cover with the industry icon */}
      <div className="relative h-24 overflow-hidden bg-[linear-gradient(120deg,rgb(var(--c-navy-900)),rgb(var(--c-navy-700)))]">
        <span aria-hidden className="absolute inset-0 bg-[radial-gradient(rgb(255_255_255/0.08)_1px,transparent_1px)] [background-size:14px_14px] [mask-image:linear-gradient(90deg,black,transparent_80%)]" />
        <span aria-hidden className="co-glow absolute -right-10 -top-16 h-44 w-44 rounded-full bg-gold/20 blur-2xl" />
        {cat && <Icon name={cat.icon} className="co-icon absolute -bottom-4 right-3 h-24 w-24 text-gold/20" strokeWidth={1.25} />}
        <div className="relative flex items-start justify-between gap-2 p-4">
          {cat ? (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-1 text-[11px] font-semibold text-white/85 ring-1 ring-inset ring-white/15 backdrop-blur-sm">
              <Icon name={cat.icon} className="h-3.5 w-3.5 text-gold" />{tr(cat.name, locale)}
            </span>
          ) : <span />}
          {c.isDemo && <DemoBadge className="bg-gold-soft/95" />}
        </div>
      </div>

      <div className="flex flex-1 flex-col px-5 pb-5">
        <div className="relative -mt-8 flex items-end justify-between gap-3">
          <CompanyThumb c={c} cat={cat} className="co-thumb shadow-card ring-4 ring-white" />
          <div className="flex flex-wrap justify-end gap-1.5 pb-1">
            <VerificationBadge status={c.verification} />
            <span className="rounded-full bg-primary-soft px-2.5 py-0.5 text-xs font-semibold text-primary">{t(`type.${c.type}`)}</span>
          </div>
        </div>

        <h3 className="mt-3 text-[17px] font-bold leading-snug">
          <Link href={href} className="after:absolute after:inset-0 after:content-[''] hover:text-gold-dark">{primaryName}</Link>
        </h3>
        <p className="mt-0.5 line-clamp-1 text-sm text-ink-subtle">{secondaryName}</p>
        <p className="mt-2.5 flex items-center gap-1 text-sm text-ink-muted"><MapPin className="h-3.5 w-3.5 shrink-0 text-gold-dark" aria-hidden /><span className="truncate">{t("location")} · {place}</span></p>

        <div className="mt-4">{tags}</div>
        {capRow && <div className="mt-3 border-t border-dashed border-line pt-3">{capRow}</div>}

        <div className="relative z-10 mt-auto flex gap-2 pt-5">{actions}</div>
      </div>
    </article>
  );
}
