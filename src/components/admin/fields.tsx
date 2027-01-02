/** Small building blocks for the plain admin forms. */
export function Saved({ sp }: { sp: { saved?: string; error?: string } }) {
  if (sp.error) return <p className="rounded-lg bg-red-50 p-3 text-sm text-danger" role="alert">{sp.error}</p>;
  if (sp.saved) return <p className="rounded-lg bg-emerald-50 p-3 text-sm text-success" role="status">저장되었습니다.</p>;
  return null;
}

export function Input({ name, label, value, help, ...rest }: { name: string; label: string; value?: string | null; help?: string } & Omit<React.InputHTMLAttributes<HTMLInputElement>, "value" | "name">) {
  return (
    <label className="grid content-start gap-1 text-sm"><span className="label mb-0">{label}</span><input name={name} defaultValue={value ?? ""} className="input disabled:bg-surface" {...rest} />{help && <span className="text-xs text-ink-subtle">{help}</span>}</label>
  );
}

export function Area({ name, label, value, rows = 4, help, ...rest }: { name: string; label: string; value?: string | null; rows?: number; help?: string } & Omit<React.TextareaHTMLAttributes<HTMLTextAreaElement>, "value" | "name">) {
  return (
    <label className="grid content-start gap-1 text-sm"><span className="label mb-0">{label}</span><textarea name={name} rows={rows} defaultValue={value ?? ""} className="input py-2 disabled:bg-surface" {...rest} />{help && <span className="text-xs text-ink-subtle">{help}</span>}</label>
  );
}

export function PageTitle({ title, desc }: { title: string; desc?: string }) {
  return <div><h1 className="text-2xl font-extrabold">{title}</h1>{desc && <p className="mt-1 text-sm text-ink-muted">{desc}</p>}</div>;
}
export type SP = Promise<{ saved?: string; error?: string }>;
