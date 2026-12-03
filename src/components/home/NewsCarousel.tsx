"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useRef, type ReactNode } from "react";

/** Horizontal scroll-snap row with prev / next arrows. */
export function NewsCarousel({ children, prev, next }: { children: ReactNode; prev: string; next: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const move = (dir: 1 | -1) => {
    const el = ref.current;
    if (!el) return;
    const card = el.querySelector<HTMLElement>("[data-card]");
    const step = card ? card.offsetWidth + 20 : el.clientWidth * 0.8;
    el.scrollBy({ left: dir * step, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  };
  return (
    <div className="relative">
      <div ref={ref} data-testid="news-track" className="-mx-4 flex snap-x snap-mandatory gap-5 overflow-x-auto scroll-smooth px-4 pb-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {children}
      </div>
      <div className="mt-6 flex justify-center gap-2">
        <button type="button" onClick={() => move(-1)} aria-label={prev} className="grid h-12 w-12 place-items-center rounded-full border border-line bg-white text-navy transition-colors hover:border-navy hover:bg-navy hover:text-gold">
          <ChevronLeft className="h-5 w-5" aria-hidden />
        </button>
        <button type="button" onClick={() => move(1)} aria-label={next} data-testid="news-next" className="grid h-12 w-12 place-items-center rounded-full border border-line bg-white text-navy transition-colors hover:border-navy hover:bg-navy hover:text-gold">
          <ChevronRight className="h-5 w-5" aria-hidden />
        </button>
      </div>
    </div>
  );
}
