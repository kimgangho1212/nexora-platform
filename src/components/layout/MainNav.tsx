"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowRight, ChevronDown } from "lucide-react";
import { Link, usePathname } from "@/i18n/routing";
import { useSearchParams } from "next/navigation";
import { Icon } from "@/components/Icon";
import { cn } from "@/lib/utils";

export interface MenuItem { id: string; href: string; label: string; dropdown?: boolean }
export interface MenuCategory { slug: string; label: string; icon: string }

/** Join a base href and a category slug, keeping any query the base already has. */
export function categoryHref(base: string, slug: string) {
  return `${base}${base.includes("?") ? "&" : "?"}category=${encodeURIComponent(slug)}`;
}

/**
 * Pick the single menu button that matches the current page. A button whose href carries a query
 * (e.g. /companies?category=used-cars) wins over a plain one with the same path.
 */
export function useActiveMenu(items: MenuItem[]) {
  const pathname = usePathname();
  const sp = useSearchParams();
  let best: string | null = null;
  let bestScore = 0;
  for (const n of items) {
    const [path, qs] = n.href.split("?");
    if (!(pathname === path || (path !== "/" && pathname.startsWith(path + "/")))) continue;
    let score = 1;
    if (qs) {
      const want = new URLSearchParams(qs);
      let ok = true;
      want.forEach((v, k) => { if (sp.get(k) !== v) ok = false; });
      if (!ok) continue;
      score = 2;
    }
    if (score > bestScore) { best = n.id; bestScore = score; }
  }
  return best;
}

/** Desktop main menu (second header row). Buttons flagged `dropdown` open a category mega menu. */
export function MainNav({ items, cats, hint, allLabel }: { items: MenuItem[]; cats: MenuCategory[]; hint: Record<string, string>; allLabel: string }) {
  const active = useActiveMenu(items);
  const [open, setOpen] = useState<string | null>(null);
  const pathname = usePathname();
  const sp = useSearchParams();
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => setOpen(null), [pathname, sp]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(null); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  const enter = (id: string) => { if (timer.current) clearTimeout(timer.current); setOpen(id); };
  const leave = () => { timer.current = setTimeout(() => setOpen(null), 120); };
  const current = sp.get("category");

  return (
    <nav aria-label="Main" className="relative hidden border-t border-line xl:block">
      <ul className="container flex items-center justify-center gap-1 overflow-x-auto [scrollbar-width:none] 2xl:gap-6">
        {items.map((n) => {
          const isActive = active === n.id;
          const isOpen = open === n.id;
          return (
            <li key={n.id} onMouseEnter={n.dropdown ? () => enter(n.id) : undefined} onMouseLeave={n.dropdown ? leave : undefined}>
              <span className="flex items-center">
                <Link
                  href={n.href}
                  aria-current={isActive ? "page" : undefined}
                  className={cn(
                    "relative flex h-12 items-center whitespace-nowrap px-4 text-[15px] font-semibold transition-colors",
                    n.dropdown && "pr-1",
                    isActive || isOpen ? "text-primary" : "text-ink hover:text-primary",
                    isActive && "after:absolute after:inset-x-4 after:bottom-0 after:h-0.5 after:bg-gold",
                  )}
                >
                  {n.label}
                </Link>
                {n.dropdown && (
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    aria-controls={`mega-${n.id}`}
                    aria-label={`${n.label} ${allLabel}`}
                    onClick={() => setOpen(isOpen ? null : n.id)}
                    className="grid h-12 w-7 place-items-center text-ink-subtle hover:text-primary"
                  >
                    <ChevronDown className={cn("h-4 w-4 transition-transform", isOpen && "rotate-180 text-gold-dark")} aria-hidden />
                  </button>
                )}
              </span>
              {n.dropdown && isOpen && (
                // Positioned against <nav>, so the list's horizontal overflow does not clip it.
                <div id={`mega-${n.id}`} className="absolute inset-x-0 top-full z-50 border-t-2 border-gold bg-white shadow-lift" data-testid={`mega-${n.id}`}>
                  <div className="container grid gap-8 py-7 lg:grid-cols-[240px_1fr]">
                    <div className="relative overflow-hidden rounded-2xl bg-navy-900 p-6 text-white">
                      <span aria-hidden className="svc-grid absolute inset-0 bg-[radial-gradient(rgb(255_255_255/0.08)_1px,transparent_1px)] [background-size:16px_16px] [mask-image:linear-gradient(160deg,black,transparent_80%)]" />
                      <span aria-hidden className="svc-glow absolute -right-16 -top-16 h-40 w-40 rounded-full bg-gold/20 blur-3xl" />
                      <p className="relative text-xs font-semibold uppercase tracking-[0.2em] text-gold">Category</p>
                      <p className="relative mt-2 text-xl font-extrabold">{n.label}</p>
                      <p className="relative mt-2 text-sm leading-6 text-white/65">{hint[n.id] ?? ""}</p>
                      <Link href={n.href} className="relative mt-5 inline-flex items-center gap-1 text-sm font-semibold text-gold hover:text-gold-hover">
                        {allLabel}<ArrowRight className="h-4 w-4" aria-hidden />
                      </Link>
                    </div>
                    <ul className="grid grid-cols-3 gap-x-4 gap-y-1 2xl:grid-cols-4">
                      {cats.map((c) => {
                        const on = isActive && current === c.slug;
                        return (
                          <li key={c.slug}>
                            <Link
                              href={categoryHref(n.href, c.slug)}
                              className={cn(
                                "group flex min-h-[44px] items-center gap-3 rounded-lg px-3 text-[14.5px] font-medium transition-colors",
                                on ? "bg-gold-soft text-gold-dark" : "text-ink hover:bg-surface hover:text-primary",
                              )}
                            >
                              <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full border border-line text-gold-dark transition-colors group-hover:border-gold group-hover:bg-navy-900 group-hover:text-gold">
                                <Icon name={c.icon} className="h-4 w-4 [stroke-width:1.75]" />
                              </span>
                              {c.label}
                            </Link>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
