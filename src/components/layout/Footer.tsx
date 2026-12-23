import { getLocale, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/routing";
import { settings } from "@/lib/repo";
import { canUseInbox, getCurrentUser } from "@/lib/auth";
import { SERVICES } from "@/lib/services";
import { tr } from "@/lib/utils";
import { Logo } from "../Logo";

export async function Footer() {
  const t = await getTranslations("footer");
  const tn = await getTranslations("nav");
  const locale = await getLocale();
  const s = settings();
  const user = await getCurrentUser();
  const biz = [
    s.ceo && `${t("ceo")}: ${s.ceo}`,
    s.bizRegNo && `${t("bizRegNo")}: ${s.bizRegNo}`,
    s.mailOrderNo && `${t("mailOrderNo")}: ${s.mailOrderNo}`,
    s.address && `${t("address")}: ${s.address}`,
    s.phone && `${t("phone")}: ${s.phone}`,
  ].filter(Boolean);
  return (
    <footer className="bg-navy-900 pb-24 text-white/75 md:pb-0">
      <div className="container grid gap-10 py-14 md:grid-cols-12">
        <div className="md:col-span-4">
          <Logo light layout="stacked" className="h-36" />
          <p className="mt-4 max-w-sm text-sm leading-7 text-white/65">{tr(s.companyIntro, locale)}</p>
          <p className="mt-3 text-sm italic text-gold">Your Business Partner in China</p>
        </div>
        <div className="md:col-span-3">
          <h2 className="mb-4 text-sm font-bold text-white">{t("services")}</h2>
          <ul className="grid gap-2 text-sm">
            {SERVICES.slice(0, 8).map((sv) => (
              <li key={sv.slug}><Link className="hover:text-white" href={`/${sv.slug}`}>{tr(sv.cardTitle, locale)}</Link></li>
            ))}
          </ul>
        </div>
        <div className="md:col-span-2">
          <h2 className="mb-4 text-sm font-bold text-white">{t("resources")}</h2>
          <ul className="grid gap-2 text-sm">
            <li><Link className="hover:text-white" href="/companies">{tn("companies")}</Link></li>
            <li><Link className="hover:text-white" href="/pricing">{tn("pricing")}</Link></li>
            <li><Link className="hover:text-white" href="/rates">{tn("rates")}</Link></li>
            <li><Link className="hover:text-white" href="/insights">{tn("insights")}</Link></li>
            <li><Link className="hover:text-white" href="/exhibitions">{tn("exhibitions")}</Link></li>
            <li><Link className="hover:text-white" href="/experts">{tn("experts")}</Link></li>
            <li><Link className="hover:text-white" href="/matching">{tn("matching")}</Link></li>
          </ul>
        </div>
        <div className="md:col-span-3">
          <h2 className="mb-4 text-sm font-bold text-white">{t("support")}</h2>
          <ul className="grid gap-2 text-sm">
            <li><Link className="hover:text-white" href="/support">{t("support")}</Link></li>
            <li>{t("email")}: {s.email ? <a className="hover:text-white" href={`mailto:${s.email}`}>{s.email}</a> : <span className="text-white/45">—</span>}</li>
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10">
        <div className="container flex flex-col gap-4 py-6 text-xs text-white/55 md:flex-row md:items-start md:justify-between">
          <div>
            <nav aria-label="Legal" className="mb-3 flex flex-wrap gap-x-4 gap-y-1 text-white/75">
              <Link className="hover:text-white" href="/about">{t("about")}</Link>
              <Link className="hover:text-white" href="/terms">{t("terms")}</Link>
              <Link className="font-bold text-white hover:text-gold" href="/privacy">{t("privacy")}</Link>
              <Link className="hover:text-white" href="/refund">{t("refund")}</Link>
              {canUseInbox(user) && <Link className="font-semibold text-gold hover:text-white" href="/admin" data-testid="footer-admin">{tn("admin")}</Link>}
            </nav>
            <p>{t("bizInfo")}: {biz.length ? biz.join(" · ") : t("bizInfoEmpty")}</p>
          </div>
          <p>{t("rights", { year: new Date().getFullYear() })}</p>
        </div>
      </div>
    </footer>
  );
}
