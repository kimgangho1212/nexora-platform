import { getLocale, getTranslations } from "next-intl/server";
import type { StatusHistory } from "@/lib/types";
import { formatDate } from "@/lib/utils";

export async function StatusTimeline({ history }: { history: StatusHistory[] }) {
  const t = await getTranslations("status");
  const locale = await getLocale();
  return (
    <ol className="relative ml-2 border-l border-line">
      {history.map((h, i) => (
        <li key={i} className="mb-3 ml-4 last:mb-0">
          <span className={`absolute -left-[5px] mt-1.5 h-2.5 w-2.5 rounded-full ${i === history.length - 1 ? "bg-gold" : "bg-primary"}`} aria-hidden />
          <p className="text-sm font-semibold text-navy">{t(h.status)}</p>
          <p className="text-xs text-ink-subtle">{formatDate(h.at, locale)}</p>
        </li>
      ))}
    </ol>
  );
}
