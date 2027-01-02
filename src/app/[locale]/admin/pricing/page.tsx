import { savePlanTerms, saveServicePrice } from "@/app/actions/operations";
import { Area, Input, PageTitle, Saved, type SP } from "@/components/admin/fields";
import { getCurrentUser } from "@/lib/auth";
import { db, ready } from "@/lib/demo/store";
import { servicePrices } from "@/lib/repo";
import { PLAN_TERM_KEYS } from "@/lib/types";
import { Link } from "@/i18n/routing";

const TERM = { scope: "업무 범위", support: "지원 시간", extra: "별도 비용", overage: "초과 업무" } as const;

export default async function AdminPricing({ searchParams }: { searchParams: SP }) {
  await ready();
  const owner = (await getCurrentUser())?.role === "admin";
  return (
    <div className="grid gap-6">
      <PageTitle title="요금 관리" desc="여기서 고친 금액은 이용요금, 단가표, 결제 화면, 단가표 PDF에 함께 반영됩니다. 모든 금액은 부가세 별도입니다." />
      <Saved sp={await searchParams} />
      {!owner && <p className="rounded-lg bg-gold-soft px-4 py-3 text-sm text-gold-dark" data-testid="pricing-locked">요금과 계약 조건은 관리자만 수정할 수 있어요.</p>}
      <section className="card p-5">
        <h2 className="mb-1 font-bold">건별 이용요금</h2>
        <p className="mb-4 text-sm text-ink-muted">금액을 비우면 사이트에 &lsquo;별도 견적&rsquo;으로 표시됩니다.</p>
        <ul className="grid gap-3">
          {servicePrices().map((p) => (
            <li key={p.key}>
              <form action={saveServicePrice} className="grid items-end gap-2 rounded-lg border border-line p-3 md:grid-cols-2 xl:grid-cols-[1.2fr_1.2fr_130px_90px_1.2fr_1.2fr_auto]" data-testid={`price-${p.key}`}>
                <input type="hidden" name="key" value={p.key} />
                <Input name="nameKo" label="항목 (한국어)" value={p.name.ko} disabled={!owner} />
                <Input name="nameZh" label="항목 (중국어)" value={p.name.zh} disabled={!owner} />
                <Input name="price" label="금액 (원)" value={p.price?.toLocaleString("ko-KR")} placeholder="별도 견적" inputMode="numeric" disabled={!owner} />
                <label className="flex min-h-[44px] items-center gap-2 text-sm"><input type="checkbox" name="from" defaultChecked={p.from} disabled={!owner} className="h-4 w-4" />부터</label>
                <Input name="noteKo" label="설명 (한국어)" value={p.note?.ko} disabled={!owner} />
                <Input name="noteZh" label="설명 (중국어)" value={p.note?.zh} disabled={!owner} />
                {owner && <button className="btn-outline btn-sm">저장</button>}
              </form>
            </li>
          ))}
        </ul>
      </section>
      <section id="terms" className="card scroll-mt-6 p-5">
        <h2 className="mb-1 font-bold">구독별 계약 조건</h2>
        <p className="mb-4 text-sm text-ink-muted">비워 둔 항목은 사이트에 &lsquo;협의 후 확정&rsquo;으로 표시됩니다. 월 가격과 이용 횟수는 <Link href="/admin/settings" className="font-semibold text-primary underline">홈페이지 설정</Link>에서 수정합니다.</p>
        <div className="grid gap-4">
          {db().plans.filter((p) => p.code !== "FREE").map((p) => (
            <form key={p.code} action={savePlanTerms} className="grid gap-3 rounded-lg border border-line p-4 md:grid-cols-2" data-testid={`terms-${p.code}`}>
              <h3 className="font-bold text-gold-dark md:col-span-2">{p.code}</h3>
              <input type="hidden" name="code" value={p.code} />
              {PLAN_TERM_KEYS.flatMap((k) => [
                <Area key={`${k}Ko`} name={`${k}Ko`} label={`${TERM[k]} (한국어)`} value={p.terms?.[k]?.ko} rows={2} disabled={!owner} />,
                <Area key={`${k}Zh`} name={`${k}Zh`} label={`${TERM[k]} (중국어)`} value={p.terms?.[k]?.zh} rows={2} disabled={!owner} />,
              ])}
              {owner && <button className="btn-navy btn-sm w-fit">{p.code} 저장</button>}
            </form>
          ))}
        </div>
      </section>
    </div>
  );
}
