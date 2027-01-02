import { getTranslations } from "next-intl/server";
import { Lock } from "lucide-react";
import { Link } from "@/i18n/routing";
import type { ExhibitionAccess } from "@/lib/repo";
import type { Exhibition } from "@/lib/types";
import { formatDate, tr } from "@/lib/utils";

export function scheduleText(e: Exhibition, locale: string, tbd: string) {
  // Dates nobody checked against the official announcement are never shown as a schedule.
  if (!e.startDate || e.scheduleStatus !== "confirmed") return tbd;
  const a = formatDate(e.startDate, locale);
  const b = e.endDate && e.endDate !== e.startDate ? formatDate(e.endDate, locale) : null;
  return b ? `${a} ~ ${b}` : a!;
}

export function SampleBadge({ label }: { label: string }) {
  return <span className="inline-flex items-center rounded-md bg-gold-soft px-1.5 py-0.5 text-[11px] font-bold tracking-wider text-gold-dark ring-1 ring-inset ring-gold/40">{label}</span>;
}

/** Shown instead of exhibition content to visitors who are not approved company members. */
export async function ExhibitionLock({ access, next }: { access: Exclude<ExhibitionAccess, "ok">; next: string }) {
  const t = await getTranslations("exhibitions");
  const msg = { login: t("lockedLogin"), notCompany: t("lockedNotCompany"), pending: t("lockedPending") }[access];
  return (
    <div className="card mx-auto max-w-xl p-8 text-center" data-testid="exhibitions-locked">
      <span className="mx-auto mb-4 grid h-12 w-12 place-items-center rounded-full bg-navy text-gold"><Lock className="h-5 w-5" aria-hidden /></span>
      <h2 className="text-lg font-bold">{t("lockedTitle")}</h2>
      <p className="mt-2 text-sm leading-6 text-ink-muted">{msg}</p>
      {access !== "pending" && (
        <div className="mt-6 flex flex-col justify-center gap-2 sm:flex-row">
          {access === "login" && <Link href={`/login?next=${encodeURIComponent(next)}`} className="btn-navy">{t("login")}</Link>}
          <Link href="/signup" className="btn-outline">{t("signup")}</Link>
        </div>
      )}
    </div>
  );
}

export function locStr(e: Exhibition, locale: string) {
  return [tr(e.city, locale), tr(e.venue, locale)].filter(Boolean).join(" · ");
}
