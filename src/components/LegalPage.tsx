import { getTranslations } from "next-intl/server";
import { AlertTriangle } from "lucide-react";
import { LEGAL } from "@/lib/legal";
import { tr } from "@/lib/utils";

export async function LegalPage({ doc, locale }: { doc: keyof typeof LEGAL; locale: string }) {
  const t = await getTranslations("legal");
  const d = LEGAL[doc];
  return (
    <div className="bg-white pb-20">
      <div className="border-b border-line bg-surface"><div className="container max-w-3xl py-10"><h1 className="text-[28px] font-extrabold">{tr(d.title, locale)}</h1></div></div>
      <div className="container max-w-3xl py-10">
        <p className="mb-8 flex gap-2 rounded-lg bg-gold-soft px-4 py-3 text-sm text-gold-dark"><AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />{t("draftNotice")}</p>
        {d.sections.map((s, i) => (
          <section key={i} className="mb-8"><h2 className="mb-2 text-lg font-bold">{tr(s.h, locale)}</h2><p className="leading-8 text-ink-muted">{tr(s.p, locale)}</p></section>
        ))}
      </div>
    </div>
  );
}
