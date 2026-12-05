"use client";

import { useRef, useState, useTransition } from "react";
import { ImagePlus, Images, X } from "lucide-react";
import { uploadMedia } from "@/app/actions/site";

export type MediaOption = { url: string; name: string; width: number | null; height: number | null };

/**
 * Image field for admin forms: upload a new image (validated on the server) or pick one from the media library.
 * The chosen path goes into a hidden input, and the server checks it again on save.
 */
export function ImagePicker({ name, label, defaultValue, media, required, help }: { name: string; label: string; defaultValue: string | null; media: MediaOption[]; required?: boolean; help?: string }) {
  const [value, setValue] = useState(defaultValue ?? "");
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [extra, setExtra] = useState<MediaOption[]>([]);
  const [pending, start] = useTransition();
  const fileRef = useRef<HTMLInputElement>(null);
  const all = [...extra, ...media.filter((m) => !extra.some((e) => e.url === m.url))];

  const onFile = (f: File | undefined) => {
    if (!f) return;
    setError(null);
    const fd = new FormData();
    fd.set("file", f);
    start(async () => {
      try {
        const r = await uploadMedia(fd);
        if (r.ok) {
          setValue(r.url);
          setExtra((x) => [{ url: r.url, name: f.name, width: null, height: null }, ...x]);
        } else setError(r.error);
      } catch {
        setError("업로드하지 못했습니다. 파일 크기(4MB 이하)와 형식을 확인하세요.");
      }
      if (fileRef.current) fileRef.current.value = "";
    });
  };

  return (
    <div className="grid gap-1.5 text-sm" data-testid={`image-picker-${name}`}>
      <span className="label mb-0">{label}{required && <span className="text-danger"> *</span>}</span>
      <input type="hidden" name={name} value={value} />
      <div className="flex flex-wrap items-center gap-3">
        <div className="grid h-20 w-32 shrink-0 place-items-center overflow-hidden rounded-lg border border-line bg-surface">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {value ? <img src={value} alt="" className="h-full w-full object-cover" /> : <span className="text-xs text-ink-subtle">없음</span>}
        </div>
        <div className="flex flex-wrap gap-2">
          <label className="btn-outline btn-sm cursor-pointer">
            <ImagePlus className="h-4 w-4" aria-hidden />{pending ? "올리는 중…" : "새 이미지 업로드"}
            <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp,image/gif" className="sr-only" onChange={(e) => onFile(e.target.files?.[0])} disabled={pending} data-testid={`upload-${name}`} />
          </label>
          <button type="button" className="btn-outline btn-sm" onClick={() => setOpen((o) => !o)} aria-expanded={open}><Images className="h-4 w-4" aria-hidden />라이브러리에서 선택</button>
          {value && !required && <button type="button" className="btn-sm inline-flex items-center gap-1 rounded-lg px-2 text-danger hover:underline" onClick={() => setValue("")}><X className="h-4 w-4" aria-hidden />제거</button>}
        </div>
      </div>
      {help && <span className="text-xs text-ink-subtle">{help}</span>}
      {error && <span className="text-xs font-semibold text-danger" role="alert">{error}</span>}
      {open && (
        <div className="mt-2 max-h-72 overflow-y-auto rounded-lg border border-line bg-white p-3">
          {all.length === 0 ? (
            <p className="text-xs text-ink-subtle">업로드한 이미지가 없습니다.</p>
          ) : (
            <ul className="grid grid-cols-3 gap-2 sm:grid-cols-5">
              {all.map((m) => (
                <li key={m.url}>
                  <button type="button" onClick={() => { setValue(m.url); setOpen(false); }} className={`block w-full overflow-hidden rounded-md border-2 ${m.url === value ? "border-gold" : "border-transparent hover:border-line"}`} title={m.name}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={m.url} alt={m.name} className="aspect-[4/3] w-full object-cover" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
