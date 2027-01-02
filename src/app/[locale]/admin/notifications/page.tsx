import { markNotificationsRead } from "@/app/actions/operations";
import { PageTitle } from "@/components/admin/fields";
import { Link } from "@/i18n/routing";
import { getCurrentUser } from "@/lib/auth";
import { db, ready } from "@/lib/demo/store";

export default async function AdminNotifications() {
  await ready();
  const me = (await getCurrentUser())!;
  const list = db().notifications.slice(0, 100);
  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <PageTitle title="알림" desc="새 상담이 접수되면 여기에 표시됩니다. 고객 연락처는 상담 상세 화면에서만 볼 수 있습니다." />
        {list.some((n) => !n.readBy.includes(me.id)) && <form action={markNotificationsRead}><button className="btn-outline btn-sm">모두 읽음</button></form>}
      </div>
      {list.length === 0 && <p className="card p-8 text-center text-sm text-ink-muted">새 알림이 없습니다.</p>}
      <ul className="grid gap-2">
        {list.map((n) => {
          const unread = !n.readBy.includes(me.id);
          return (
            <li key={n.id} className={`card flex flex-wrap items-center gap-3 p-4 text-sm ${unread ? "border-gold" : "opacity-75"}`} data-testid="notification">
              {unread && <span className="h-2 w-2 rounded-full bg-gold" aria-label="읽지 않음" />}
              <Link href={n.href} className="font-semibold text-navy hover:underline">{n.title}</Link>
              <time dateTime={n.at} className="ml-auto text-xs text-ink-subtle">{new Date(n.at).toLocaleString("ko-KR", { timeZone: "Asia/Seoul" })}</time>
              {unread && <form action={markNotificationsRead}><input type="hidden" name="id" value={n.id} /><button className="text-xs font-semibold text-primary hover:underline">읽음</button></form>}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
