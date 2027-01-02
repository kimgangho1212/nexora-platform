import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { AlertTriangle } from "lucide-react";
import { Link } from "@/i18n/routing";
import { getPost } from "@/lib/repo";
import { breadcrumbLd, JsonLd, localizedUrl, pageMeta } from "@/lib/seo";
import { formatDate, tr } from "@/lib/utils";
import { ready } from "@/lib/demo/store";

export async function generateMetadata({ params }: { params: Promise<{ locale: string; slug: string }> }) {
  await ready();
  const { locale, slug } = await params;
  const p = getPost(slug);
  if (!p) return {};
  return pageMeta({ locale, path: `/insights/${slug}`, title: `${tr(p.title, locale)} | NEXORA`, description: tr(p.excerpt, locale), type: "article" });
}

export default async function PostPage({ params }: { params: Promise<{ locale: string; slug: string }> }) {
  await ready();
  const { locale, slug } = await params;
  setRequestLocale(locale);
  const p = getPost(slug);
  if (!p) notFound();
  const t = await getTranslations("insights");
  const tc = await getTranslations("common");
  const title = tr(p.title, locale);
  return (
    <article className="bg-white pb-20">
      <JsonLd data={{ "@context": "https://schema.org", "@type": "Article", headline: title, datePublished: p.publishedAt, dateModified: p.updatedAt, author: { "@type": "Organization", name: "NEXORA" }, publisher: { "@type": "Organization", name: "NEXORA" }, mainEntityOfPage: localizedUrl(locale, `/insights/${p.slug}`) }} />
      <JsonLd data={breadcrumbLd(locale, [{ name: tc("home"), path: "/" }, { name: t("title"), path: "/insights" }, { name: title, path: `/insights/${p.slug}` }])} />
      <div className="border-b border-line bg-surface"><div className="container max-w-3xl py-12">
        <nav className="mb-4 text-sm text-ink-subtle"><Link href="/insights" className="hover:text-primary">{t("title")}</Link></nav>
        <h1 className="text-[28px] font-extrabold leading-tight md:text-[38px]">{title}</h1>
        <p className="mt-3 text-sm text-ink-subtle">{formatDate(p.publishedAt, locale)}</p>
      </div></div>
      <div className="container max-w-3xl py-10">
        <p className="mb-8 flex gap-2 rounded-lg bg-gold-soft px-4 py-3 text-sm text-gold-dark"><AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />{t("draftNotice")}</p>
        <div className="prose-nx text-[16.5px]">{(locale === "zh" ? p.body.zh : p.body.ko).map((para, i) => <p key={i}>{para}</p>)}</div>
        <div className="mt-12 rounded-xl bg-navy p-8 text-white"><p className="text-lg font-bold">{tc("freeConsult")}</p><Link href="/consultation" className="btn-gold mt-4">{tc("freeConsult")}</Link></div>
      </div>
    </article>
  );
}
