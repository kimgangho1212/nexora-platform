"use client";

import { COMPANY_VERIFICATIONS } from "@/lib/types";
import { useTranslations, useLocale } from "next-intl";
import { useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { Search, SlidersHorizontal } from "lucide-react";
import { usePathname, useRouter } from "@/i18n/routing";
import type { Category, Region } from "@/lib/types";

type Opt = { code: string; name: { ko: string; zh: string } };

/**
 * Sidebar filters. "service" (logistics, education) drops the manufacturing filters (OEM/ODM/export/MOQ,
 * company type); "education" also swaps the China provinces for teaching areas and adds subject fields.
 */
export function SearchControls({ regions, categories, companyTypes = ["manufacturer", "trading", "wholesale"], mode = "default", eduFields = [], eduAreas = [] }: { regions: Region[]; categories: Category[]; companyTypes?: ("manufacturer" | "trading" | "wholesale")[]; mode?: "default" | "service" | "education"; eduFields?: Opt[]; eduAreas?: Opt[] }) {
  const t = useTranslations("company");
  const tp = useTranslations("categoryPage");
  const isService = mode !== "default";
  const tc = useTranslations("common");
  const locale = useLocale();
  const router = useRouter();
  const pathname = usePathname();
  const sp = useSearchParams();
  const [pending, start] = useTransition();
  const [q, setQ] = useState(sp.get("q") ?? "");
  const first = useRef(true);

  const update = (patch: Record<string, string | null>) => {
    const next = new URLSearchParams(sp.toString());
    for (const [k, v] of Object.entries(patch)) {
      if (v === null || v === "") next.delete(k); else next.set(k, v);
    }
    next.delete("page");
    start(() => router.replace(`${pathname}?${next.toString()}`, { scroll: false }));
  };

  // Debounced keyword search
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    const id = setTimeout(() => update({ q }), 350);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q]);

  const name = (n: { ko: string; zh: string }) => (locale === "zh" ? n.zh : n.ko);
  const check = (key: string) => (
    <label className="flex min-h-[40px] cursor-pointer items-center gap-2.5 text-[14.5px]">
      <input type="checkbox" className="h-4 w-4 rounded border-line text-primary focus:ring-primary" checked={sp.get(key) === "1"} onChange={(e) => update({ [key]: e.target.checked ? "1" : null })} />
      {t(key === "oem" ? "oemAvailable" : key === "odm" ? "odmAvailable" : "exportable")}
    </label>
  );

  return (
    <div className={pending ? "opacity-70 transition-opacity" : ""}>
      <div className="relative">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-ink-subtle" aria-hidden />
        <label htmlFor="company-q" className="sr-only">{tc("search")}</label>
        <input id="company-q" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("listDesc")} className="input min-h-[52px] pl-11 text-[16px]" />
      </div>
      <details className="group mt-4 lg:!block" open>
        <summary className="btn-outline btn-sm mb-3 list-none lg:hidden"><SlidersHorizontal className="h-4 w-4" aria-hidden />{t("filters")}</summary>
        <div className="grid gap-5 rounded-xl border border-line bg-white p-5">
          {mode === "education" ? (
            <>
              <div>
                <label htmlFor="f-area" className="label">{tp("eduArea")}</label>
                <select id="f-area" className="input" value={sp.get("area") ?? ""} onChange={(e) => update({ area: e.target.value })}>
                  <option value="">{tc("all")}</option>
                  {eduAreas.map((r) => <option key={r.code} value={r.code}>{name(r.name)}</option>)}
                </select>
              </div>
              <div>
                <label htmlFor="f-field" className="label">{tp("eduField")}</label>
                <select id="f-field" className="input" value={sp.get("field") ?? ""} onChange={(e) => update({ field: e.target.value })}>
                  <option value="">{tc("all")}</option>
                  {eduFields.map((r) => <option key={r.code} value={r.code}>{name(r.name)}</option>)}
                </select>
              </div>
            </>
          ) : (
            <div>
              <label htmlFor="f-region" className="label">{t("region")}</label>
              <select id="f-region" className="input" value={sp.get("region") ?? ""} onChange={(e) => update({ region: e.target.value })}>
                <option value="">{tc("all")}</option>
                {regions.map((r) => <option key={r.code} value={r.code}>{name(r.name)}</option>)}
              </select>
            </div>
          )}
          {!isService && <div>
            <label htmlFor="f-cat" className="label">{t("category")}</label>
            <select id="f-cat" className="input" value={sp.get("category") ?? ""} onChange={(e) => update({ category: e.target.value })}>
              <option value="">{tc("all")}</option>
              {categories.map((c) => <option key={c.slug} value={c.slug}>{name(c.name)}</option>)}
            </select>
          </div>}
          {!isService && companyTypes.length > 1 && <fieldset>
            <legend className="label">{t("companyType")}</legend>
            <div className="flex flex-wrap gap-2">
              {(["", ...companyTypes] as const).map((ty) => {
                const active = (sp.get("companyType") ?? "") === ty;
                return (
                  <button key={ty || "all"} type="button" aria-pressed={active} onClick={() => update({ companyType: ty })} className={`min-h-[36px] rounded-full border px-3 text-sm font-semibold ${active ? "border-navy bg-navy text-white" : "border-line text-ink hover:border-primary"}`}>
                    {ty ? t(`type.${ty}`) : tc("all")}
                  </button>
                );
              })}
            </div>
          </fieldset>}
          {!isService && <div className="grid">{check("oem")}{check("odm")}{check("exportable")}</div>}
          {!isService && <div>
            <label htmlFor="f-moq" className="label">{t("maxMoq")}</label>
            <select id="f-moq" className="input" value={sp.get("maxMoq") ?? ""} onChange={(e) => update({ maxMoq: e.target.value })}>
              <option value="">{tc("all")}</option>
              {[100, 500, 1000, 5000].map((n) => <option key={n} value={n}>≤ {n.toLocaleString()}</option>)}
            </select>
          </div>}
          <div>
            <label htmlFor="f-ver" className="label">{t("verification")}</label>
            <select id="f-ver" className="input" value={sp.get("verification") ?? ""} onChange={(e) => update({ verification: e.target.value })}>
              <option value="">{tc("all")}</option>
              {COMPANY_VERIFICATIONS.map((v) => <option key={v} value={v}>{t(`verif.${v}`)}</option>)}
            </select>
          </div>
          <button type="button" className="btn-outline btn-sm" onClick={() => { setQ(""); const c = sp.get("category"); start(() => router.replace(isService && c ? `${pathname}?category=${c}` : pathname)); }}>{t("resetFilters")}</button>
        </div>
      </details>
    </div>
  );
}

export function SortSelect() {
  const t = useTranslations("company");
  const router = useRouter();
  const pathname = usePathname();
  const sp = useSearchParams();
  return (
    <label className="flex items-center gap-2 text-sm">
      <span className="text-ink-subtle">{t("sort")}</span>
      <select className="input min-h-[40px] w-auto py-1" value={sp.get("sort") ?? "relevance"} onChange={(e) => { const n = new URLSearchParams(sp.toString()); n.set("sort", e.target.value); router.replace(`${pathname}?${n}`, { scroll: false }); }}>
        {(["relevance", "newest", "updated"] as const).map((s) => <option key={s} value={s}>{t(`sortBy.${s}`)}</option>)}
      </select>
    </label>
  );
}
