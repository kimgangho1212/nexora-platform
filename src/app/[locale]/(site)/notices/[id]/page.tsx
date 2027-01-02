import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/routing";
import { publishedNotices } from "@/lib/repo";
import { pageMeta } from "@/lib/seo";
import { formatDate, tr } from "@/lib/utils";
import { ready } from "@/lib/demo/store";

const find = (id: string) => publishedNotices().find((n) => n.id === id);

export async function generateMetadata({ params }: { params: Promise<{ locale: string; id: string }> }) {
  await ready();
  const { locale, id } = await params;
  const n = find(id);
  if (!n) return {};
  const t = await getTranslations({ locale, namespace: "notices" });
  return pageMeta({ locale, path: `/notices/${id}`, title: `${tr(n.title, locale)} | ${t("brand")}`, description: tr(n.body, locale).slice(0, 150) });
}

export default async function NoticePage({ params }: { params: Promise<{ locale: string; id: string }> }) {
  await ready();
  const { locale, id } = await params;
  setRequestLocale(locale);
  const n = find(id);
  if (!n) notFound();
  const t = await getTranslations("notices");
  return (
    <article className="container max-w-3xl py-14">
      <Link href="/notices" className="text-sm font-semibold text-primary">← {t("back")}</Link>
      <h1 className="mt-5 break-keep text-[26px] font-extrabold md:text-[32px]">{tr(n.title, locale)}</h1>
      <p className="mt-2 text-sm text-ink-subtle">{formatDate(n.publishedAt, locale)}</p>
      <div className="mt-8 whitespace-pre-line border-t border-line pt-8 leading-8 text-ink">{tr(n.body, locale)}</div>
    </article>
  );
}
