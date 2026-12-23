"use client";

import { Search } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { useRouter } from "@/i18n/routing";

const TYPES = ["all", "company", "product", "manufacturer", "expert"] as const;
const SUGGESTED = ["중국공장", "중국OEM", "중국ODM", "중국소싱", "중국무역", "중국금형"];

export function HeroSearch() {
  const t = useTranslations("home");
  const tc = useTranslations("common");
  const router = useRouter();
  const [q, setQ] = useState("");
  const [type, setType] = useState<(typeof TYPES)[number]>("all");
  const go = (query: string, ty = type) => {
    const qs = new URLSearchParams();
    if (query.trim()) qs.set("q", query.trim());
    if (ty === "expert") return router.push(`/experts?${qs}`);
    if (ty !== "all") qs.set("type", ty);
    router.push(`/companies?${qs}`);
  };
  return (
    <div>
      <form
        role="search"
        onSubmit={(e) => { e.preventDefault(); go(q); }}
        className="flex flex-col gap-2 rounded-xl bg-white p-2 shadow-lift sm:flex-row"
      >
        <label htmlFor="hero-type" className="sr-only">Search type</label>
        <select id="hero-type" value={type} onChange={(e) => setType(e.target.value as typeof type)} className="min-h-[52px] rounded-lg border-0 bg-surface px-3 text-[15px] font-semibold text-navy focus:ring-2 focus:ring-primary sm:w-36">
          {TYPES.map((ty) => <option key={ty} value={ty}>{t(`searchType.${ty}`)}</option>)}
        </select>
        <label htmlFor="hero-q" className="sr-only">{t("searchPlaceholder")}</label>
        <input id="hero-q" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("searchPlaceholder")} className="min-h-[52px] flex-1 rounded-lg border-0 px-3 text-[16px] text-ink placeholder:text-ink-subtle focus:ring-2 focus:ring-primary" />
        <button type="submit" className="btn-primary min-h-[52px] px-7"><Search className="h-5 w-5" aria-hidden /><span>{tc("search")}</span></button>
      </form>
      <div className="mt-4 flex flex-wrap items-center gap-2 text-sm">
        <span className="text-white/60">{t("suggested")}</span>
        {SUGGESTED.map((s) => (
          <button key={s} type="button" onClick={() => go(s, "all")} className="min-h-[32px] rounded-full border border-white/20 bg-navy-900/70 px-3 text-white/85 hover:border-gold hover:text-gold">
            #{s}
          </button>
        ))}
      </div>
    </div>
  );
}
