"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Upload } from "lucide-react";
import { uploadMedia } from "@/app/actions/site";

/** Uploads one or more images to the media library, one request per file. */
export function MediaUploader() {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [msgs, setMsgs] = useState<string[]>([]);
  const onFiles = (files: FileList | null) => {
    if (!files?.length) return;
    const list = Array.from(files).slice(0, 10);
    start(async () => {
      const out: string[] = [];
      for (const f of list) {
        const fd = new FormData();
        fd.set("file", f);
        try {
          const r = await uploadMedia(fd);
          out.push(r.ok ? `✓ ${f.name}` : `✕ ${f.name}: ${r.error}`);
        } catch {
          out.push(`✕ ${f.name}: 업로드하지 못했습니다 (4MB 이하인지 확인하세요).`);
        }
      }
      setMsgs(out);
      router.refresh();
    });
  };
  return (
    <div className="card grid gap-3 p-5">
      <label className="flex cursor-pointer flex-col items-center gap-2 rounded-xl border-2 border-dashed border-line bg-surface px-6 py-8 text-center hover:border-gold">
        <Upload className="h-6 w-6 text-gold-dark" aria-hidden />
        <span className="font-semibold text-navy">{pending ? "올리는 중…" : "이미지 선택 (여러 장 가능, 최대 10장)"}</span>
        <span className="text-xs text-ink-subtle">PNG · JPG · WEBP · GIF, 한 장당 4MB 이하. SVG와 문서 파일은 보안상 올릴 수 없습니다.</span>
        <input type="file" multiple accept="image/png,image/jpeg,image/webp,image/gif" className="sr-only" onChange={(e) => onFiles(e.target.files)} disabled={pending} data-testid="media-upload" />
      </label>
      {msgs.length > 0 && <ul className="grid gap-1 text-sm" role="status">{msgs.map((m, i) => <li key={i} className={m.startsWith("✓") ? "text-success" : "text-danger"}>{m}</li>)}</ul>}
    </div>
  );
}
