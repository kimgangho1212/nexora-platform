import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { AlertTriangle, ClipboardCheck, FileSearch, Flag, MessageSquareQuote, PenLine, PhoneForwarded, ImageOff } from "lucide-react";
import { Link } from "@/i18n/routing";
import { DemoBadge, VerificationBadge } from "@/components/Badges";
import { FavoriteButton } from "@/components/FavoriteButton";
import { CompanyCard, CompanyThumb } from "@/components/CompanyCard";
import { EDU_AREAS, EDU_FIELDS, REGIONS } from "@/lib/demo/reference";
import { categoryBySlug } from "@/lib/repo";
import { getCompany, similarCompanies } from "@/lib/repo";
import { getCurrentUser } from "@/lib/auth";
import { breadcrumbLd, JsonLd, pageMeta } from "@/lib/seo";
import { formatDate, tr } from "@/lib/utils";
import { ready } from "@/lib/demo/store";

export async function generateMetadata({ params }: { params: Promise<{ locale: string; slug: string }> }) {
  await ready();
  const { locale, slug } = await params;
  const c = getCompany(slug);
  if (!c) return {};
  const name = locale === "zh" ? c.nameZh : c.nameKo;
  return pageMeta({
    locale,
    path: `/companies/${slug}`,
    title: `${name} | ${locale === "zh" ? "NEXORA" : "넥소라 NEXORA"}`,
    description: tr(c.intro, locale).slice(0, 150),
    noindex: c.isDemo, // demo records must never be indexed
  });
}

