import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/config";

export default function robots(): MetadataRoute.Robots {
  const privatePaths = ["/admin", "/inbox", "/dashboard", "/login", "/signup", "/reset-password", "/checkout", "/api/", "/*?*"];
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: [...privatePaths, ...privatePaths.map((p) => `/zh${p}`)] }],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
