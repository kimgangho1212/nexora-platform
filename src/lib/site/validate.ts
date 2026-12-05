import { z } from "zod";
import { BUTTON_STYLES } from "./types";

/** Media served by /api/media, or one of the built-in photos shipped in /public/home/photos. */
export const IMAGE_PATH_RE = /^(\/api\/media\/[a-f0-9-]{36}\.(?:png|jpg|webp|gif)|\/home\/photos\/[a-z0-9-]+\.webp)$/;
export const COLOR_RE = /^#[0-9a-fA-F]{6}$/;
export const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

/** Only same-site paths ("/x", not "//x") and http(s) URLs. Blocks javascript:, data:, etc. */
export function isSafeHref(v: string): boolean {
  if (v.length > 500) return false;
  if (/^\/(?![/\\])/.test(v)) return !/[\s<>"']/.test(v);
  try {
    const u = new URL(v);
    return u.protocol === "https:" || u.protocol === "http:";
  } catch {
    return false;
  }
}
export const isExternal = (href: string) => /^https?:\/\//.test(href);

export const l10n = (max: number) => z.object({ ko: z.string().trim().max(max), zh: z.string().trim().max(max) });
export const href = z.string().trim().refine(isSafeHref, "링크는 /로 시작하는 사이트 내부 경로나 http(s):// 주소만 쓸 수 있습니다.");
export const imagePath = z.string().regex(IMAGE_PATH_RE, "이미지는 미디어 라이브러리에서 선택해야 합니다.");
export const color = z.string().regex(COLOR_RE, "색상은 #RRGGBB 형식이어야 합니다.");

export const ButtonSchema = z.object({
  id: z.string().regex(/^[a-z0-9-]{1,40}$/),
  label: l10n(40).refine((l) => l.ko.length > 0, "버튼 이름(한국어)을 입력하세요."),
  href,
  style: z.enum(BUTTON_STYLES),
  newTab: z.boolean(),
  enabled: z.boolean(),
});
export const ButtonListSchema = z.array(ButtonSchema).max(6, "버튼은 최대 6개까지 넣을 수 있습니다.");

/** "#c2a15f" → "194 161 95" for the rgb(var(--c-*)) palette. */
export function hexToChannels(hex: string): string {
  const n = parseInt(hex.slice(1), 16);
  return `${(n >> 16) & 255} ${(n >> 8) & 255} ${n & 255}`;
}

/** Lighten (amt>0) or darken (amt<0) a hex color by mixing with white/black. */
export function shade(hex: string, amt: number): string {
  const n = parseInt(hex.slice(1), 16);
  const ch = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((c) => Math.round(amt >= 0 ? c + (255 - c) * amt : c * (1 + amt)));
  return "#" + ch.map((c) => c.toString(16).padStart(2, "0")).join("");
}

/** Splits "a **b** c" into segments; odd indexes are highlighted. Plain text only, never HTML. */
export function highlightSegments(s: string): string[] {
  return s.split("**");
}
