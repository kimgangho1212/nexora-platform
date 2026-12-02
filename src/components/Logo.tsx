import { Link } from "@/i18n/routing";
import { cn } from "@/lib/utils";

/** "Orbit" wordmark: the O is a gold ring with a small satellite dot. */
export function OrbitMark({ light = false, className }: { light?: boolean; className?: string }) {
  return (
    <svg viewBox="0 0 34 34" aria-hidden className={cn("h-[1em] w-[1em] shrink-0", className)}>
      <circle cx="17" cy="17" r="12.5" fill="none" className="stroke-gold" strokeWidth="4" />
      <circle cx="27.5" cy="8" r="4" className={light ? "fill-white stroke-navy-900" : "fill-navy-900 stroke-white"} strokeWidth="2" />
    </svg>
  );
}

export function Logo({ light = false, className }: { light?: boolean; className?: string }) {
  return (
    <Link href="/" aria-label="NEXORA home" className={cn("inline-flex items-center", className)}>
      <span aria-hidden className={cn("inline-flex items-center text-[22px] font-extrabold leading-none tracking-[0.14em]", light ? "text-white" : "text-navy")}>
        NEX<OrbitMark light={light} className="mr-[0.14em] h-[0.95em] w-[0.95em]" />RA
      </span>
    </Link>
  );
}
