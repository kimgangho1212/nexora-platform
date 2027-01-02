import { Link } from "@/i18n/routing";
import { siteContent } from "@/lib/repo";
import { bannerOp } from "@/app/actions/site";
import { RowOps } from "@/components/admin/site/Fields";
import { BANNER_PLACEMENTS, PLACEMENT_LABELS } from "@/lib/site/types";
import { ready } from "@/lib/demo/store";

export default async function AdminBanners() {
  await ready();
  const all = [...siteContent().banners].sort((a, b) => a.order - b.order);
  const today = new Date().toISOString().slice(0, 10);
  return (
    <div className="grid gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-ink-muted">광고·이벤트 배너를 등록하고 위치·기간·순서를 정합니다. 게시 기간이 지나면 자동으로 내려갑니다.</p>
        <Link href="/admin/site/banners/new" className="btn-navy btn-sm" data-testid="new-banner">+ 배너 등록</Link>
      </div>
      {all.length === 0 && <p className="card p-8 text-center text-ink-muted">등록된 배너가 없습니다.</p>}
      {BANNER_PLACEMENTS.map((p) => {
        const list = all.filter((b) => b.placement === p);
        if (!list.length) return null;
        return (
          <section key={p} className="grid gap-3">
            <h2 className="font-bold">{PLACEMENT_LABELS[p]} <span className="text-sm font-medium text-ink-subtle">({list.length})</span></h2>
            <ul className="grid gap-3">
              {list.map((b, i) => {
                const live = b.enabled && (!b.startDate || b.startDate <= today) && (!b.endDate || b.endDate >= today);
                const status = !b.enabled ? "중지" : live ? "게시 중" : b.startDate && b.startDate > today ? "예약" : "기간 종료";
                return (
                  <li key={b.id} className="card grid items-center gap-4 p-4 md:grid-cols-[220px_1fr_auto]" data-testid="banner-row">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={b.image} alt="" className="aspect-[4/1] w-full rounded-lg bg-surface object-cover" />
                    <div className="grid gap-1 text-sm">
                      <p className="font-bold text-navy">{b.name} <span className={`ml-1 rounded px-2 py-0.5 text-xs font-bold ${live ? "bg-emerald-50 text-success" : "bg-surface text-ink-subtle"}`}>{status}</span>{b.showAdLabel && <span className="ml-1 rounded bg-navy-900 px-1.5 py-0.5 text-[10px] font-bold text-white">AD</span>}</p>
                      <p className="text-xs text-ink-subtle">{b.startDate || b.endDate ? `${b.startDate ?? "…"} ~ ${b.endDate ?? "…"}` : "기간 제한 없음"} · {b.href ? <span className="font-mono">{b.href}</span> : "링크 없음"}</p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Link href={`/admin/site/banners/${b.id}`} className="btn-outline btn-sm min-h-[32px] text-xs">수정</Link>
                      <form action={bannerOp}><input type="hidden" name="id" value={b.id} /><input type="hidden" name="op" value="toggle" /><button className="btn-outline btn-sm min-h-[32px] text-xs" data-testid="banner-toggle">{b.enabled ? "중지" : "게시"}</button></form>
                      <RowOps action={bannerOp} id={b.id} first={i === 0} last={i === list.length - 1} />
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
