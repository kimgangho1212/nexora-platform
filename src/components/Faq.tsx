import { ChevronDown } from "lucide-react";

export function FaqList({ items }: { items: { q: string; a: string }[] }) {
  return (
    <div className="divide-y divide-line rounded-xl border border-line bg-white">
      {items.map((f, i) => (
        <details key={i} className="group px-5 [&_summary::-webkit-details-marker]:hidden">
          <summary className="flex min-h-[60px] cursor-pointer list-none items-center justify-between gap-4 py-4 text-[15.5px] font-semibold text-navy">
            <span><span className="mr-2 text-gold-dark">Q.</span>{f.q}</span>
            <ChevronDown className="h-5 w-5 shrink-0 text-ink-subtle transition-transform group-open:rotate-180" aria-hidden />
          </summary>
          <p className="pb-5 pl-6 text-[15px] leading-7 text-ink-muted">{f.a}</p>
        </details>
      ))}
    </div>
  );
}
