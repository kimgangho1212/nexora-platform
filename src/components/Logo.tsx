import { Link } from "@/i18n/routing";
import { cn } from "@/lib/utils";

export function Logo({ light = false, className }: { light?: boolean; className?: string }) {
  return (
    <Link href="/" aria-label="NEXORA home" className={cn("inline-flex items-center gap-2", className)}>
      <span aria-hidden className={cn("grid h-8 w-8 place-items-center rounded-md text-sm font-black", light ? "bg-gold text-navy-900" : "bg-navy text-gold")}>N</span>
      <span className={cn("text-[20px] font-extrabold tracking-[0.14em]", light ? "text-white" : "text-navy")}>NEXORA</span>
    </Link>
  );
}
