import { getLocale, getTranslations } from "next-intl/server";
import { MapPin } from "lucide-react";
import { Link } from "@/i18n/routing";
import type { Company } from "@/lib/types";
import { REGIONS } from "@/lib/demo/reference";
import { categoryBySlug } from "@/lib/repo";
import { tr } from "@/lib/utils";
import { DemoBadge, VerificationBadge } from "./Badges";
import { FavoriteButton } from "./FavoriteButton";

export async function CompanyCard({ c, favorited = false }: { c: Company; favorited?: boolean }) {
  const locale = await getLocale();
  const t = await getTranslations("company");
  const tc = await getTranslations("common");
  const region = REGIONS.find((r) => r.code === c.regionCode);
  const cat = categoryBySlug(c.categorySlug);
  const primaryName = locale === "zh" ? c.nameZh : c.nameKo;
  const secondaryName = locale === "zh" ? c.nameEn : c.nameZh;
  return (
    <article className="card flex h-full flex-col p-5 transition-shadow hover:shadow-lift">
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <VerificationBadge status={c.verification} />
        <span className="rounded-full bg-primary-soft px-2.5 py-0.5 text-xs font-semibold text-primary">{t(`type.${c.type}`)}</span>
        {c.isDemo && <DemoBadge />}
      </div>
      <h3 className="text-[17px] font-bold leading-snug">
        <Link href={`/companies/${c.slug}`} className="hover:text-primary">{primaryName}</Link>
      </h3>
      <p className="mt-0.5 text-sm text-ink-subtle">{secondaryName}</p>
      <dl className="mt-4 grid gap-1.5 text-sm">
        <div className="flex gap-2"><dt className="w-16 shrink-0 text-ink-subtle">{t("location")}</dt><dd className="flex items-center gap-1 text-ink"><MapPin className="h-3.5 w-3.5 text-gold-dark" aria-hidden />{tr(region?.name, locale)}{c.city ? ` · ${tr(c.city, locale)}` : ""}</dd></div>
        <div className="flex gap-2"><dt className="w-16 shrink-0 text-ink-subtle">{t("industry")}</dt><dd>{tr(cat?.name, locale)}</dd></div>
        <div className="flex gap-2"><dt className="w-16 shrink-0 text-ink-subtle">{t("mainProducts")}</dt><dd className="line-clamp-1">{c.products.map((p) => tr(p, locale)).join(", ") || tc("unknown")}</dd></div>
      </dl>
      <div className="mt-3 flex flex-wrap gap-1.5 text-xs">
        {c.oem && <span className="rounded bg-surface px-2 py-0.5 font-semibold text-navy">OEM</span>}
        {c.odm && <span className="rounded bg-surface px-2 py-0.5 font-semibold text-navy">ODM</span>}
        {c.moq !== null && <span className="rounded bg-surface px-2 py-0.5 text-ink-muted">MOQ {c.moq.toLocaleString()}{c.moqUnit ? tr(c.moqUnit, locale) : ""}</span>}
      </div>
      <div className="mt-auto flex gap-2 pt-5">
        <Link href={`/companies/${c.slug}`} className="btn-navy btn-sm flex-1">{tc("viewDetail")}</Link>
        <Link href={`/consultation?service=company-investigation&company=${c.slug}`} className="btn-outline btn-sm flex-1">{tc("consult")}</Link>
        <FavoriteButton slug={c.slug} initial={favorited} compact />
      </div>
    </article>
  );
}
