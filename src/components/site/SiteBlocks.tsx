import { ArrowRight } from "lucide-react";
import { Link } from "@/i18n/routing";
import { activeBanners } from "@/lib/repo";
import { DEFAULT_THEME } from "@/lib/site/defaults";
import type { Background, BannerPlacement, SiteButton, ThemeColors } from "@/lib/site/types";
import { hexToChannels, highlightSegments, isExternal, shade } from "@/lib/site/validate";
import { cn, tr } from "@/lib/utils";

const BTN_CLASS: Record<SiteButton["style"], string> = {
  gold: "btn-gold",
  ghost: "btn-ghost-light",
  navy: "btn-navy",
  outline: "btn-outline",
};

/** An admin-defined button. External links open with rel=noopener. */
export function SiteButtonLink({ b, locale, className, arrow }: { b: SiteButton; locale: string; className?: string; arrow?: boolean }) {
  const cls = cn(BTN_CLASS[b.style], "px-7", className);
  const body = (
    <>
      {tr(b.label, locale) || b.label.ko}
      {arrow && b.style === "gold" && <ArrowRight className="h-4 w-4" aria-hidden />}
    </>
  );
  if (isExternal(b.href)) {
    return <a href={b.href} className={cls} {...(b.newTab ? { target: "_blank", rel: "noopener noreferrer" } : { rel: "noopener" })}>{body}</a>;
  }
  return <Link href={b.href} className={cls} {...(b.newTab ? { target: "_blank" } : {})}>{body}</Link>;
}

/** Plain text with `**highlight**` parts in the accent color. Never renders HTML. */
export function Highlight({ text }: { text: string }) {
  return <>{highlightSegments(text).map((seg, i) => (i % 2 ? <span key={i} className="text-gold">{seg}</span> : seg))}</>;
}

/**
 * Admin background for a section: optional color (inline style on the section) and an image layer.
 * The overlay matches the section's tone so text stays readable: white on light sections, charcoal on dark ones.
 */
export function sectionBgStyle(bg: Background): React.CSSProperties | undefined {
  return bg.bgColor ? { backgroundColor: bg.bgColor } : undefined;
}

export function SectionBackground({ bg, tone }: { bg: Background; tone: "light" | "dark" }) {
  if (!bg.bgImage) return null;
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 -z-10" data-testid="section-bg-image">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={bg.bgImage} alt="" className="h-full w-full object-cover" loading="lazy" />
      <div className="absolute inset-0" style={{ backgroundColor: tone === "light" ? "#ffffff" : "rgb(var(--c-navy-900))", opacity: bg.overlay / 100 }} />
    </div>
  );
}

/** Ad banners for one placement. Labelled "AD" unless the admin turned the label off for a house banner. */
export function AdBannerSlot({ placement, locale, className }: { placement: BannerPlacement; locale: string; className?: string }) {
  const list = activeBanners(placement);
  if (!list.length) return null;
  return (
    <div className={cn("grid gap-4", className)} data-testid={`ad-slot-${placement}`}>
      {list.map((b) => {
        const alt = tr(b.alt, locale) || b.alt.ko;
        const img = (
          <picture className="block">
            {b.mobileImage && <source media="(max-width: 767px)" srcSet={b.mobileImage} />}
            <img src={b.image} alt={alt} loading="lazy" className="h-auto w-full rounded-2xl object-cover" />
          </picture>
        );
        const label = b.showAdLabel && (
          <span className="absolute right-3 top-3 rounded bg-navy-900/75 px-1.5 py-0.5 text-[11px] font-bold tracking-wider text-white">{locale === "zh" ? "广告" : "AD"}</span>
        );
        const cls = "relative block overflow-hidden rounded-2xl";
        if (!b.href) return <div key={b.id} className={cls} data-testid="ad-banner">{img}{label}</div>;
        if (isExternal(b.href))
          return <a key={b.id} href={b.href} className={cls} data-testid="ad-banner" rel={b.showAdLabel ? "sponsored noopener noreferrer" : "noopener noreferrer"} {...(b.newTab ? { target: "_blank" } : {})}>{img}{label}</a>;
        return <Link key={b.id} href={b.href} className={cls} data-testid="ad-banner" {...(b.newTab ? { target: "_blank" } : {})}>{img}{label}</Link>;
      })}
    </div>
  );
}

/** Overrides the brand palette CSS variables when the admin changed a theme color. Values are validated #RRGGBB only. */
export function ThemeStyle({ theme }: { theme: ThemeColors }) {
  const vars: string[] = [];
  if (theme.gold !== DEFAULT_THEME.gold) {
    const dark = shade(theme.gold, -0.35);
    vars.push(`--c-gold:${hexToChannels(theme.gold)}`, `--c-gold-hover:${hexToChannels(shade(theme.gold, 0.15))}`, `--c-gold-soft:${hexToChannels(shade(theme.gold, 0.85))}`, `--c-gold-dark:${hexToChannels(dark)}`, `--c-accent:${hexToChannels(dark)}`);
  }
  if (theme.navy900 !== DEFAULT_THEME.navy900) {
    vars.push(`--c-navy-900:${hexToChannels(theme.navy900)}`, `--c-navy-800:${hexToChannels(shade(theme.navy900, 0.05))}`, `--c-navy-700:${hexToChannels(shade(theme.navy900, 0.12))}`);
  }
  if (theme.surface !== DEFAULT_THEME.surface) vars.push(`--c-surface:${hexToChannels(theme.surface)}`);
  if (!vars.length) return null;
  return <style data-testid="theme-override" dangerouslySetInnerHTML={{ __html: `:root{${vars.join(";")}}` }} />;
}
