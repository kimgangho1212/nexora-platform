import { Suspense } from "react";
import { Link } from "@/i18n/routing";
import { Flash } from "@/components/admin/site/Flash";
import { siteContent } from "@/lib/repo";
import { formatDate } from "@/lib/utils";
import { ready } from "@/lib/demo/store";

const TABS = [
  { href: "/admin/site", label: "히어로·슬라이드" },
  { href: "/admin/site/sections", label: "배경·색상·섹션" },
  { href: "/admin/site/buttons", label: "버튼·서비스 카드" },
  { href: "/admin/site/banners", label: "광고 배너" },
  { href: "/admin/site/images", label: "사진 교체" },
  { href: "/admin/site/media", label: "미디어 라이브러리" },
];

/** The parent /admin layout already checks the admin role on the server before rendering anything here. */
export default async function SiteCmsLayout({ children, params }: { children: React.ReactNode; params: Promise<{ locale: string }> }) {
  await ready();
  const { locale } = await params;
  const updated = siteContent().updatedAt;
  return (
    <div className="grid gap-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold">사이트 편집</h1>
          <p className="mt-1 text-sm text-ink-muted">홈 화면 문구·버튼·배경·사진과 광고 배너를 바꿉니다. 저장하면 사이트에 바로 반영됩니다. 이 화면과 저장 기능은 관리자와 직원만 쓸 수 있습니다.</p>
        </div>
        <div className="flex items-center gap-3 text-xs text-ink-subtle">
          {updated && <span>마지막 수정 {formatDate(updated, locale)}</span>}
          <a href="/" target="_blank" rel="noopener" className="btn-outline btn-sm">사이트 미리보기 ↗</a>
        </div>
      </div>
      <nav aria-label="사이트 편집 메뉴" className="-mx-1 overflow-x-auto">
        <ul className="flex gap-1 px-1">
          {TABS.map((t) => (
            <li key={t.href}><Link href={t.href} className="flex min-h-[40px] items-center whitespace-nowrap rounded-full border border-line bg-white px-4 text-sm font-semibold text-navy hover:border-gold" data-testid="cms-tab">{t.label}</Link></li>
          ))}
        </ul>
      </nav>
      <Suspense><Flash /></Suspense>
      {children}
    </div>
  );
}
