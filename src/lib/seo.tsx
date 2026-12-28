import type { Metadata } from "next";
import { SITE_URL } from "./config";

export function localizedUrl(locale: string, path: string) {
  const p = path === "/" ? "" : path;
  return locale === "ko" ? `${SITE_URL}${p || "/"}` : `${SITE_URL}/${locale}${p}`;
}

export function pageMeta(opts: { locale: string; path: string; title: string; description: string; noindex?: boolean; type?: "website" | "article" }): Metadata {
  const { locale, path, title, description, noindex, type = "website" } = opts;
  return {
    title,
    description,
    alternates: {
      canonical: localizedUrl(locale, path),
      languages: { ko: localizedUrl("ko", path), "zh-CN": localizedUrl("zh", path), "x-default": localizedUrl("ko", path) },
    },
    openGraph: {
      type,
      title,
      description,
      url: localizedUrl(locale, path),
      siteName: locale === "zh" ? "NEXORA" : "넥소라 NEXORA",
      images: [{ url: "/og.png", width: 1200, height: 630, alt: "NEXORA GLOBAL AGENCY" }],
      locale: locale === "zh" ? "zh_CN" : "ko_KR",
    },
    twitter: { card: "summary_large_image", title, description, images: ["/og.png"] },
    robots: noindex ? { index: false, follow: false } : undefined,
  };
}

export function JsonLd({ data }: { data: unknown }) {
  // JSON.stringify + escaping "<" prevents script-injection via content.
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }} />;
}

export function breadcrumbLd(locale: string, items: { name: string; path: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((it, i) => ({ "@type": "ListItem", position: i + 1, name: it.name, item: localizedUrl(locale, it.path) })),
  };
}
