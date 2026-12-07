"use client";

import { Link, usePathname } from "@/i18n/routing";
import { cn } from "@/lib/utils";

export function NavLink({ href, children }: { href: string; children: React.ReactNode }) {
  const pathname = usePathname();
  const active = pathname === href || pathname.startsWith(href + "/");
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={cn(
        "relative flex h-12 items-center whitespace-nowrap px-2 text-[14.5px] font-semibold transition-colors",
        active ? "text-primary after:absolute after:inset-x-2 after:bottom-0 after:h-0.5 after:bg-gold" : "text-ink hover:text-primary",
      )}
    >
      {children}
    </Link>
  );
}
