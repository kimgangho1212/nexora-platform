import { useTranslations } from "next-intl";
import { Link } from "@/i18n/routing";

export default function NotFound() {
  const t = useTranslations("common");
  return (
    <div className="grid min-h-[60vh] place-items-center bg-surface px-4 text-center">
      <div><p className="font-mono text-5xl font-black text-gold">404</p><h1 className="mt-4 text-2xl font-bold">{t("notFound")}</h1><Link href="/" className="btn-navy mt-6">{t("goHome")}</Link></div>
    </div>
  );
}
