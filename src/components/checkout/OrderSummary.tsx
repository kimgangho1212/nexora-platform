import { getTranslations } from "next-intl/server";
import { db } from "@/lib/demo/store";
import { formatKRW } from "@/lib/utils";

export async function OrderSummary({ name, cycle, supply, vat, total, locale, orderId }: { name: string; cycle?: "monthly" | "yearly" | null; supply: number; vat: number; total: number; locale: string; orderId?: string }) {
  const t = await getTranslations("checkout");
  return (
    <section className="card p-6" aria-labelledby="summary-title">
      <h2 id="summary-title" className="mb-4 text-lg font-bold">{t("summary")}</h2>
      <dl className="grid gap-3 text-[15px]">
        {orderId && <div className="flex justify-between gap-4"><dt className="text-ink-subtle">{t("orderId")}</dt><dd className="font-mono text-sm" data-testid="order-id">{orderId}</dd></div>}
        <div className="flex justify-between gap-4"><dt className="text-ink-subtle">{t("item")}</dt><dd className="text-right font-semibold text-navy">{name}</dd></div>
        {cycle && <div className="flex justify-between gap-4"><dt className="text-ink-subtle">{t("cycle")}</dt><dd>{t(cycle)}</dd></div>}
        <div className="flex justify-between gap-4 border-t border-line pt-3"><dt className="text-ink-subtle">{t("supply")}</dt><dd>{formatKRW(supply, locale)}</dd></div>
        <div className="flex justify-between gap-4"><dt className="text-ink-subtle">{t("vat")}</dt><dd>{formatKRW(vat, locale)}</dd></div>
        <div className="flex items-baseline justify-between gap-4 border-t border-line pt-3"><dt className="font-bold">{t("total")}</dt><dd className="text-2xl font-extrabold text-navy" data-testid="order-total">{formatKRW(total, locale)}</dd></div>
      </dl>
    </section>
  );
}

/** Seller details required on a Korean checkout page. Only what the admin entered is shown. */
export async function SellerInfo() {
  const t = await getTranslations("checkout");
  const s = db().settings;
  const rows = [["상호", "NEXORA"], ["대표자", s.ceo], ["사업자등록번호", s.bizRegNo], ["통신판매업 신고번호", s.mailOrderNo], ["주소", s.address], ["연락처", s.phone || s.email]].filter((r): r is [string, string] => !!r[1]);
  const complete = Boolean(s.ceo && s.bizRegNo && s.mailOrderNo && s.address && (s.phone || s.email));
  return (
    <section className="rounded-xl border border-line bg-white p-5 text-sm">
      <h2 className="mb-2 font-bold text-navy">{t("seller")}</h2>
      {complete ? (
        <dl className="grid gap-1">{rows.map(([k, v]) => <div key={k} className="flex gap-3"><dt className="w-36 shrink-0 text-ink-subtle">{k}</dt><dd>{v}</dd></div>)}</dl>
      ) : (
        <p className="text-ink-muted">{t("sellerMissing")}</p>
      )}
    </section>
  );
}
