"use client";

import { useSearchParams } from "next/navigation";

/** Shows ?saved=1 / ?error=… after a CMS action redirects back. */
export function Flash() {
  const sp = useSearchParams();
  const err = sp.get("error");
  if (err) return <p className="rounded-lg bg-red-50 p-3 text-sm font-semibold text-danger" role="alert" data-testid="cms-error">{err}</p>;
  if (sp.get("saved")) return <p className="rounded-lg bg-emerald-50 p-3 text-sm text-success" role="status" data-testid="cms-saved">저장되었습니다. 사이트에 바로 반영됩니다.</p>;
  return null;
}
