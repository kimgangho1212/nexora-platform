import { getLocale, getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { Inbox, ShieldCheck } from "lucide-react";
import { Link } from "@/i18n/routing";
import { canUseInbox, getCurrentUser } from "@/lib/auth";
import { logoutAction } from "@/app/actions/auth";
import { Logo } from "../Logo";
import { categories, navItems } from "@/lib/repo";
import { tr } from "@/lib/utils";
import { db } from "@/lib/demo/store";
import { unreadForStaff } from "@/lib/inbox";
import { LanguageSwitcher } from "./LanguageSwitcher";
import { MobileMenu } from "./MobileMenu";
import { MainNav } from "./MainNav";

export async function Header() {
  const t = await getTranslations("nav");
  const user = await getCurrentUser();
  const locale = await getLocale();
  const menu = navItems().map((n) => ({ id: n.id, href: n.href, label: tr(n.label, locale), dropdown: !!n.dropdown, children: n.children?.map((c) => ({ id: c.id, href: c.href, label: tr(c.label, locale) })) }));
  // Product categories fill the company search dropdown; "other" and service categories stay out.
  const cats = categories()
    .filter((c) => (c.group ?? "product") === "product" && c.slug !== "other")
    .map((c) => ({ slug: c.slug, label: tr(c.name, locale), icon: c.icon }));
  const unread = canUseInbox(user) ? db().consultations.filter(unreadForStaff).length : 0;
  const hint = { about: t("megaAbout"), companies: t("megaCompanies"), services: t("megaServices"), pricing: t("megaPricing"), info: t("megaInfo"), support: t("megaSupport") };
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-white/95 backdrop-blur supports-[backdrop-filter]:bg-white/85">
      <div className="container flex h-16 items-center gap-4">
        <Logo className="h-8 sm:h-11" name="넥소라" />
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
          {!canUseInbox(user) && <Link href="/consultation" className="btn-gold btn-sm hidden sm:inline-flex" data-testid="header-consult">{t("freeConsult")}</Link>}
          {canUseInbox(user) && (
            <Link href="/inbox" className="btn-outline btn-sm relative" data-testid="header-inbox" aria-label={unread ? `문의함, 안 읽은 문의 ${unread}건` : "문의함"}>
              <Inbox className="h-4 w-4" aria-hidden /><span className="hidden sm:inline">문의함</span>
              {unread > 0 && <span className="absolute -right-1.5 -top-1.5 grid h-5 min-w-5 place-items-center rounded-full bg-gold px-1 text-[11px] font-bold text-navy-900">{unread > 99 ? "99+" : unread}</span>}
            </Link>
          )}
          {canUseInbox(user) && (
            <Link href="/admin" className="btn-gold btn-sm" data-testid="header-admin">
              <ShieldCheck className="h-4 w-4" aria-hidden />{t("admin")}
            </Link>
          )}
          <Suspense fallback={null}><MobileMenu items={menu} cats={cats} allLabel={t("viewAll")} industryLabel={t("byIndustry")} loggedIn={!!user} isAdmin={canUseInbox(user)} /></Suspense>
        </div>
      </div>
      {/* Second row on wide screens: room for every menu button the admin adds. */}
      <Suspense fallback={null}><MainNav items={menu} cats={cats} hint={hint} allLabel={t("viewAll")} industryLabel={t("byIndustry")} /></Suspense>
    </header>
  );
}
