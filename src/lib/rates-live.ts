import "server-only";
import { RATE_GROUPS, type RateGroup } from "./rates";
import { servicePrice } from "./repo";

/** The rate card with every shared item priced from the stored price list, so /rates and /pricing never disagree. */
export function liveRateGroups(): RateGroup[] {
  return RATE_GROUPS.map((g) => ({
    ...g,
    items: g.items.map((it) => {
      const p = servicePrice(it.key);
      return p ? { ...it, name: p.name, price: p.price, from: p.from } : it;
    }),
  }));
}
