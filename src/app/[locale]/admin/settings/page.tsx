import { db, ready } from "@/lib/demo/store";
import { SEARCH_KEYWORD_RESEARCH } from "@/lib/demo/reference";
import { Link } from "@/i18n/routing";
import { ImagePicker } from "@/components/admin/site/ImagePicker";
import { mediaUrl } from "@/lib/site/media";
import { savePlan, saveSettings } from "@/app/actions/admin";
import { getCurrentUser } from "@/lib/auth";

export default async function AdminSettings() {
  await ready();
  const owner = (await getCurrentUser())?.role === "admin";
  const s = db().settings;
  const f = (name: string, label: string, v: string | null, help?: string) => (
    <label className="grid gap-1 text-sm"><span className="label mb-0">{label}</span><input name={name} defaultValue={v ?? ""} className="input" />{help && <span className="text-xs text-ink-subtle">{help}</span>}</label>
  );
  return (
    <div className="grid gap-6">
      <h1 className="text-2xl font-extrabold">홈페이지 설정</h1>
      <p className="rounded-lg border border-gold/40 bg-gold-soft px-4 py-3 text-sm text-gold-dark">⚖️ 이용약관, 개인정보처리방침, 환불정책은 초안입니다. 실제 운영 전 반드시 법률 검토를 받으세요. 사업자 정보·연락처는 확인된 정보만 입력하세요 (비워두면 사이트에 표시되지 않습니다).</p>
      <form action={saveSettings} className="card grid gap-4 p-6 md:grid-cols-2">
        <h2 className="font-bold md:col-span-2">회사 정보</h2>
        <label className="grid gap-1 text-sm"><span className="label mb-0">회사 소개 (한국어)</span><textarea name="introKo" rows={4} defaultValue={s.companyIntro.ko} className="input py-2" /></label>
        <label className="grid gap-1 text-sm"><span className="label mb-0">회사 소개 (中文)</span><textarea name="introZh" rows={4} defaultValue={s.companyIntro.zh} className="input py-2" /></label>
        {f("email", "이메일", s.email)}{f("phone", "전화", s.phone)}{f("ceo", "대표자", s.ceo)}{f("bizRegNo", "사업자등록번호", s.bizRegNo)}{f("mailOrderNo", "통신판매업 신고번호", s.mailOrderNo)}{f("address", "주소", s.address)}
        <h2 className="mt-4 font-bold md:col-span-2">상담 채널</h2>
        <p className="-mt-2 text-xs text-ink-subtle md:col-span-2">실제로 응대할 수 있는 연락처만 넣어 주세요. 비워 두면 사이트에 나오지 않습니다.</p>
        {f("kakaoUrl", "카카오톡 채널 주소", s.kakaoUrl, "https://pf.kakao.com/ 으로 시작하는 주소")}{f("wechatId", "위챗 ID", s.wechatId)}
        <ImagePicker name="wechatQr" label="위챗 QR 코드 이미지" defaultValue={s.wechatQr} media={db().media.map((m) => ({ url: mediaUrl(m), name: m.originalName, width: m.width, height: m.height }))} />
        <h2 className="mt-4 font-bold md:col-span-2">검색엔진 인증</h2>
        {f("naverVerification", "네이버 서치어드바이저 content 값", s.naverVerification, "<meta name=\"naver-site-verification\" content=\"…\"> 의 content")}
        {f("googleVerification", "구글 서치콘솔 content 값", s.googleVerification, "<meta name=\"google-site-verification\" content=\"…\"> 의 content")}
        <h2 className="mt-4 font-bold md:col-span-2">전시회 공개 범위</h2>
        <label className="flex items-center gap-2 text-sm md:col-span-2"><input type="checkbox" name="exhibitionsPublic" defaultChecked={s.exhibitionsPublic} className="h-4 w-4" /> 로그인하지 않은 방문자에게도 박람회 정보를 공개합니다 (끄면 승인된 기업회원만 볼 수 있습니다)</label>
        <button className="btn-navy md:col-span-2">저장</button>
      </form>

      <section className="card p-6">
        <h2 className="mb-3 font-bold">구독 상품</h2>
        <p className="mb-3 text-sm text-ink-muted">건별 요금과 구독별 계약 조건은 <Link href="/admin/pricing" className="font-semibold text-primary underline">요금 관리</Link>에서 수정합니다.</p>
        {!owner && <p className="mb-3 text-sm text-gold-dark" data-testid="plans-locked">가격·할인율 수정은 관리자만 할 수 있어요.</p>}
        <div className="grid gap-3">
          {db().plans.map((p) => (
            <form key={p.code} action={savePlan} className="grid items-end gap-2 rounded-lg border border-line p-3 text-sm md:grid-cols-[120px_1fr_1fr_1fr_auto_auto_auto]">
              <input type="hidden" name="code" value={p.code} /><strong>{p.code}</strong>
              <label className="grid gap-1"><span className="text-xs text-ink-subtle">월 가격(원)</span><input name="price" defaultValue={p.price} className="input" disabled={!owner} /></label>
              <label className="grid gap-1"><span className="text-xs text-ink-subtle">월 기본조사 횟수</span><input name="quota" defaultValue={p.monthlyInvestigations} className="input" disabled={!owner} /></label>
              <label className="grid gap-1"><span className="text-xs text-ink-subtle">할인율(%)</span><input name="discount" defaultValue={p.discountRate} className="input" disabled={!owner} /></label>
              <label className="flex items-center gap-1"><input type="checkbox" name="isPublic" defaultChecked={p.isPublic} />공개</label>
              <label className="flex items-center gap-1"><input type="checkbox" name="vatIncluded" defaultChecked={p.vatIncluded} />VAT 포함</label>
              {owner && <button className="btn-outline btn-sm">저장</button>}
            </form>
          ))}
        </div>
      </section>

      <section className="card overflow-x-auto p-6">
        <h2 className="font-bold">SEO 키워드 조사 데이터</h2>
        <p className="mb-3 text-xs text-ink-subtle">{SEARCH_KEYWORD_RESEARCH.source} · 조사일 {SEARCH_KEYWORD_RESEARCH.researchedAt}. 실시간 검색량이 아닙니다.</p>
        <table className="w-full min-w-[520px] text-left text-sm">
          <thead className="bg-surface text-xs text-ink-subtle"><tr><th className="px-3 py-2">키워드</th><th className="px-3 py-2">PC</th><th className="px-3 py-2">모바일</th><th className="px-3 py-2">랜딩페이지</th></tr></thead>
          <tbody className="divide-y divide-line">{SEARCH_KEYWORD_RESEARCH.rows.map((r) => <tr key={r.keyword}><td className="px-3 py-2 font-semibold">{r.keyword}</td><td className="px-3 py-2">{r.pc.toLocaleString()}</td><td className="px-3 py-2">{r.mobile.toLocaleString()}</td><td className="px-3 py-2 font-mono text-xs">{r.page}</td></tr>)}</tbody>
        </table>
      </section>
    </div>
  );
}
