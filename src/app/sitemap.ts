import type { MetadataRoute } from "next";
import { localizedUrl } from "@/lib/seo";
import { SERVICE_SLUGS } from "@/lib/services";
import { isCompanyVisible, publishedNotices, publishedPosts, settings } from "@/lib/repo";
import { ABOUT_SECTIONS } from "@/components/about/AboutNav";
import { AUDIENCES } from "@/lib/audience";
import { db, ready } from "@/lib/demo/store";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  await ready();
  const now = new Date();
  const entry = (path: string, priority: number, lastModified: Date | string = now) => ({
    url: localizedUrl("ko", path),
    lastModified,
    priority,
    alternates: { languages: { ko: localizedUrl("ko", path), "zh-CN": localizedUrl("zh", path) } },
  });
  const statics = ["/", "/companies", "/wholesale", "/services", "/pricing", "/rates", "/consultation", "/insights", "/experts", "/matching", "/support", "/about", ...ABOUT_SECTIONS.map((x) => `/about/${x}`), "/industries", "/samples", "/notices", "/expo", ...(settings().exhibitionsPublic ? ["/exhibitions"] : []), "/terms", "/privacy", "/refund"];
  // Demo companies are never listed in the sitemap.
  const companies = db().companies.filter((c) => !c.isDemo && isCompanyVisible(c)).map((c) => entry(`/companies/${c.slug}`, 0.6, c.updatedAt));
  return [
    ...statics.map((p) => entry(p, p === "/" ? 1 : 0.7)),
    ...SERVICE_SLUGS.map((s) => entry(`/${s}`, 0.9)),
    ...publishedPosts().map((p) => entry(`/insights/${p.slug}`, 0.6, p.updatedAt)),
    ...AUDIENCES.map((a) => entry(`/solutions/${a.slug}`, 0.7)),
    ...publishedNotices().map((n) => entry(`/notices/${n.id}`, 0.4, n.updatedAt)),
    ...companies,
  ];
}
