"use client";

import { Home, Search, LayoutGrid, MessageSquareText, UserRound } from "lucide-react";
import { useTranslations } from "next-intl";
import { Link, usePathname } from "@/i18n/routing";
import { cn } from "@/lib/utils";

const ITEMS = [
  { key: "home", href: "/", Icon: Home },
  { key: "companies", href: "/companies", Icon: Search },
  { key: "services", href: "/services", Icon: LayoutGrid },
  { key: "consult", href: "/consultation", Icon: MessageSquareText },
  { key: "mypage", href: "/dashboard", Icon: UserRound },
] as const;

export function BottomNav() {
  const t = useTranslations("bottomNav");
  const pathname = usePathname();
  return (
    <nav aria-label="Mobile" className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-white pb-[env(safe-area-inset-bottom)] md:hidden">
      <ul className="grid grid-cols-5">
        {ITEMS.map(({ key, href, Icon }) => {
          const active = href === "/" ? pathname === "/" : pathname.startsWith(href);
          return (
            <li key={key}>
              <Link href={href} aria-current={active ? "page" : undefined} className={cn("flex h-16 flex-col items-center justify-center gap-1 text-[11px] font-semibold", active ? "text-primary" : "text-ink-subtle")}>
                <Icon className="h-5 w-5" aria-hidden />
                {t(key)}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
