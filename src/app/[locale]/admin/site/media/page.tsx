import { db, ready } from "@/lib/demo/store";
import { siteContent } from "@/lib/repo";
import { deleteMedia } from "@/app/actions/site";
import { MediaUploader } from "@/components/admin/site/MediaUploader";
import { mediaUrl, MAX_MEDIA_ITEMS } from "@/lib/site/media";
import { formatDate } from "@/lib/utils";

export default async function AdminSiteMedia({ params }: { params: Promise<{ locale: string }> }) {
  await ready();
  const { locale } = await params;
  const list = db().media;
  const d = db();
  const json = JSON.stringify([siteContent(), d.about.ceo.photo, d.settings.wechatQr, d.companies.map((c) => [c.photos, c.productPhotos])]);
  return (
    <div className="grid gap-5">
      <MediaUploader />
      <p className="text-xs text-ink-subtle">{list.length} / {MAX_MEDIA_ITEMS}장 · 사용 중인 이미지는 지울 수 없습니다. 먼저 해당 위치에서 다른 이미지로 바꾸세요.</p>
      {list.length === 0 ? (
        <p className="card p-8 text-center text-ink-muted">업로드한 이미지가 없습니다.</p>
      ) : (
        <ul className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-5" data-testid="media-grid">
          {list.map((m) => {
            const url = mediaUrl(m);
            const used = json.includes(url);
            return (
              <li key={m.id} className="card overflow-hidden" data-testid="media-item">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={url} alt={m.originalName} className="aspect-[4/3] w-full bg-surface object-cover" loading="lazy" />
                <div className="grid gap-1 p-3 text-xs">
                  <p className="truncate font-semibold text-navy" title={m.originalName}>{m.originalName}</p>
                  <p className="text-ink-subtle">{m.width && m.height ? `${m.width}×${m.height} · ` : ""}{Math.round(m.size / 1024)}KB · {formatDate(m.uploadedAt, locale)}</p>
                  <div className="mt-1 flex items-center justify-between gap-2">
                    {used ? <span className="rounded bg-gold-soft px-1.5 py-0.5 font-bold text-gold-dark">사용 중</span> : <span className="text-ink-subtle">미사용</span>}
                    <form action={deleteMedia}><input type="hidden" name="id" value={m.id} /><button className="font-semibold text-danger hover:underline" data-testid="media-delete">삭제</button></form>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