export default async function CompanyDetail({ params }: { params: Promise<{ locale: string; slug: string }> }) {
  await ready();
  const { locale, slug } = await params;
  setRequestLocale(locale);
  const c = getCompany(slug);
  if (!c) notFound();
  const t = await getTranslations("company");
  const td = await getTranslations("company.detail");
  const tc = await getTranslations("common");
  const tn = await getTranslations("nav");
  const user = await getCurrentUser();
  const U = tc("unknown");
  const region = REGIONS.find((r) => r.code === c.regionCode);
  const cat = categoryBySlug(c.categorySlug);
  const isService = cat?.group === "service";
  const tp = await getTranslations("categoryPage");
  const yn = (v: boolean | null) => (v === null ? U : v ? tc("yes") : tc("no"));
  const val = (v: string | null | undefined) => (v ? v : <span className="text-ink-subtle">{U}</span>);
  const name = locale === "zh" ? c.nameZh : c.nameKo;

  const rows = (items: [string, React.ReactNode][]) => (
    <dl className="divide-y divide-line">
      {items.map(([k, v]) => (
        <div key={k} className="grid gap-1 py-3 sm:grid-cols-[180px_1fr]">
          <dt className="text-sm font-semibold text-ink-subtle">{k}</dt>
          <dd className="text-[15px] text-ink">{v}</dd>
        </div>
      ))}
    </dl>
  );

  const actions = [
    { href: `/consultation?service=company-investigation&company=${c.slug}`, label: td("requestInvestigation"), Icon: FileSearch },
    { href: `/consultation?service=factory-inspection&company=${c.slug}`, label: td("requestAudit"), Icon: ClipboardCheck },
    { href: `/consultation?service=china-sourcing&company=${c.slug}`, label: td("requestQuote"), Icon: MessageSquareQuote },
    { href: `/consultation?service=company-contact&company=${c.slug}`, label: td("requestContact"), Icon: PhoneForwarded },
    { href: `/consultation?service=info-correction&company=${c.slug}`, label: td("requestEdit"), Icon: PenLine },
    { href: `/consultation?service=info-report&company=${c.slug}`, label: td("report"), Icon: Flag },
  ];

  return (
    <div className="bg-surface pb-16">
      <JsonLd data={breadcrumbLd(locale, [{ name: tc("home"), path: "/" }, { name: tn("companies"), path: "/companies" }, { name, path: `/companies/${c.slug}` }])} />
      <div className="border-b border-line bg-white">
        <div className="container py-8">
          <nav aria-label="Breadcrumb" className="mb-4 text-sm text-ink-subtle">
            <Link href="/" className="hover:text-primary">{tc("home")}</Link> / <Link href="/companies" className="hover:text-primary">{tn("companies")}</Link>
          </nav>
          <div className="flex items-center gap-5">
            <CompanyThumb c={c} cat={cat} size="lg" className="hidden sm:grid" />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <CompanyThumb c={c} cat={cat} className="mr-1 sm:hidden" />
                <VerificationBadge status={c.verification} />
                <span className="rounded-full bg-primary-soft px-2.5 py-0.5 text-xs font-semibold text-primary">{t(`type.${c.type}`)}</span>
                {c.isDemo && <DemoBadge />}
              </div>
              <h1 className="mt-3 text-[26px] font-extrabold md:text-[34px]">{name}</h1>
              <p className="mt-1 text-ink-muted">{c.nameZh} · {c.nameEn}</p>
            </div>
          </div>
          {c.isDemo && (
            <p className="mt-4 flex items-start gap-2 rounded-lg bg-gold-soft px-4 py-3 text-sm text-gold-dark">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />{td("demoNotice")}
            </p>
          )}
          <div className="mt-6 flex flex-wrap gap-2">
            <FavoriteButton slug={c.slug} initial={!!user?.favorites.includes(c.slug)} />
            <Link href={`/consultation?service=company-investigation&company=${c.slug}`} className="btn-navy">{td("requestInvestigation")}</Link>
            <Link href={`/consultation?service=china-sourcing&company=${c.slug}`} className="btn-outline">{td("requestQuote")}</Link>
            <Link href={`/consultation?service=company-contact&company=${c.slug}`} className="btn-outline">{td("requestContact")}</Link>
          </div>
        </div>
      </div>

      <div className="container grid gap-6 py-8 lg:grid-cols-[1fr_320px]">
        <div className="grid gap-6">
          <section className="card p-6">
            <h2 className="mb-3 text-lg font-bold">{td("intro")}</h2>
            <p className="leading-8 text-ink-muted">{c.intro ? tr(c.intro, locale) : U}</p>
          </section>
          <section className="card p-6">
            <h2 className="mb-2 text-lg font-bold">{td("registration")}</h2>
            {rows([
              [td("nameKo"), c.nameKo],
              [td("nameZh"), c.nameZh],
              [td("nameEn"), val(c.nameEn)],
              [td("creditCode"), val(c.creditCode)],
              [td("established"), val(formatDate(c.establishedAt, locale))],
              [td("capital"), val(c.registeredCapital)],
              [td("legalRep"), val(c.legalRepresentative)],
              [t("location"), `${tr(region?.name, locale)}${c.city ? ` · ${tr(c.city, locale)}` : ""}`],
              [td("website"), c.website ? <a href={c.website} rel="nofollow noopener noreferrer" target="_blank" className="text-primary underline">{c.website}</a> : val(null)],
            ])}
          </section>
          <section className="card p-6">
            <h2 className="mb-2 text-lg font-bold">{td("production")}</h2>
            {rows([
              [t("industry"), tr(cat?.name, locale)],
              [t("companyType"), t(`type.${c.type}`)],
              [t("mainProducts"), c.products.length ? c.products.map((p) => tr(p, locale)).join(", ") : val(null)],
              [td("capacity"), val(c.capacity ? tr(c.capacity, locale) : null)],
              // Logistics and education companies don't make products: skip the manufacturing rows.
              ...(isService ? [] : [
                [td("moq"), c.moq !== null ? `${c.moq.toLocaleString()} ${c.moqUnit ? tr(c.moqUnit, locale) : ""}` : val(null)],
                [td("sample"), yn(c.sampleAvailable ?? null)],
                ["OEM", yn(c.oem)],
                ["ODM", yn(c.odm)],
                [t("exportable"), yn(c.exportable)],
                [td("exportExperience"), val(c.exportExperience ? tr(c.exportExperience, locale) : null)],
              ] as [string, React.ReactNode][]),
              ...(c.categorySlug === "education" ? [
                [tp("eduField"), val(tr(EDU_FIELDS.find((f) => f.code === c.eduField)?.name, locale) || null)],
                [tp("eduArea"), val(tr(EDU_AREAS.find((a) => a.code === c.eduArea)?.name, locale) || null)],
              ] as [string, React.ReactNode][] : []),
              [td("certifications"), c.certifications.length ? c.certifications.join(", ") : val(null)],
            ])}
            {([[td("photos"), c.photos], [td("productPhotos"), c.productPhotos ?? []]] as const).map(([label, list]) => (
              <div key={label}>
                <h3 className="mb-3 mt-6 text-sm font-semibold text-ink-subtle">{label}</h3>
                {list.length ? (
                  <ul className="grid grid-cols-2 gap-3 md:grid-cols-3">
                    {list.map((src, i) => (
                      <li key={src}><a href={src} target="_blank" rel="noopener" className="block overflow-hidden rounded-lg border border-line">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={src} alt={`${name} ${label} ${i + 1}`} loading="lazy" className="aspect-[4/3] w-full object-cover" />
                      </a></li>
                    ))}
                  </ul>
                ) : (
                  <div className="flex h-28 items-center justify-center gap-2 rounded-lg border border-dashed border-line text-sm text-ink-subtle"><ImageOff className="h-4 w-4" aria-hidden />{U}</div>
                )}
              </div>
            ))}
          </section>
          <section className="card p-6">
            <h2 className="mb-2 text-lg font-bold">{td("dataInfo")}</h2>
            {rows([
              [td("source"), c.source],
              [t("verification"), <VerificationBadge key="v" status={c.verification} />],
              [td("lastChecked"), val(formatDate(c.lastCheckedAt, locale))],
            ])}
            <p className="mt-4 text-xs leading-6 text-ink-subtle">{td("disclaimer")}</p>
          </section>
        </div>
        <aside className="grid content-start gap-4 lg:sticky lg:top-24">
          <div className="card p-5">
            <h2 className="mb-3 text-base font-bold">{td("actions")}</h2>
            <ul className="grid gap-1">
              {actions.map(({ href, label, Icon }) => (
                <li key={label}>
                  <Link href={href} className="flex min-h-[44px] items-center gap-3 rounded-lg px-3 text-[14.5px] font-semibold text-navy hover:bg-surface">
                    <Icon className="h-4 w-4 text-gold-dark" aria-hidden />{label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </aside>
      </div>
      {similarCompanies(c).length > 0 && (
        <div className="container">
          <h2 className="mb-5 text-xl font-bold">{td("similar")}</h2>
          <div className="grid gap-5 md:grid-cols-3">
            {similarCompanies(c).map((x) => <CompanyCard key={x.slug} c={x} favorited={!!user?.favorites.includes(x.slug)} />)}
          </div>
        </div>
      )}
    </div>
  );
}
