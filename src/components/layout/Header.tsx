import { getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { ShieldCheck } from "lucide-react";
import { Link } from "@/i18n/routing";
import { getCurrentUser } from "@/lib/auth";
import { logoutAction } from "@/app/actions/auth";
import { Logo } from "../Logo";
import { NAV_ITEMS } from "./nav";
import { LanguageSwitcher } from "./LanguageSwitcher";
import { MobileMenu } from "./MobileMenu";
import { NavLink } from "./NavLink";

export async function Header() {
  const t = await getTranslations("nav");
  const user = await getCurrentUser();
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-white/95 backdrop-blur supports-[backdrop-filter]:bg-white/85">
      <div className="container flex h-16 items-center gap-4">
        <Logo />
        <nav aria-label="Main" className="hidden flex-1 xl:block">
          <ul className="flex items-center gap-0.5">
            {NAV_ITEMS.map((n) => (
              <li key={n.key}>
                <NavLink href={n.href}>{t(n.key)}</NavLink>
              </li>
            ))}
          </ul>
        </nav>
        <div className="ml-auto flex items-center gap-2">
          <div className="hidden md:block">
            <Suspense fallback={null}><LanguageSwitcher /></Suspense>
          </div>
          <div className="hidden items-center gap-2 xl:flex">
            {user ? (
              <>
                <Link href="/dashboard" className="btn-outline btn-sm">{t("dashboard")}</Link>
                <form action={logoutAction}>
                  <button className="btn-sm btn text-ink-muted hover:text-navy" type="submit">{t("logout")}</button>
                </form>
              </>
            ) : (
              <>
                <Link href="/login" className="btn-sm btn text-navy hover:text-primary">{t("login")}</Link>
                <Link href="/signup" className="btn-navy btn-sm">{t("signup")}</Link>
              </>
            )}
          </div>
          {user?.role === "admin" && (
            <Link href="/admin" className="btn-gold btn-sm" data-testid="header-admin">
              <ShieldCheck className="h-4 w-4" aria-hidden />{t("admin")}
            </Link>
          )}
          <Suspense fallback={null}><MobileMenu loggedIn={!!user} isAdmin={user?.role === "admin"} /></Suspense>
        </div>
      </div>
    </header>
  );
}
