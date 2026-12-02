"use client";

import { Heart } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState, useTransition } from "react";
import { useRouter, usePathname } from "@/i18n/routing";
import { toggleFavoriteAction } from "@/app/actions/company";
import { cn } from "@/lib/utils";

export function FavoriteButton({ slug, initial, compact = false }: { slug: string; initial: boolean; compact?: boolean }) {
  const t = useTranslations("company");
  const [saved, setSaved] = useState(initial);
  const [pending, start] = useTransition();
  const router = useRouter();
  const pathname = usePathname();
  const onClick = () =>
    start(async () => {
      const r = await toggleFavoriteAction(slug);
      if (r.error === "login") return router.push(`/login?next=${encodeURIComponent(pathname)}`);
      if (r.ok) setSaved(!!r.saved);
    });
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={pending}
      aria-pressed={saved}
      aria-label={saved ? t("unfavorite") : t("favorite")}
      title={saved ? t("unfavorite") : t("favorite")}
      className={cn(
        compact ? "grid h-11 w-11 place-items-center rounded-lg border" : "btn-outline",
        saved ? "border-gold bg-gold-soft text-gold-dark" : "border-line text-ink-muted hover:text-primary",
      )}
    >
      <Heart className={cn("h-4 w-4", saved && "fill-current")} aria-hidden />
      {!compact && (saved ? t("unfavorite") : t("favorite"))}
    </button>
  );
}
