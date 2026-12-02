"use client";

import { useLocale } from "next-intl";
import { useSearchParams } from "next/navigation";
import { usePathname, useRouter } from "@/i18n/routing";
import { Globe } from "lucide-react";
import { useTransition } from "react";
import { cn } from "@/lib/utils";

export function LanguageSwitcher({ dark = false }: { dark?: boolean }) {
  const locale = useLocale();
  const router = useRouter();
  const pathname = usePathname();
  const sp = useSearchParams();
  const [pending, start] = useTransition();
  const go = (l: "ko" | "zh") => {
    const qs = sp.toString();
    start(() => router.replace(`${pathname}${qs ? `?${qs}` : ""}`, { locale: l }));
  };
  return (
    <div className={cn("inline-flex items-center gap-1 text-sm", pending && "opacity-60")} role="group" aria-label="Language">
      <Globe className={cn("h-4 w-4", dark ? "text-white/70" : "text-ink-subtle")} aria-hidden />
      {(["ko", "zh"] as const).map((l) => (
        <button
          key={l}
          type="button"
          onClick={() => go(l)}
          aria-pressed={locale === l}
          className={cn(
            "min-h-[32px] rounded px-1.5 font-semibold",
            locale === l ? (dark ? "text-white" : "text-navy") : dark ? "text-white/60 hover:text-white" : "text-ink-subtle hover:text-navy",
          )}
        >
          {l === "ko" ? "한국어" : "中文"}
        </button>
      ))}
    </div>
  );
}
