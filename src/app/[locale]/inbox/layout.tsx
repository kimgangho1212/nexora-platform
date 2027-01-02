import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { ArrowLeft, LayoutDashboard } from "lucide-react";
import { Link } from "@/i18n/routing";
import { canUseInbox, getCurrentUser } from "@/lib/auth";
import { isDemoMode } from "@/lib/config";
import { Logo } from "@/components/Logo";
import { ready } from "@/lib/demo/store";

export const metadata: Metadata = { robots: { index: false, follow: false }, title: "문의함 | NEXORA" };
export const dynamic = "force-dynamic";

/** Staff inbox: read and answer customer requests like a mailbox. Separate from the admin tables on purpose. */
export default async function InboxLayout({ children, params }: { children: React.ReactNode; params: Promise<{ locale: string }> }) {
  await ready();
  const { locale } = await params;
  setRequestLocale(locale);
  const user = await getCurrentUser();
  const prefix = locale === "ko" ? "" : "/" + locale;
  if (!user) redirect(`${prefix}/login?next=/inbox`);
  if (!canUseInbox(user)) redirect(`${prefix}/dashboard?forbidden=1`);
  return (
    <div className="flex min-h-screen flex-col bg-surface">
      <header className="sticky top-0 z-30 bg-navy-900 text-white">
        <div className="flex h-14 items-center gap-3 px-4 md:px-6">
          <Logo light className="h-7 sm:h-8" />
          <span className="h-5 w-px bg-white/20" aria-hidden />
          <p className="text-sm font-bold text-gold">문의함{isDemoMode() && <span className="ml-2 rounded bg-white/10 px-1.5 py-0.5 text-[10px] font-bold text-white/70">DEMO MODE</span>}</p>
          <span className="ml-auto hidden text-xs text-white/50 md:inline">{user.name} · {user.role === "admin" ? "관리자" : "직원"}</span>
          <nav className=" flex items-center gap-1 text-sm">
            <Link href="/admin" className="hidden min-h-[40px] items-center gap-1.5 rounded-lg px-3 text-white/70 hover:bg-white/10 hover:text-white sm:inline-flex"><LayoutDashboard className="h-4 w-4" aria-hidden />관리자</Link>
            <Link href="/" className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg px-3 text-white/70 hover:bg-white/10 hover:text-white"><ArrowLeft className="h-4 w-4" aria-hidden />사이트</Link>
          </nav>
        </div>
      </header>
      <main id="main" className="flex min-h-0 flex-1 flex-col">{children}</main>
    </div>
  );
}
