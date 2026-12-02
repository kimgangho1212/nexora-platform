"use client";

import { useEffect } from "react";

/** Stores first-touch UTM params + referrer in a 30-day cookie; read server-side on conversions. */
export function UtmCapture() {
  useEffect(() => {
    try {
      if (document.cookie.includes("nx_src=")) return;
      const sp = new URLSearchParams(window.location.search);
      const data: Record<string, string> = {};
      for (const k of ["utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content"]) {
        const v = sp.get(k);
        if (v) data[k] = v.slice(0, 100);
      }
      if (document.referrer && !document.referrer.startsWith(window.location.origin)) data.ref = new URL(document.referrer).hostname;
      if (!Object.keys(data).length) data.utm_source = "direct";
      document.cookie = `nx_src=${encodeURIComponent(JSON.stringify(data))}; path=/; max-age=${60 * 60 * 24 * 30}; samesite=lax`;
    } catch {
      /* ignore */
    }
  }, []);
  return null;
}
