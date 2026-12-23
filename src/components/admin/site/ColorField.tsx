"use client";

import { useState } from "react";

/** Color input. With `optional`, an unchecked box sends an empty value (= keep the design's default). */
export function ColorField({ name, label, defaultValue, fallback, optional }: { name: string; label: string; defaultValue: string | null; fallback: string; optional?: boolean }) {
  const [use, setUse] = useState(!optional || !!defaultValue);
  const [v, setV] = useState(defaultValue ?? fallback);
  return (
    <div className="grid gap-1.5 text-sm">
      <span className="label mb-0">{label}</span>
      <input type="hidden" name={name} value={use ? v : ""} />
      <div className="flex flex-wrap items-center gap-2">
        {optional && <label className="flex items-center gap-1.5 text-xs"><input type="checkbox" checked={use} onChange={(e) => setUse(e.target.checked)} />직접 지정</label>}
        <input type="color" value={v} onChange={(e) => setV(e.target.value)} disabled={!use} className="h-10 w-14 cursor-pointer rounded border border-line bg-white p-1 disabled:opacity-40" aria-label={label} />
        <input value={v} onChange={(e) => setV(e.target.value)} disabled={!use} maxLength={7} className="input h-10 w-28 font-mono text-xs disabled:opacity-40" aria-label={`${label} 코드`} />
        {!use && <span className="text-xs text-ink-subtle">기본 디자인 색상 사용</span>}
      </div>
    </div>
  );
}
