"use client";

import { Trash2 } from "lucide-react";

/** Submit button that asks before a delete goes through. */
export function ConfirmSubmit({ message, label = "삭제", disabled, title, testId }: { message: string; label?: string; disabled?: boolean; title?: string; testId?: string }) {
  return (
    <button
      type="submit"
      disabled={disabled}
      title={title}
      data-testid={testId}
      onClick={(e) => { if (!window.confirm(message)) e.preventDefault(); }}
      className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-red-200 px-3 text-sm font-semibold text-red-700 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-40"
    >
      <Trash2 className="h-4 w-4" aria-hidden />{label}
    </button>
  );
}
