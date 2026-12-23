import { db } from "@/lib/demo/store";
import { updateMember } from "@/app/actions/admin";
import { formatDate } from "@/lib/utils";
import { getCurrentUser } from "@/lib/auth";

const ROLE = { individual: "개인", kr_company: "한국 기업", cn_company: "중국 기업", expert: "전문가", staff: "직원", admin: "관리자" } as const;
const APPROVAL = { none: "—", pending: "승인 대기", approved: "승인", rejected: "반려" } as const;

export default async function AdminMembers({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<{ q?: string; role?: string }> }) {
  const { locale } = await params;
  const { q = "", role = "" } = await searchParams;
  const owner = (await getCurrentUser())?.role === "admin";
  const needle = q.toLowerCase();
  const list = db().users.filter((u) => (!role || u.role === role) && (!needle || [u.email, u.name, u.companyName ?? ""].join(" ").toLowerCase().includes(needle)));
  const op = (id: string, o: string, label: string, cls = "btn-outline") => (
    <form action={updateMember}><input type="hidden" name="id" value={id} /><input type="hidden" name="op" value={o} /><button className={`${cls} btn-sm min-h-[32px] px-2 text-xs`}>{label}</button></form>
  );
  return (
    <div className="grid gap-5">
      <h1 className="text-2xl font-extrabold">회원 관리</h1>
      <form role="search" className="flex flex-wrap gap-2">
        <input name="q" defaultValue={q} placeholder="이메일, 이름, 회사명" className="input max-w-sm" />
        <select name="role" defaultValue={role} className="input w-auto"><option value="">전체 유형</option>{Object.entries(ROLE).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
        <button className="btn-navy btn-sm">검색</button>
      </form>
      <div className="card overflow-x-auto">
        <table className="w-full min-w-[860px] text-left text-sm">
          <thead className="bg-surface text-xs text-ink-subtle"><tr><th className="px-4 py-3">회원</th><th className="px-4 py-3">유형</th><th className="px-4 py-3">회사 / 사업자번호</th><th className="px-4 py-3">승인</th><th className="px-4 py-3">가입일</th><th className="px-4 py-3">관리</th></tr></thead>
          <tbody className="divide-y divide-line">
            {list.map((u) => (
              <tr key={u.id}>
                <td className="px-4 py-3"><span className="font-semibold">{u.name}</span>{u.isDemo && <span className="ml-1 rounded bg-gold-soft px-1.5 text-[11px] font-bold text-gold-dark">DEMO</span>}<br /><span className="text-xs text-ink-subtle">{u.email}</span></td>
                <td className="px-4 py-3">{ROLE[u.role]}</td>
                <td className="px-4 py-3">{u.companyName ?? "—"}<br /><span className="text-xs text-ink-subtle">{u.bizRegNo ?? ""}</span></td>
                <td className="px-4 py-3">{APPROVAL[u.approval]}{u.suspended && <span className="ml-1 font-bold text-danger">이용 제한</span>}</td>
                <td className="px-4 py-3 text-ink-subtle">{formatDate(u.createdAt, locale)}</td>
                <td className="px-4 py-3">
                  {u.role !== "admin" && (owner || u.role !== "staff") && (
                    <div className="flex flex-wrap gap-1">
                      {u.approval === "pending" && <>{op(u.id, "approve", "승인", "btn-navy")}{op(u.id, "reject", "반려")}</>}
                      {u.suspended ? op(u.id, "unsuspend", "제한 해제") : op(u.id, "suspend", "이용 제한")}
                      {owner && (u.role === "staff" ? op(u.id, "unstaff", "직원 해제") : op(u.id, "staff", "직원으로 지정"))}
                    </div>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-xs text-ink-subtle">직원으로 지정하면 문의함(/inbox)에서 고객과 대화하고 고객의 구독·결제 내역을 볼 수 있어요. 관리자 페이지도 쓸 수 있지만, 요금제 가격·환불·입금 확인·견적 금액 같은 금액 작업과 회사 전체 매출은 볼 수 없어요. 직원 지정·해제는 관리자만 할 수 있어요. 직원 해제 시 일반 개인 회원으로 돌아갑니다. 관리자 권한은 회원가입·프로필 수정으로 부여할 수 없으며, 운영 환경에서는 Supabase에서 서비스 키로만 지정합니다.</p>
    </div>
  );
}
