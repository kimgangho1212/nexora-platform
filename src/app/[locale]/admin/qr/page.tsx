import { headers } from "next/headers";
import QRCode from "qrcode";
import { createQr, deleteQr } from "@/app/actions/operations";
import { Input, PageTitle, Saved, type SP } from "@/components/admin/fields";
import { ConfirmSubmit } from "@/components/admin/ConfirmSubmit";
import { SITE_URL } from "@/lib/config";
import { db, ready } from "@/lib/demo/store";

/** The address printed in the code: the configured site address, or the one the admin is using now. */
async function baseUrl() {
  if (!/\/\/(localhost|127\.)/.test(SITE_URL)) return SITE_URL;
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost";
  return `${h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https")}://${host}`;
}

export default async function AdminQr({ searchParams }: { searchParams: SP }) {
  await ready();
  const base = await baseUrl();
  const list = await Promise.all(db().qrCampaigns.map(async (q) => {
    const url = `${base}/qr/${q.code}`;
    return { ...q, url, png: await QRCode.toDataURL(url, { width: 1024, margin: 2, errorCorrectionLevel: "M" }), requests: db().consultations.filter((c) => c.campaign === q.code).length };
  }));
  return (
    <div className="grid gap-6">
      <PageTitle title="QR코드 상담" desc="박람회 부스, 명함, 전단지마다 QR코드를 따로 만들면 어디에서 상담이 들어왔는지 볼 수 있습니다." />
      <Saved sp={await searchParams} />
      <form action={createQr} className="card grid items-start gap-3 p-5 md:grid-cols-[1fr_1fr_auto]">
        <Input name="name" label="이름" placeholder="예: 봄 박람회 부스" required />
        <Input name="code" label="주소 (선택)" placeholder="예: spring-expo" help="영문 소문자, 숫자, 하이픈. 비우면 자동으로 만듭니다." />
        <button className="btn-navy btn-sm mt-7">QR코드 만들기</button>
      </form>
      {list.length === 0 && <p className="card p-8 text-center text-sm text-ink-muted">아직 만든 QR코드가 없습니다.</p>}
      <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {list.map((q) => (
          <li key={q.id} className="card grid gap-3 p-5" data-testid="qr-item">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={q.png} alt={`${q.name} QR코드`} className="mx-auto h-44 w-44" />
            <div><h2 className="font-bold">{q.name}</h2><a href={q.url} target="_blank" rel="noopener" className="break-all text-xs text-primary underline">{q.url}</a></div>
            <p className="text-sm text-ink-muted">열어 본 횟수 {q.scans} · 상담 {q.requests}건</p>
            <div className="flex items-center justify-between gap-2">
              <a href={q.png} download={`nexora-qr-${q.code}.png`} className="btn-outline btn-sm">PNG 내려받기</a>
              <form action={deleteQr}><input type="hidden" name="id" value={q.id} /><ConfirmSubmit message="삭제하면 이미 인쇄한 QR코드의 집계가 끊깁니다. 상담 신청 화면은 계속 열립니다. 삭제할까요?" /></form>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
