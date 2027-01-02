import { BadgeCheck, CircleDashed, FileSearch, MapPinCheck } from "lucide-react";
import { useTranslations } from "next-intl";
import type { CompanyVerification } from "@/lib/types";
import { cn } from "@/lib/utils";

export function VerificationBadge({ status, className }: { status: CompanyVerification; className?: string }) {
  const t = useTranslations("company.verif");
  const style = {
    unverified: "bg-slate-100 text-ink-muted ring-slate-200",
    basic: "bg-sky-50 text-sky-800 ring-sky-200",
    detailed: "bg-emerald-50 text-success ring-emerald-200",
    onsite: "bg-navy-900 text-gold ring-gold/50",
  }[status];
  const Ico = { unverified: CircleDashed, basic: BadgeCheck, detailed: FileSearch, onsite: MapPinCheck }[status];
  return (
    <span className={cn("inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset", style, className)}>
      <Ico className="h-3.5 w-3.5" aria-hidden />
      {t(status)}
    </span>
  );
}

export function DemoBadge({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex items-center rounded-md bg-gold-soft px-1.5 py-0.5 text-[11px] font-bold tracking-wider text-gold-dark ring-1 ring-inset ring-gold/40", className)}>
      DEMO
    </span>
  );
}
