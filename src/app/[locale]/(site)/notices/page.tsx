import { getTranslations, setRequestLocale } from "next-intl/server";
import { Pin } from "lucide-react";
import { Link } from "@/i18n/routing";
import { PageHero } from "@/components/PageHero";
import { publishedNotices } from "@/lib/repo";
import { pageMeta } from "@/lib/seo";
import { formatDate, tr } from "@/lib/utils";
import { ready } from "@/lib/demo/store";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  await ready();
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "notices" });
  return pageMeta({ locale, path: "/notices", title: `${t("title")} | ${t("brand")}`, description: t("desc") });
}

export default async function NoticesPage({ params }: { params: Promise<{ locale: string }> }) {
  await ready();
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("notices");
  const list = publishedNotices();
  return (
    <div className="bg-surface pb-20">
      <PageHero eyebrow="Notice" title={t("title")} desc={t("desc")} />
      <div className="container max-w-4xl py-10">
        {list.length === 0 ? (
          <div className="card p-10 text-center" data-testid="notices-empty"><p className="text-ink-muted">{t("empty")}</p><Link href="/support" className="btn-outline mt-5">{t("faqLink")}</Link></div>
        ) : (
          <ul className="card divide-y divide-line">
            {list.map((n) => (
              <li key={n.id}><Link href={`/notices/${n.id}`} className="flex flex-wrap items-center gap-x-3 gap-y-1 px-6 py-5 hover:bg-surface" data-testid="notice-row">
                {n.pinned && <Pin className="h-4 w-4 shrink-0 text-gold-dark" aria-label={t("pinned")} />}
                <span className="min-w-0 flex-1 font-semibold text-navy">{tr(n.title, locale)}</span>
                <span className="text-sm text-ink-subtle">{formatDate(n.publishedAt, locale)}</span>
              </Link></li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
