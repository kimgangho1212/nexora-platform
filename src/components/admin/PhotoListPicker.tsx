"use client";

import { useRef, useState, useTransition } from "react";
import { ImagePlus, X } from "lucide-react";
import { uploadMedia } from "@/app/actions/site";

/**
 * Several photos for one field. Each file is uploaded to the media library (checked on the server)
 * and the list of paths is saved with the form, where the server checks every path again.
 */
export function PhotoListPicker({ name, label, defaultValue, max = 12, help }: { name: string; label: string; defaultValue: string[]; max?: number; help?: string }) {
  const [urls, setUrls] = useState(defaultValue);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const fileRef = useRef<HTMLInputElement>(null);

  const onFiles = (files: FileList | null) => {
    const list = [...(files ?? [])].slice(0, max - urls.length);
    if (!list.length) return;
    setError(null);
    start(async () => {
      for (const f of list) {
        const fd = new FormData();
        fd.set("file", f);
        try {
          const r = await uploadMedia(fd);
          if (r.ok) setUrls((u) => [...u, r.url]);
          else setError(`${f.name}: ${r.error}`);
        } catch {
          setError(`${f.name}: 업로드하지 못했습니다. 4MB 이하 이미지인지 확인하세요.`);
        }
      }
      if (fileRef.current) fileRef.current.value = "";
    });
  };

  return (
    <div className="grid gap-2 text-sm md:col-span-2" data-testid={`photo-list-${name}`}>
      <span className="label mb-0">{label} ({urls.length}/{max})</span>
      <input type="hidden" name={name} value={JSON.stringify(urls)} />
      <div className="flex flex-wrap gap-3">
        {urls.map((u, i) => (
          <span key={u} className="relative block h-24 w-32 overflow-hidden rounded-lg border border-line bg-surface">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={u} alt={`${label} ${i + 1}`} className="h-full w-full object-cover" />
            <button type="button" onClick={() => setUrls((x) => x.filter((y) => y !== u))} aria-label={`${label} ${i + 1} 제거`} className="absolute right-1 top-1 grid h-7 w-7 place-items-center rounded-full bg-navy-900/80 text-white"><X className="h-4 w-4" aria-hidden /></button>
          </span>
        ))}
        {urls.length < max && (
          <label className="grid h-24 w-32 cursor-pointer place-items-center rounded-lg border border-dashed border-line text-xs font-semibold text-ink-muted hover:border-gold">
            <span className="grid justify-items-center gap-1"><ImagePlus className="h-5 w-5" aria-hidden />{pending ? "올리는 중…" : "사진 추가"}</span>
            <input ref={fileRef} type="file" multiple accept="image/png,image/jpeg,image/webp" className="sr-only" disabled={pending} onChange={(e) => onFiles(e.target.files)} data-testid={`upload-${name}`} />
          </label>
        )}
      </div>
      {help && <span className="text-xs text-ink-subtle">{help}</span>}
      {error && <span className="text-xs font-semibold text-danger" role="alert">{error}</span>}
    </div>
  );
}
