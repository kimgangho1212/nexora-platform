"use client";

import { useTranslations } from "next-intl";

export function Field({ id, label, required, error, help, children }: { id: string; label: string; required?: boolean; error?: string; help?: string; children: React.ReactNode }) {
  const tv = useTranslations("validation");
  const tc = useTranslations("common");
  return (
    <div>
      <label htmlFor={id} className="label">
        {label} {required ? <span className="text-danger" aria-label={tc("required")}>*</span> : <span className="text-xs font-normal text-ink-subtle">({tc("optional")})</span>}
      </label>
      {children}
      {help && !error && <p id={`${id}-help`} className="mt-1 text-xs text-ink-subtle">{help}</p>}
      {error && <p id={`${id}-error`} role="alert" className="field-error">{tv(error, { min: 5, max: 5000 })}</p>}
    </div>
  );
}
