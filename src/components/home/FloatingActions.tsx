"use client";

import { ArrowUp, MessageSquareText } from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "@/i18n/routing";
import { cn } from "@/lib/utils";

/** Desktop-only floating buttons: consultation + back to top (mobile has the bottom nav). */
export function FloatingActions({ consult, top }: { consult: string; top: string }) {
  const [show, setShow] = useState(false);
  useEffect(() => {
    const on = () => setShow(window.scrollY > 500);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  return (
    <div className={cn("fixed bottom-8 right-6 z-40 hidden flex-col gap-2 transition-all duration-300 md:flex", show ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-4 opacity-0")} data-testid="floating-actions">
      <Link href="/consultation" className="grid h-14 w-14 place-items-center rounded-full bg-gold text-navy-900 shadow-lift transition-colors hover:bg-gold-hover" aria-label={consult} title={consult} tabIndex={show ? 0 : -1}>
        <MessageSquareText className="h-6 w-6" aria-hidden />
      </Link>
      <button type="button" onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })} className="grid h-14 w-14 place-items-center rounded-full border border-line bg-white text-navy shadow-lift hover:text-primary" aria-label={top} title={top} tabIndex={show ? 0 : -1}>
        <ArrowUp className="h-5 w-5" aria-hidden />
      </button>
    </div>
  );
}
