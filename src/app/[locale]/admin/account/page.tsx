import { changePassword } from "@/app/actions/operations";
import { Input, PageTitle, Saved, type SP } from "@/components/admin/fields";
import { getCurrentUser } from "@/lib/auth";
import { ready } from "@/lib/demo/store";

export default async function AdminAccount({ searchParams }: { searchParams: SP }) {
  await ready();
  const me = (await getCurrentUser())!;
  return (
    <div className="grid max-w-xl gap-6">
      <PageTitle title="내 계정" desc={`${me.name} · ${me.email}`} />
      <Saved sp={await searchParams} />
      {me.isDemo && !me.passwordChangedAt && <p className="rounded-lg bg-gold-soft px-4 py-3 text-sm text-gold-dark">지금은 공개된 데모 비밀번호를 쓰고 있습니다. 운영 모드로 바꾸기 전에 꼭 변경해 주세요.</p>}
      <form action={changePassword} className="card grid gap-4 p-6" data-testid="password-form">
        <h2 className="font-bold">비밀번호 변경</h2>
        <Input name="current" type="password" label="현재 비밀번호" autoComplete="current-password" required />
        <Input name="next" type="password" label="새 비밀번호" autoComplete="new-password" required minLength={10} help="10자 이상, 영문과 숫자 포함. 바꾸면 다른 기기에서는 로그아웃됩니다." />
        <Input name="confirm" type="password" label="새 비밀번호 확인" autoComplete="new-password" required />
        <button className="btn-navy">변경</button>
      </form>
    </div>
  );
}
