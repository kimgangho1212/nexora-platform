import "server-only";
import { ONE_OFF_PRICES } from "../demo/content";
import type { BillingCycle, PaymentKind, Plan } from "../types";
import type { L10n } from "../utils";

export const VAT_RATE = 0.1;
/** Yearly plans are billed as 10 months (2 months free). */
export const YEARLY_MONTHS = 10;
/** Basic investigations beyond the monthly quota (subscribers only). */
export const EXTRA_INVESTIGATION = { key: "extra_investigation", name: { ko: "추가 기업 기본 조사 (구독 초과분)", zh: "企业基础调查追加（超出订阅次数）" }, price: 39000 } as const;

export interface PricedItem {
  kind: PaymentKind;
  itemKey: string;
  orderName: L10n;
  cycle: BillingCycle | null;
  supplyAmount: number;
  vatAmount: number;
  amount: number;
}

function withVat(base: number, vatIncluded: boolean) {
  if (vatIncluded) {
    const supply = Math.round(base / (1 + VAT_RATE));
    return { supplyAmount: supply, vatAmount: base - supply, amount: base };
  }
  const vat = Math.round(base * VAT_RATE);
  return { supplyAmount: base, vatAmount: vat, amount: base + vat };
}

export function planPrice(plan: Plan, cycle: BillingCycle) {
  const monthly = Math.round(plan.price * (1 - (plan.discountRate || 0) / 100));
  return cycle === "yearly" ? monthly * YEARLY_MONTHS : monthly;
}

/** Every amount is computed here, on the server, from the catalog. Client-sent amounts are ignored. */
export function priceOneOff(key: string, hasActiveSubscription: boolean): PricedItem | null {
  if (key === EXTRA_INVESTIGATION.key) {
    if (!hasActiveSubscription) return null;
    return { kind: "one_off", itemKey: key, orderName: EXTRA_INVESTIGATION.name, cycle: null, ...withVat(EXTRA_INVESTIGATION.price, false) };
  }
  const item = ONE_OFF_PRICES.find((o) => o.key === key);
  if (!item || item.price == null) return null; // custom-quote items go through consultation
  return { kind: "one_off", itemKey: key, orderName: item.name, cycle: null, ...withVat(item.price, false) };
}

export function priceSubscription(plan: Plan | undefined, cycle: BillingCycle): PricedItem | null {
  if (!plan || !plan.isPublic || plan.price <= 0) return null;
  const base = planPrice(plan, cycle);
  const label = cycle === "yearly" ? { ko: "연간", zh: "年付" } : { ko: "월간", zh: "月付" };
  return {
    kind: "subscription",
    itemKey: plan.code,
    orderName: { ko: `NEXORA ${plan.code} 구독 (${label.ko})`, zh: `NEXORA ${plan.code} 订阅（${label.zh}）` },
    cycle,
    ...withVat(base, plan.vatIncluded),
  };
}

export function priceQuote(consultationId: string, title: string, supplyAmount: number): PricedItem {
  return { kind: "quote", itemKey: consultationId, orderName: { ko: title, zh: title }, cycle: null, ...withVat(supplyAmount, false) };
}
