import { getLocale, getTranslations } from "next-intl/server";
import { servicePrice } from "@/lib/repo";
import type { ServicePrice } from "@/lib/types";
import { formatKRW, tr } from "@/lib/utils";

/** "49,000원부터", "250,000원" or "별도 견적", always from the live price list. */
export async function PriceText({ p }: { p: ServicePrice }) {
  const t = await getTranslations("pricing");
  const locale = await getLocale();
  if (p.price == null) return <span className="text-gold-dark">{t("customQuote")}</span>;
  return <>{formatKRW(p.price, locale)}{p.from && <span className="text-sm font-normal text-ink-subtle"> {t("from")}</span>}</>;
}

/** Price lines of a service page, on a dark background. */
export async function ServicePriceList({ keys }: { keys: string[] }) {
  const t = await getTranslations("pricing");
  const locale = await getLocale();
  const items = keys.map(servicePrice).filter((x): x is ServicePrice => !!x);
  if (!items.length) return null;
  return (
    <ul className="mt-3 grid gap-1.5" data-testid="service-prices">
      {items.map((p) => (
        <li key={p.key} className="flex flex-wrap items-baseline gap-x-3 text-white">
          <span className="text-[15px] text-white/75">{tr(p.name, locale)}</span>
          <span className="text-lg font-bold">{p.price == null ? t("customQuote") : `${formatKRW(p.price, locale)}${p.from ? ` ${t("from")}` : ""}`}</span>
        </li>
      ))}
    </ul>
  );
}
