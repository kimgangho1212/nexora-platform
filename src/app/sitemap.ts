import type { MetadataRoute } from "next";
import { localizedUrl } from "@/lib/seo";
import { SERVICE_SLUGS } from "@/lib/services";
import { publishedPosts } from "@/lib/repo";
import { db } from "@/lib/demo/store";

export const dynamic = "force-dynamic";

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  const entry = (path: string, priority: number, lastModified: Date | string = now) => ({
    url: localizedUrl("ko", path),
    lastModified,
    priority,
    alternates: { languages: { ko: localizedUrl("ko", path), "zh-CN": localizedUrl("zh", path) } },
  });
  const statics = ["/", "/companies", "/wholesale", "/services", "/pricing", "/rates", "/consultation", "/insights", "/experts", "/matching", "/support", "/about", "/terms", "/privacy", "/refund"];
  // Demo companies are never listed in the sitemap.
  const companies = db().companies.filter((c) => c.isPublic && !c.isDemo).map((c) => entry(`/companies/${c.slug}`, 0.6, c.updatedAt));
  return [
    ...statics.map((p) => entry(p, p === "/" ? 1 : 0.7)),
    ...SERVICE_SLUGS.map((s) => entry(`/${s}`, 0.9)),
    ...publishedPosts().map((p) => entry(`/insights/${p.slug}`, 0.6, p.updatedAt)),
    ...companies,
  ];
}
