import { getLocale, getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { ShieldCheck } from "lucide-react";
import { Link } from "@/i18n/routing";
import { getCurrentUser } from "@/lib/auth";
import { logoutAction } from "@/app/actions/auth";
import { Logo } from "../Logo";
import { categories, navItems } from "@/lib/repo";
import { tr } from "@/lib/utils";
import { LanguageSwitcher } from "./LanguageSwitcher";
import { MobileMenu } from "./MobileMenu";
import { MainNav } from "./MainNav";

export async function Header() {
  const t = await getTranslations("nav");
  const user = await getCurrentUser();
  const locale = await getLocale();
  const menu = navItems().map((n) => ({ id: n.id, href: n.href, label: tr(n.label, locale), dropdown: !!n.dropdown }));
  // Product categories fill the 생산공장 / 도매업체 dropdowns; "other" and service categories stay out.
  const cats = categories()
    .filter((c) => (c.group ?? "product") === "product" && c.slug !== "other")
    .map((c) => ({ slug: c.slug, label: tr(c.name, locale), icon: c.icon }));
  const hint = { factories: t("megaFactories"), wholesale: t("megaWholesale") };
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-white/95 backdrop-blur supports-[backdrop-filter]:bg-white/85">
      <div className="container flex h-16 items-center gap-4">
        <Logo className="h-8 sm:h-11" />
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
          <Suspense fallback={null}><MobileMenu items={menu} cats={cats} allLabel={t("viewAll")} loggedIn={!!user} isAdmin={user?.role === "admin"} /></Suspense>
        </div>
      </div>
      {/* Second row on wide screens: room for every menu button the admin adds. */}
      <Suspense fallback={null}><MainNav items={menu} cats={cats} hint={hint} allLabel={t("viewAll")} /></Suspense>
    </header>
  );
}
