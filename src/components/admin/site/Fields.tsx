import type { L10n } from "@/lib/utils";

/** Korean + Chinese text inputs side by side. Names: `${name}Ko`, `${name}Zh`. */
export function L10nField({ name, label, value, max, textarea, help }: { name: string; label: string; value: L10n; max: number; textarea?: boolean; help?: string }) {
  const cls = textarea ? "input min-h-[84px] py-2" : "input";
  return (
    <fieldset className="grid gap-2 md:grid-cols-2">
      <legend className="label mb-1 md:col-span-2">{label}{help && <span className="ml-2 text-xs font-normal text-ink-subtle">{help}</span>}</legend>
      <label className="grid gap-1 text-xs"><span className="text-ink-subtle">한국어</span>{textarea ? <textarea name={`${name}Ko`} defaultValue={value.ko} maxLength={max} className={cls} /> : <input name={`${name}Ko`} defaultValue={value.ko} maxLength={max} className={cls} data-testid={`${name}-ko`} />}</label>
      <label className="grid gap-1 text-xs"><span className="text-ink-subtle">中文</span>{textarea ? <textarea name={`${name}Zh`} defaultValue={value.zh} maxLength={max} className={cls} /> : <input name={`${name}Zh`} defaultValue={value.zh} maxLength={max} className={cls} />}</label>
    </fieldset>
  );
}

/** Small up / down / delete buttons that post to an "op" action. */
export function RowOps({ action, id, first, last, canDelete = true, confirmText }: { action: (fd: FormData) => Promise<void>; id: string; first: boolean; last: boolean; canDelete?: boolean; confirmText?: string }) {
  const btn = "btn-outline btn-sm min-h-[32px] px-2.5 text-xs disabled:opacity-30";
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <form action={action}><input type="hidden" name="id" value={id} /><input type="hidden" name="op" value="up" /><button className={btn} disabled={first} aria-label="위로">▲</button></form>
      <form action={action}><input type="hidden" name="id" value={id} /><input type="hidden" name="op" value="down" /><button className={btn} disabled={last} aria-label="아래로">▼</button></form>
      {canDelete && (
        <form action={action}><input type="hidden" name="id" value={id} /><input type="hidden" name="op" value="delete" /><button className="min-h-[32px] px-2 text-xs font-semibold text-danger hover:underline" data-testid="row-delete" title={confirmText}>삭제</button></form>
      )}
    </div>
  );
}

export function ResetForm({ action, area, label }: { action: (fd: FormData) => Promise<void>; area: string; label: string }) {
  return (
    <form action={action} className="justify-self-end">
      <input type="hidden" name="area" value={area} />
      <button className="text-xs font-semibold text-ink-subtle underline hover:text-danger">{label}</button>
    </form>
  );
}
