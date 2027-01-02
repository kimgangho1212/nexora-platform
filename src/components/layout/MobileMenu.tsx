"use client";

import { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import { ChevronDown, Menu, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { useSearchParams } from "next/navigation";
import { Link, usePathname } from "@/i18n/routing";
import { LanguageSwitcher } from "./LanguageSwitcher";
import { Icon } from "@/components/Icon";
import { cn } from "@/lib/utils";
import { categoryHref, useActiveMenu, type MenuCategory, type MenuItem } from "./MainNav";

export function MobileMenu({ items, cats, allLabel, industryLabel, loggedIn, isAdmin }: { items: MenuItem[]; cats: MenuCategory[]; allLabel: string; industryLabel: string; loggedIn: boolean; isAdmin: boolean }) {
  const [open, setOpen] = useState(false);
  const [expanded, setExpanded] = useState<string | null>(null);
  const { id: active, child: activeChild } = useActiveMenu(items);
  const t = useTranslations("nav");
  const tc = useTranslations("common");
  const pathname = usePathname();
  const sp = useSearchParams();
  useEffect(() => setOpen(false), [pathname, sp]);
  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => { document.body.style.overflow = ""; };
  }, [open]);
  return (
    <>
      <button type="button" className="grid h-11 w-11 place-items-center rounded-lg text-navy xl:hidden" aria-label={tc("menu")} aria-expanded={open} onClick={() => setOpen(true)}>
        <Menu className="h-6 w-6" />
      </button>
      {/* Portal: the header's backdrop-blur would otherwise trap this fixed panel inside the header box. */}
      {open && createPortal(
        <div className="fixed inset-0 z-50 xl:hidden" role="dialog" aria-modal="true">
          <div className="absolute inset-0 bg-navy-900/50" onClick={() => setOpen(false)} />
          <nav className="absolute right-0 top-0 flex h-full w-[min(84vw,360px)] flex-col bg-white shadow-lift">
            <div className="flex items-center justify-between border-b border-line px-5 py-4">
              <LanguageSwitcher />
              <button type="button" className="grid h-11 w-11 place-items-center" aria-label={tc("close")} onClick={() => setOpen(false)}>
                <X className="h-6 w-6" />
              </button>
            </div>
            <ul className="flex-1 overflow-y-auto px-3 py-3">
              {items.map((n) => {
                const isOpen = expanded === n.id;
                return (
                  <li key={n.id}>
                    <div className="flex items-center">
                      <Link
                        href={n.href}
                        aria-current={active === n.id ? "page" : undefined}
                        className={cn("flex min-h-[48px] flex-1 items-center rounded-lg px-3 text-[16px] font-semibold hover:bg-surface", active === n.id ? "text-gold-dark" : "text-navy")}
                      >
                        {n.label}
                      </Link>
                      {(n.dropdown || !!n.children?.length) && (
                        <button type="button" aria-expanded={isOpen} aria-label={`${n.label} ${allLabel}`} onClick={() => setExpanded(isOpen ? null : n.id)} className="grid h-12 w-12 place-items-center rounded-lg text-ink-subtle hover:bg-surface">
                          <ChevronDown className={cn("h-5 w-5 transition-transform", isOpen && "rotate-180 text-gold-dark")} aria-hidden />
                        </button>
                      )}
                    </div>
                    {isOpen && (
                      <div className="mb-2 ml-3 border-l-2 border-gold/40 pl-2" data-testid={`mobile-mega-${n.id}`}>
                        <ul>
                          {n.children?.map((c) => (
                            <li key={c.id}>
                              <Link href={c.href} onClick={() => setOpen(false)} aria-current={activeChild === c.id ? "page" : undefined} className={cn("flex min-h-[44px] items-center rounded-lg px-3 text-[15px] hover:bg-surface", activeChild === c.id ? "font-semibold text-gold-dark" : "text-ink")}>{c.label}</Link>
                            </li>
                          ))}
                        </ul>
                        {n.dropdown && (
                          <>
                            {!!n.children?.length && <p className="mt-2 px-3 text-xs font-semibold text-ink-subtle">{industryLabel}</p>}
                            <ul className="mt-1 grid grid-cols-2 gap-1">
                              {cats.map((c) => (
                                <li key={c.slug}>
                                  <Link href={categoryHref(n.href, c.slug)} className="flex min-h-[40px] items-center gap-2 rounded-lg px-2 text-[13.5px] text-ink hover:bg-surface">
                                    <Icon name={c.icon} className="h-4 w-4 shrink-0 text-gold-dark" />
                                    <span className="leading-tight">{c.label}</span>
                                  </Link>
                                </li>
                              ))}
                            </ul>
                          </>
                        )}
                      </div>
                    )}
                  </li>
                );
              })}
              <li><Link href="/experts" className="flex min-h-[48px] items-center rounded-lg px-3 text-[16px] font-semibold text-navy hover:bg-surface">{t("experts")}</Link></li>
            </ul>
            <div className="grid gap-2 border-t border-line p-4">
              <Link href="/consultation" className="btn-gold">{t("freeConsult")}</Link>
              {loggedIn ? (
                <>
                  <Link href={isAdmin ? "/admin" : "/dashboard"} className="btn-navy">{isAdmin ? t("admin") : t("dashboard")}</Link>
                </>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  <Link href="/login" className="btn-outline">{t("login")}</Link>
                  <Link href="/signup" className="btn-navy">{t("signup")}</Link>
                </div>
              )}
            </div>
          </nav>
        </div>,
        document.body,
      )}
    </>
  );
}
