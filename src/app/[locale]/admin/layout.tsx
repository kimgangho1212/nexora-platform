import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { LayoutDashboard, MessagesSquare, Building2, Upload, FileText, Users, Settings, ArrowLeft, CreditCard, CalendarDays, LayoutList, Inbox, Palette, Bell, Handshake, Tags, Megaphone, QrCode, IdCard, ToggleRight, KeyRound } from "lucide-react";
import { Link } from "@/i18n/routing";
import { getCurrentUser, isStaffOrAdmin } from "@/lib/auth";
import { isLiveMode } from "@/lib/repo";
import { unreadNotifications } from "@/lib/notify";
import { Logo } from "@/components/Logo";
import { logoutAction } from "@/app/actions/auth";
import { ready } from "@/lib/demo/store";

export const metadata: Metadata = { robots: { index: false, follow: false }, title: "NEXORA Admin" };
export const dynamic = "force-dynamic";

export default async function AdminLayout({ children, params }: { children: React.ReactNode; params: Promise<{ locale: string }> }) {
  await ready();
  const { locale } = await params;
  setRequestLocale(locale);
  const user = await getCurrentUser();
  // Server-side role check. Non-admins never receive admin HTML.
  if (!user) redirect(`${locale === "ko" ? "" : "/" + locale}/login?next=/admin`);
  if (!isStaffOrAdmin(user)) redirect(`${locale === "ko" ? "" : "/" + locale}/dashboard?forbidden=1`);
  const t = await getTranslations("admin");
  const tn = await getTranslations("nav");
  const items = [
    { href: "/admin", label: t("dashboard"), Icon: LayoutDashboard },
    { href: "/admin/notifications", label: "알림", Icon: Bell },
    { href: "/inbox", label: "문의함 (답장)", Icon: Inbox },
    { href: "/admin/consultations", label: t("consultations"), Icon: MessagesSquare },
    { href: "/admin/deals", label: "견적·계약 진행", Icon: Handshake },
    { href: "/admin/payments", label: t("payments"), Icon: CreditCard },
    { href: "/admin/pricing", label: "요금 관리", Icon: Tags },
    { href: "/admin/companies", label: t("companies"), Icon: Building2 },
    { href: "/admin/companies/upload", label: t("upload"), Icon: Upload },
    { href: "/admin/exhibitions", label: t("exhibitions"), Icon: CalendarDays },
    { href: "/admin/qr", label: "QR코드 상담", Icon: QrCode },
    { href: "/admin/about", label: "회사소개 관리", Icon: IdCard },
    { href: "/admin/notices", label: "공지사항", Icon: Megaphone },
    { href: "/admin/site", label: t("site"), Icon: Palette },
    { href: "/admin/structure", label: t("structure"), Icon: LayoutList },
    { href: "/admin/content", label: t("content"), Icon: FileText },
    { href: "/admin/members", label: t("members"), Icon: Users },
    { href: "/admin/settings", label: t("settings"), Icon: Settings },
    { href: "/admin/mode", label: "운영 모드", Icon: ToggleRight },
    { href: "/admin/account", label: "내 계정", Icon: KeyRound },
  ];
  const unread = unreadNotifications(user.id);
  return (
    <div className="min-h-screen bg-surface lg:grid lg:grid-cols-[240px_1fr]">
      <aside className="border-b border-white/10 bg-navy-900 text-white lg:sticky lg:top-0 lg:h-screen lg:overflow-y-auto lg:border-b-0">
        <div className="flex items-center justify-between px-5 py-4 lg:block">
          <Logo light className="h-9" />
          <p className="mt-1 hidden text-xs text-gold lg:block">{t("title")} {user.role === "staff" && "· 직원"} {isLiveMode() ? "· 운영 모드" : "· DEMO MODE"}</p>
        </div>
        <nav aria-label="Admin" className="overflow-x-auto px-3 pb-3">
          <ul className="flex gap-1 lg:grid">
            {items.map(({ href, label, Icon }) => (
              <li key={href}><Link href={href} className="flex min-h-[44px] items-center gap-2.5 whitespace-nowrap rounded-lg px-3 text-sm font-semibold text-white/80 hover:bg-white/10 hover:text-white"><Icon className="h-4 w-4 text-gold" aria-hidden />{label}{href === "/admin/notifications" && unread > 0 && <span className="rounded-full bg-gold px-1.5 text-xs font-bold text-navy-900" data-testid="unread-count">{unread}</span>}</Link></li>
            ))}
          </ul>
        </nav>
        <div className="hidden gap-1 px-3 lg:grid">
          <Link href="/" className="flex min-h-[40px] items-center gap-2 rounded-lg px-3 text-sm text-white/60 hover:text-white"><ArrowLeft className="h-4 w-4" aria-hidden />{t("backToSite")}</Link>
          <form action={logoutAction}><button className="min-h-[40px] px-3 text-sm text-white/60 hover:text-white">{tn("logout")}</button></form>
        </div>
      </aside>
      <main id="main" className="min-w-0 p-4 md:p-8">{children}</main>
    </div>
  );
}
