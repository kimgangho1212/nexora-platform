"use client";

import { useState, useEffect } from "react";
import { Menu, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { Link, usePathname } from "@/i18n/routing";
import { LanguageSwitcher } from "./LanguageSwitcher";

export function MobileMenu({ items, loggedIn, isAdmin }: { items: { id: string; href: string; label: string }[]; loggedIn: boolean; isAdmin: boolean }) {
  const [open, setOpen] = useState(false);
  const t = useTranslations("nav");
  const tc = useTranslations("common");
  const pathname = usePathname();
  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => { document.body.style.overflow = ""; };
  }, [open]);
  return (
    <>
      <button type="button" className="grid h-11 w-11 place-items-center rounded-lg text-navy xl:hidden" aria-label={tc("menu")} aria-expanded={open} onClick={() => setOpen(true)}>
        <Menu className="h-6 w-6" />
      </button>
      {open && (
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
              {items.map((n) => (
                <li key={n.id}>
                  <Link href={n.href} className="flex min-h-[48px] items-center rounded-lg px-3 text-[16px] font-semibold text-navy hover:bg-surface">
                    {n.label}
                  </Link>
                </li>
              ))}
              <li><Link href="/experts" className="flex min-h-[48px] items-center rounded-lg px-3 text-[16px] font-semibold text-navy hover:bg-surface">{t("experts")}</Link></li>
            </ul>
            <div className="grid gap-2 border-t border-line p-4">
              {loggedIn ? (
                <>
                  <Link href={isAdmin ? "/admin" : "/dashboard"} className="btn-navy">{isAdmin ? t("admin") : t("dashboard")}</Link>
                </>
              ) : (
                <>
                  <Link href="/login" className="btn-outline">{t("login")}</Link>
                  <Link href="/signup" className="btn-navy">{t("signup")}</Link>
                </>
              )}
            </div>
          </nav>
        </div>
      )}
    </>
  );
}
