import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/routing";
import { Icon } from "@/components/Icon";
import { PageHero } from "@/components/PageHero";
import { categories, searchCompanies } from "@/lib/repo";
import { pageMeta } from "@/lib/seo";
import { tr } from "@/lib/utils";
import { ready } from "@/lib/demo/store";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  await ready();
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "industries" });
  return pageMeta({ locale, path: "/industries", title: `${t("title")} | ${t("brand")}`, description: t("desc") });
}

export default async function IndustriesPage({ params }: { params: Promise<{ locale: string }> }) {
  await ready();
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("industries");
  const cats = categories();
  const groups = [
    { key: "product", list: cats.filter((c) => (c.group ?? "product") === "product" && c.slug !== "other") },
    { key: "service", list: cats.filter((c) => c.group === "service" || c.slug === "other") },
  ] as const;
  return (
    <div className="bg-surface pb-20">
      <PageHero eyebrow="Industries" title={t("title")} desc={t("desc")} />
      <div className="container grid gap-12 py-12">
        {groups.map((g) => g.list.length > 0 && (
          <section key={g.key}>
            <h2 className="mb-5 text-xl font-bold text-navy">{t(g.key)}</h2>
            <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {g.list.map((c) => {
                const n = searchCompanies({ category: c.slug, pageSize: 1 }).total;
                return (
                  <li key={c.slug}><Link href={`/companies?category=${c.slug}`} className="card group flex h-full items-center gap-4 p-5 hover:shadow-lift" data-testid="industry-link">
                    <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-navy-900 text-gold"><Icon name={c.icon} className="h-5 w-5" /></span>
                    <span><span className="block font-bold text-navy group-hover:text-primary">{tr(c.name, locale)}</span><span className="text-sm text-ink-subtle">{n ? t("count", { n }) : t("preparing")}</span></span>
                  </Link></li>
                );
              })}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}
