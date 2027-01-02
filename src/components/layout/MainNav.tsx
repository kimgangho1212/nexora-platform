"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowRight, ChevronDown } from "lucide-react";
import { Link, usePathname } from "@/i18n/routing";
import { useSearchParams } from "next/navigation";
import { Icon } from "@/components/Icon";
import { cn } from "@/lib/utils";

export interface MenuLink { id: string; href: string; label: string }
export interface MenuItem extends MenuLink { dropdown?: boolean; children?: MenuLink[] }
export interface MenuCategory { slug: string; label: string; icon: string }

/** Join a base href and a category slug, keeping any query the base already has. */
export function categoryHref(base: string, slug: string) {
  return `${base}${base.includes("?") ? "&" : "?"}category=${encodeURIComponent(slug)}`;
}

/**
 * Pick the menu button (and sub-menu link) that matches the current page. A link whose href carries a query
 * (e.g. /companies?category=used-cars) wins over a plain one with the same path. "#…" parts are ignored.
 */
export function useActiveMenu(items: MenuItem[]): { id: string | null; child: string | null } {
  const pathname = usePathname();
  const sp = useSearchParams();
  const scoreOf = (href: string) => {
    const [path, qs] = href.split("#")[0].split("?");
    const exact = pathname === path;
    if (!(exact || (path !== "/" && pathname.startsWith(path + "/")))) return 0;
    if (!qs) return exact ? 2 : 1;
    let ok = true;
    new URLSearchParams(qs).forEach((v, k) => { if (sp.get(k) !== v) ok = false; });
    return ok ? 3 : 0;
  };
  let best = { id: null as string | null, child: null as string | null };
  let bestScore = 0;
  for (const n of items) {
    for (const link of n.children?.length ? n.children : [n]) {
      const s = scoreOf(link.href);
      if (s > bestScore) { bestScore = s; best = { id: n.id, child: link === n ? null : link.id }; }
    }
    const own = scoreOf(n.href);
    if (own > bestScore) { bestScore = own; best = { id: n.id, child: null }; }
  }
  return best;
}

/** Desktop main menu (second header row). Buttons open their sub-menu; those flagged `dropdown` also list the industry categories. */
export function MainNav({ items, cats, hint, allLabel, industryLabel }: { items: MenuItem[]; cats: MenuCategory[]; hint: Record<string, string>; allLabel: string; industryLabel: string }) {
  const { id: active, child: activeChild } = useActiveMenu(items);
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
  const opens = (n: MenuItem) => !!n.dropdown || !!n.children?.length;

  return (
    <nav aria-label="Main" className="relative hidden border-t border-line xl:block">
      <ul className="container flex items-center justify-center gap-1 overflow-x-auto [scrollbar-width:none] 2xl:gap-6">
        {items.map((n) => {
          const isActive = active === n.id;
          const isOpen = open === n.id;
          return (
            <li key={n.id} onMouseEnter={opens(n) ? () => enter(n.id) : undefined} onMouseLeave={opens(n) ? leave : undefined}>
              <span className="flex items-center">
                <Link
                  href={n.href}
                  aria-current={isActive ? "page" : undefined}
                  className={cn(
                    "relative flex h-12 items-center whitespace-nowrap px-4 text-[15px] font-semibold transition-colors",
                    opens(n) && "pr-1",
                    isActive || isOpen ? "text-primary" : "text-ink hover:text-primary",
                    isActive && "after:absolute after:inset-x-4 after:bottom-0 after:h-0.5 after:bg-gold",
                  )}
                >
                  {n.label}
                </Link>
                {opens(n) && (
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
              {opens(n) && isOpen && (
                // Positioned against <nav>, so the list's horizontal overflow does not clip it.
                <div id={`mega-${n.id}`} className="absolute inset-x-0 top-full z-50 border-t-2 border-gold bg-white shadow-lift" data-testid={`mega-${n.id}`}>
                  <div className="container grid gap-8 py-7 lg:grid-cols-[240px_1fr]">
                    <div className="relative overflow-hidden rounded-2xl bg-navy-900 p-6 text-white">
                      <span aria-hidden className="svc-grid absolute inset-0 bg-[radial-gradient(rgb(255_255_255/0.08)_1px,transparent_1px)] [background-size:16px_16px] [mask-image:linear-gradient(160deg,black,transparent_80%)]" />
                      <span aria-hidden className="svc-glow absolute -right-16 -top-16 h-40 w-40 rounded-full bg-gold/20 blur-3xl" />
                      <p className="relative text-xs font-semibold uppercase tracking-[0.2em] text-gold">NEXORA</p>
                      <p className="relative mt-2 text-xl font-extrabold">{n.label}</p>
                      <p className="relative mt-2 text-sm leading-6 text-white/65">{hint[n.id] ?? ""}</p>
                      <Link href={n.href} className="relative mt-5 inline-flex items-center gap-1 text-sm font-semibold text-gold hover:text-gold-hover">
                        {allLabel}<ArrowRight className="h-4 w-4" aria-hidden />
                      </Link>
                    </div>
                    <div>
                      {!!n.children?.length && (
                        <ul className="grid grid-cols-3 gap-x-4 gap-y-1 2xl:grid-cols-4">
                          {n.children.map((c) => (
                            <li key={c.id}>
                              <Link
                                href={c.href}
                                onClick={() => setOpen(null)}
                                aria-current={activeChild === c.id ? "page" : undefined}
                                className={cn(
                                  "group flex min-h-[48px] items-center gap-2 rounded-lg px-3 text-[15px] font-semibold transition-colors",
                                  activeChild === c.id ? "bg-gold-soft text-gold-dark" : "text-navy hover:bg-surface hover:text-primary",
                                )}
                              >
                                <span aria-hidden className="h-1.5 w-1.5 shrink-0 rounded-full bg-gold/50 transition-colors group-hover:bg-gold" />
                                {c.label}
                              </Link>
                            </li>
                          ))}
                        </ul>
                      )}
                      {n.dropdown && (
                        <div className={cn(!!n.children?.length && "mt-5 border-t border-line pt-4")}>
                          {!!n.children?.length && <p className="mb-2 px-3 text-xs font-semibold text-ink-subtle">{industryLabel}</p>}
                          <ul className="grid max-h-[240px] grid-cols-4 gap-x-2 overflow-y-auto 2xl:grid-cols-5">
                            {cats.map((c) => {
                              const on = isActive && current === c.slug;
                              return (
                                <li key={c.slug}>
                                  <Link
                                    href={categoryHref(n.href, c.slug)}
                                    className={cn(
                                      "group flex min-h-[38px] items-center gap-2 rounded-lg px-3 text-[13.5px] font-medium transition-colors",
                                      on ? "bg-gold-soft text-gold-dark" : "text-ink-muted hover:bg-surface hover:text-primary",
                                    )}
                                  >
                                    <Icon name={c.icon} className="h-4 w-4 shrink-0 text-gold-dark [stroke-width:1.75]" />
                                    {c.label}
                                  </Link>
                                </li>
                              );
                            })}
                          </ul>
                        </div>
                      )}
                    </div>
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
