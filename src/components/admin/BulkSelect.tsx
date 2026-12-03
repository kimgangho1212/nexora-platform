"use client";

import { createContext, useContext, useEffect, useMemo, useRef, useState, useTransition } from "react";
import { Trash2 } from "lucide-react";

type Ctx = { ids: string[]; selected: Set<string>; toggle: (id: string) => void; setAll: (on: boolean) => void; clear: () => void };
const SelectCtx = createContext<Ctx | null>(null);
const useSel = () => {
  const c = useContext(SelectCtx);
  if (!c) throw new Error("BulkSelectProvider missing");
  return c;
};

/** Holds which company rows are checked. Selection drops ids that are no longer listed (e.g. after a delete or a new search). */
export function BulkSelectProvider({ ids, children }: { ids: string[]; children: React.ReactNode }) {
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const key = ids.join(",");
  useEffect(() => {
    const live = new Set(key ? key.split(",") : []);
    setSelected((s) => new Set([...s].filter((id) => live.has(id))));
  }, [key]);
  const value = useMemo<Ctx>(() => ({
    ids,
    selected,
    toggle: (id) => setSelected((s) => { const n = new Set(s); if (n.has(id)) n.delete(id); else n.add(id); return n; }),
    setAll: (on) => setSelected(on ? new Set(ids) : new Set()),
    clear: () => setSelected(new Set()),
  }), [ids, selected]);
  return <SelectCtx.Provider value={value}>{children}</SelectCtx.Provider>;
}

export function RowCheckbox({ id, label }: { id: string; label: string }) {
  const { selected, toggle } = useSel();
  return (
    <label className="-m-2 grid h-11 w-11 cursor-pointer place-items-center">
      <input type="checkbox" checked={selected.has(id)} onChange={() => toggle(id)} aria-label={`${label} 선택`} className="h-4 w-4 cursor-pointer accent-primary" data-testid="row-select" />
    </label>
  );
}

export function SelectAllCheckbox() {
  const { ids, selected, setAll } = useSel();
  const ref = useRef<HTMLInputElement>(null);
  const all = ids.length > 0 && selected.size === ids.length;
  const some = selected.size > 0 && !all;
  useEffect(() => { if (ref.current) ref.current.indeterminate = some; }, [some]);
  return (
    <label className="-m-2 grid h-11 w-11 cursor-pointer place-items-center">
      <input ref={ref} type="checkbox" checked={all} onChange={() => setAll(!all)} aria-label="전체 선택" className="h-4 w-4 cursor-pointer accent-primary" data-testid="select-all" />
    </label>
  );
}

type Labels = { noun: string; unit: string; hint: string };
const COMPANY: Labels = { noun: "기업", unit: "곳", hint: "삭제할 기업을 체크하세요" };

export function BulkDeleteBar({ action, labels = COMPANY }: { action: (fd: FormData) => Promise<unknown>; labels?: Labels }) {
  const { selected, setAll, clear, ids } = useSel();
  const [pending, start] = useTransition();
  const n = selected.size;
  function onDelete() {
    if (!n) return;
    if (!window.confirm(`선택한 ${labels.noun} ${n}${labels.unit}을 삭제할까요?\n삭제하면 되돌릴 수 없습니다.`)) return;
    const fd = new FormData();
    for (const id of selected) fd.append("ids", id);
    start(async () => { await action(fd); clear(); });
  }
  return (
    <div className="flex flex-wrap items-center gap-3 rounded-xl border border-line bg-white px-4 py-3" role="region" aria-label={`선택한 ${labels.noun} 작업`}>
      <span className="text-sm font-semibold" aria-live="polite" data-testid="selected-count">{n > 0 ? `${n}${labels.unit} 선택됨` : labels.hint}</span>
      {ids.length > 0 && (
        <button type="button" onClick={() => setAll(n !== ids.length)} className="text-sm text-primary underline-offset-2 hover:underline">
          {n === ids.length ? "선택 해제" : `목록 전체 선택 (${ids.length})`}
        </button>
      )}
      <button type="button" onClick={onDelete} disabled={!n || pending} className="btn btn-sm ml-auto border border-danger/40 text-danger hover:bg-red-50" data-testid="bulk-delete">
        <Trash2 className="h-4 w-4" aria-hidden />{pending ? "삭제 중…" : `선택 삭제${n ? ` (${n})` : ""}`}
      </button>
    </div>
  );
}
