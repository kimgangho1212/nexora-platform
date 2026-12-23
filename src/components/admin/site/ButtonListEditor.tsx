"use client";

import { useState } from "react";
import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";
import { BUTTON_STYLES, type SiteButton } from "@/lib/site/types";

const STYLE_LABEL: Record<SiteButton["style"], string> = { gold: "골드(강조)", ghost: "투명(어두운 배경용)", navy: "차콜", outline: "테두리(밝은 배경용)" };

const newId = () => `b-${Math.random().toString(36).slice(2, 10)}`;

/** Add / remove / reorder / edit buttons. Sent to the server as JSON and validated there (links, lengths, count). */
export function ButtonListEditor({ initial, max = 6, testId }: { initial: SiteButton[]; max?: number; testId?: string }) {
  const [list, setList] = useState<SiteButton[]>(initial);
  const patch = (i: number, p: Partial<SiteButton>) => setList((l) => l.map((b, k) => (k === i ? { ...b, ...p } : b)));
  const swap = (i: number, j: number) => setList((l) => {
    if (j < 0 || j >= l.length) return l;
    const c = [...l];
    [c[i], c[j]] = [c[j], c[i]];
    return c;
  });
  return (
    <div className="grid gap-3" data-testid={testId}>
      <input type="hidden" name="buttons" value={JSON.stringify(list)} />
      {list.length === 0 && <p className="text-xs text-ink-subtle">버튼이 없습니다.</p>}
      {list.map((b, i) => (
        <div key={b.id} className="grid gap-2 rounded-lg border border-line bg-surface/60 p-3 md:grid-cols-[1fr_1fr_1.3fr_auto]" data-testid="button-row">
          <label className="grid gap-1 text-xs"><span className="text-ink-subtle">버튼 이름 (한국어)</span><input className="input" value={b.label.ko} maxLength={40} onChange={(e) => patch(i, { label: { ...b.label, ko: e.target.value } })} data-testid="button-label-ko" /></label>
          <label className="grid gap-1 text-xs"><span className="text-ink-subtle">버튼 이름 (中文)</span><input className="input" value={b.label.zh} maxLength={40} onChange={(e) => patch(i, { label: { ...b.label, zh: e.target.value } })} /></label>
          <label className="grid gap-1 text-xs"><span className="text-ink-subtle">링크 (/경로 또는 https://)</span><input className="input font-mono text-xs" value={b.href} maxLength={500} onChange={(e) => patch(i, { href: e.target.value })} data-testid="button-href" /></label>
          <div className="flex items-end gap-1">
            <button type="button" className="grid h-10 w-9 place-items-center rounded border border-line bg-white disabled:opacity-30" onClick={() => swap(i, i - 1)} disabled={i === 0} aria-label="위로"><ArrowUp className="h-4 w-4" /></button>
            <button type="button" className="grid h-10 w-9 place-items-center rounded border border-line bg-white disabled:opacity-30" onClick={() => swap(i, i + 1)} disabled={i === list.length - 1} aria-label="아래로"><ArrowDown className="h-4 w-4" /></button>
            <button type="button" className="grid h-10 w-9 place-items-center rounded border border-line bg-white text-danger" onClick={() => setList((l) => l.filter((_, k) => k !== i))} aria-label="버튼 삭제" data-testid="button-delete"><Trash2 className="h-4 w-4" /></button>
          </div>
          <div className="flex flex-wrap items-center gap-4 text-xs md:col-span-4">
            <label className="flex items-center gap-1.5">모양
              <select className="input h-9 py-0 text-xs" value={b.style} onChange={(e) => patch(i, { style: e.target.value as SiteButton["style"] })}>
                {BUTTON_STYLES.map((s) => <option key={s} value={s}>{STYLE_LABEL[s]}</option>)}
              </select>
            </label>
            <label className="flex items-center gap-1.5"><input type="checkbox" checked={b.newTab} onChange={(e) => patch(i, { newTab: e.target.checked })} />새 창으로 열기</label>
            <label className="flex items-center gap-1.5"><input type="checkbox" checked={b.enabled} onChange={(e) => patch(i, { enabled: e.target.checked })} />보이기</label>
          </div>
        </div>
      ))}
      {list.length < max && (
        <button type="button" className="btn-outline btn-sm justify-self-start" onClick={() => setList((l) => [...l, { id: newId(), label: { ko: "새 버튼", zh: "" }, href: "/consultation", style: "gold", newTab: false, enabled: true }])} data-testid="button-add">
          <Plus className="h-4 w-4" aria-hidden />버튼 추가
        </button>
      )}
    </div>
  );
}
