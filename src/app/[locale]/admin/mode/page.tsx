import { CheckCircle2, CircleAlert } from "lucide-react";
import { setDemoData, setOperationMode } from "@/app/actions/operations";
import { PageTitle, Saved, type SP } from "@/components/admin/fields";
import { Link } from "@/i18n/routing";
import { getCurrentUser } from "@/lib/auth";
import { hasPrivateSessionSecret, isDatabaseMode } from "@/lib/config";
import { db, ready } from "@/lib/demo/store";
import { getProvider } from "@/lib/payments/provider";
import { isLiveMode } from "@/lib/repo";

export default async function AdminMode({ searchParams }: { searchParams: SP }) {
  await ready();
  const me = (await getCurrentUser())!;
  const owner = me.role === "admin";
  const live = isLiveMode();
  const d = db();
  const real = d.companies.filter((c) => !c.isDemo);
  const shown = real.filter((c) => c.isPublic && c.verification !== "unverified");
  const saved = isDatabaseMode() || !process.env.VERCEL;
  const checks = [
    { ok: !(me.isDemo && !me.passwordChangedAt), text: "관리자 비밀번호를 데모 비밀번호에서 바꿨습니다", must: true, href: "/admin/account" },
    { ok: hasPrivateSessionSecret(), text: "서버에 로그인 보안 키(SESSION_SECRET)가 설정되어 있습니다", must: true },
    { ok: saved, text: !saved ? "데이터베이스 연결이 필요합니다. 지금은 임시 저장소라 서버가 다시 시작되면 등록한 내용이 사라집니다" : "서버를 다시 시작해도 데이터가 남는 저장소를 쓰고 있습니다" },
    { ok: shown.length > 0, text: `확인된 실제 기업이 있습니다 (공개 가능 ${shown.length}곳 / 실제 등록 ${real.length}곳)`, href: "/admin/companies?kind=real" },
    { ok: !!(d.settings.email || d.settings.phone) && !!d.settings.bizRegNo, text: "연락처와 사업자 정보를 등록했습니다", href: "/admin/settings" },
    { ok: getProvider().live, text: "실제 결제가 연결되어 있습니다 (연결 전에는 운영 모드에서도 테스트 결제만 됩니다)" },
  ];
  return (
    <div className="grid gap-6">
      <PageTitle title="운영 모드" desc="데모와 실제 운영을 나누는 설정입니다. 모드를 바꿔도 데이터는 삭제되지 않습니다." />
      <Saved sp={await searchParams} />
      <section className="card grid gap-3 p-6">
        <p className="text-sm text-ink-muted">현재 모드</p>
        <p className="text-2xl font-extrabold" data-testid="current-mode">{live ? "운영 모드" : "데모 모드"}</p>
        <ul className="list-disc space-y-1 pl-5 text-sm leading-6 text-ink-muted">
          <li><strong>데모 모드:</strong> 가상 기업에 DEMO 표시를 붙여 함께 보여 줍니다. 가상 기업은 항상 &lsquo;미검증&rsquo;입니다.</li>
          <li><strong>운영 모드:</strong> 데모 기업·글·전시회와 데모 안내를 숨기고, &lsquo;기본 정보 확인&rsquo; 이상인 실제 기업만 보여 줍니다. 비밀번호를 바꾸지 않은 데모 계정은 로그인할 수 없습니다.</li>
        </ul>
      </section>
      <section className="card p-6">
        <h2 className="mb-3 font-bold">운영 전 확인</h2>
        <ul className="grid gap-2 text-sm">
          {checks.map((c) => (
            <li key={c.text} className="flex items-start gap-2">
              {c.ok ? <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-success" aria-label="완료" /> : <CircleAlert className="mt-0.5 h-4 w-4 shrink-0 text-gold-dark" aria-label="확인 필요" />}
              <span>{c.text}{c.must && <strong className="ml-1 text-xs text-gold-dark">필수</strong>}{!c.ok && c.href && <Link href={c.href} className="ml-2 font-semibold text-primary underline">바로 가기</Link>}</span>
            </li>
          ))}
        </ul>
      </section>
      {!owner ? <p className="rounded-lg bg-gold-soft px-4 py-3 text-sm text-gold-dark">운영 모드는 관리자만 바꿀 수 있어요.</p> : (
        <>
          <form action={setOperationMode} className="card grid gap-4 p-6">
            <h2 className="font-bold">{live ? "데모 모드로 바꾸기" : "운영 모드로 바꾸기"}</h2>
            <input type="hidden" name="mode" value={live ? "demo" : "live"} />
            {!live && <label className="flex items-start gap-2 text-sm"><input type="checkbox" name="confirm" required className="mt-0.5 h-4 w-4" />데모 자료가 숨겨지고 확인된 실제 정보만 공개된다는 점을 확인했습니다.</label>}
            <button className={live ? "btn-outline" : "btn-navy"} data-testid="switch-mode">{live ? "데모 모드로 전환" : "운영 모드로 전환"}</button>
          </form>
          {!live && (
            <form action={setDemoData} className="card flex flex-wrap items-center justify-between gap-4 p-6">
              <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="demoDataEnabled" defaultChecked={d.settings.demoDataEnabled} className="h-4 w-4" />데모 모드에서 가상 기업과 샘플 글 표시</label>
              <button className="btn-outline btn-sm">저장</button>
            </form>
          )}
        </>
      )}
    </div>
  );
}
