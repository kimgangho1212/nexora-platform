import type { L10n } from "@/lib/utils";

/**
 * Admin-editable site content (CMS).
 * Every field is structured data: no raw HTML, no scripts, no arbitrary CSS.
 * Links, colors and image paths are validated on the server before they are stored.
 */

export const BUTTON_STYLES = ["gold", "ghost", "navy", "outline"] as const;
export type ButtonStyle = (typeof BUTTON_STYLES)[number];

export interface SiteButton {
  id: string;
  label: L10n;
  /** "/path" inside the site or an absolute http(s) URL. */
  href: string;
  style: ButtonStyle;
  newTab: boolean;
  enabled: boolean;
}

export interface HeroSlide {
  id: string;
  enabled: boolean;
  eyebrow: L10n;
  title1: L10n;
  /** `**text**` is shown in the accent color. */
  title2: L10n;
  desc: L10n;
  buttons: SiteButton[];
  /** Optional per-slide background image, shown over the hero background. */
  bgImage: string | null;
}

export const HERO_MODES = ["globe", "image", "color"] as const;
export type HeroMode = (typeof HERO_MODES)[number];

export interface Background {
  bgColor: string | null;
  bgImage: string | null;
  /** Dark overlay on top of the image, 0–90 (%). */
  overlay: number;
}

export const SECTION_KEYS = ["services", "audience", "industries", "featured", "process", "plans", "news", "faq", "contact"] as const;
export type SectionKey = (typeof SECTION_KEYS)[number];

export const SECTION_LABELS: Record<SectionKey, string> = {
  services: "핵심 서비스",
  audience: "어떤 서비스가 필요하신가요?",
  industries: "산업 분야",
  featured: "추천 기업",
  process: "진행 절차",
  plans: "구독 상품",
  news: "뉴스·인사이트",
  faq: "자주 묻는 질문",
  contact: "하단 상담 배너",
};

export interface SectionSettings extends Background {
  visible: boolean;
}

export interface ServiceCard {
  id: string;
  enabled: boolean;
  title: L10n;
  desc: L10n;
  href: string;
  icon: string;
  /** Built-in 3D object in public/home/3d, set for the default cards only. */
  art?: string | null;
  /** Optional background photo, shown instead of the 3D object. */
  image: string | null;
}

export const BANNER_PLACEMENTS = ["home_top", "home_middle", "home_bottom", "companies_top"] as const;
export type BannerPlacement = (typeof BANNER_PLACEMENTS)[number];
export const PLACEMENT_LABELS: Record<BannerPlacement, string> = {
  home_top: "홈 · 히어로 바로 아래",
  home_middle: "홈 · 산업 분야 아래",
  home_bottom: "홈 · 하단 상담 배너 위",
  companies_top: "기업 검색 · 목록 위",
};

export interface AdBanner {
  id: string;
  /** Internal name, admin only. */
  name: string;
  placement: BannerPlacement;
  image: string;
  /** Optional separate image for phones. */
  mobileImage: string | null;
  alt: L10n;
  href: string | null;
  newTab: boolean;
  enabled: boolean;
  /** YYYY-MM-DD, inclusive. null = no limit. */
  startDate: string | null;
  endDate: string | null;
  order: number;
  /** Shown as a small "AD / 광고" label. Paid placements must stay labelled. */
  showAdLabel: boolean;
  updatedAt: string;
}

export interface ThemeColors {
  /** Accent (buttons, highlights). */
  gold: string;
  /** Dark background (hero, footer, dark sections). */
  navy900: string;
  /** Light section background. */
  surface: string;
}

export interface SiteContent {
  theme: ThemeColors;
  hero: Background & { mode: HeroMode; showSearch: boolean; slides: HeroSlide[] };
  sections: Record<SectionKey, SectionSettings>;
  services: ServiceCard[];
  contactButtons: SiteButton[];
  floatingButtons: boolean;
  /** Replacement for built-in photos: slot key → image path. */
  images: Record<string, string>;
  banners: AdBanner[];
  updatedAt: string | null;
  /** Bumped when the default home content changes, so untouched defaults are refreshed once. */
  contentVersion?: number;
}

export interface MediaItem {
  id: string;
  /** File name on disk / storage key, e.g. "<uuid>.webp". */
  file: string;
  originalName: string;
  mime: string;
  size: number;
  width: number | null;
  height: number | null;
  uploadedAt: string;
  uploadedBy: string;
}
