import { getTranslations } from "next-intl/server";
import { isDemoMode } from "@/lib/config";
import { isLiveMode, settings } from "@/lib/repo";

export async function DemoBanner() {
  if (isLiveMode() || (!isDemoMode() && !settings().demoDataEnabled)) return null;
  const t = await getTranslations("common");
  return (
    <div role="note" className="bg-gold-soft text-center text-[12.5px] font-medium text-gold-dark">
      <p className="container py-1.5"><strong className="mr-1.5 tracking-wider">DEMO</strong>{t("demoBanner")}</p>
    </div>
  );
}
