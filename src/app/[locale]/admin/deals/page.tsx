import { getTranslations } from "next-intl/server";
import { PageTitle } from "@/components/admin/fields";
import { Link } from "@/i18n/routing";
import { DEAL_LABEL } from "@/lib/deals";
import { db, ready } from "@/lib/demo/store";
import { DEAL_STAGES } from "@/lib/types";
import { formatDate } from "@/lib/utils";

export default async function AdminDeals({ params }: { params: Promise<{ locale: string }> }) {
  await ready();
  const { locale } = await params;
  const ts = await getTranslations("consult.services");
  const list = db().consultations.filter((c) => c.deal && c.deal.stage !== "none");
  return (
    <div className="grid gap-6">
      <PageTitle title="견적·계약 진행" desc="상담 상세 화면에서 견적·계약 단계를 지정하면 여기에 모입니다. 금액과 결제 요청은 상담 상세와 결제 관리에서 처리합니다." />
      <div className="grid gap-4 lg:grid-cols-3">
        {DEAL_STAGES.filter((s) => s !== "none").map((s) => {
          const items = list.filter((c) => c.deal!.stage === s);
          return (
            <section key={s} className="card p-4" data-testid={`deal-${s}`}>
              <h2 className="flex items-center justify-between border-b border-line pb-2 text-sm font-bold">{DEAL_LABEL[s]}<span className="text-ink-subtle">{items.length}</span></h2>
              <ul className="mt-3 grid gap-2">
                {items.map((c) => (
                  <li key={c.id}><Link href={`/admin/consultations/${c.id}`} className="block rounded-lg border border-line p-3 text-sm hover:border-gold">
                    <span className="font-bold text-navy">{c.company || c.name}</span>
                    <span className="mt-0.5 block text-xs text-ink-subtle">{ts.has(c.service) ? ts(c.service) : c.service} · {c.ticket}</span>
                    {c.deal!.contractDate && <span className="mt-1 block text-xs font-semibold text-gold-dark">계약일 {formatDate(c.deal!.contractDate, locale)}</span>}
                    {c.deal!.note && <span className="mt-1 line-clamp-2 block text-xs text-ink-muted">{c.deal!.note}</span>}
                  </Link></li>
                ))}
                {items.length === 0 && <li className="py-2 text-xs text-ink-subtle">없음</li>}
              </ul>
            </section>
          );
        })}
      </div>
    </div>
  );
}
