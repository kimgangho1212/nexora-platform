import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/routing";
import { cn } from "@/lib/utils";

export const ABOUT_SECTIONS = ["ceo", "vision", "strengths", "network"] as const;
export type AboutSection = (typeof ABOUT_SECTIONS)[number];

/** Tabs shared by the company introduction pages. */
export async function AboutNav({ current }: { current: "intro" | AboutSection }) {
  const t = await getTranslations("about");
  return (
    <nav aria-label={t("navLabel")} className="border-b border-line bg-white">
      <ul className="container flex gap-1 overflow-x-auto [scrollbar-width:none]">
        {(["intro", ...ABOUT_SECTIONS] as const).map((k) => (
          <li key={k}>
            <Link href={k === "intro" ? "/about" : `/about/${k}`} aria-current={k === current ? "page" : undefined}
              className={cn("relative flex h-14 items-center whitespace-nowrap px-4 text-[15px] font-semibold", k === current ? "text-navy after:absolute after:inset-x-4 after:bottom-0 after:h-0.5 after:bg-gold" : "text-ink-muted hover:text-navy")}>
              {t(`tabs.${k}`)}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/** Shown where the owner has not registered real information yet. */
export function PendingInfo({ text }: { text: string }) {
  return <p className="rounded-xl border border-dashed border-line bg-surface p-8 text-center text-ink-muted" data-testid="about-pending">{text}</p>;
}
