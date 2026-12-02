import { cn } from "@/lib/utils";

export function SectionHeading({ eyebrow, title, desc, align = "left", light = false, className }: { eyebrow?: string; title: string; desc?: string; align?: "left" | "center"; light?: boolean; className?: string }) {
  return (
    <div className={cn("mb-10", align === "center" && "mx-auto max-w-2xl text-center", className)}>
      {eyebrow && <p className={cn("eyebrow mb-3", light && "text-gold")}>{eyebrow}</p>}
      <h2 className={cn("text-[26px] font-extrabold leading-tight md:text-[34px]", light && "text-white")}>{title}</h2>
      <div className={cn("gold-rule mt-4", align === "center" && "mx-auto")} />
      {desc && <p className={cn("mt-4 text-[15.5px] leading-7", light ? "text-white/70" : "text-ink-muted")}>{desc}</p>}
    </div>
  );
}
