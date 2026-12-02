import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export type L10n = { ko: string; zh: string };
export function tr(v: L10n | undefined | null, locale: string): string {
  if (!v) return "";
  return locale === "zh" ? v.zh : v.ko;
}

export function formatKRW(n: number, locale = "ko") {
  return locale === "zh" ? `₩${n.toLocaleString("en-US")}` : `${n.toLocaleString("ko-KR")}원`;
}

export function formatDate(iso: string | null | undefined, locale = "ko") {
  if (!iso) return null;
  return new Date(iso).toLocaleDateString(locale === "zh" ? "zh-CN" : "ko-KR", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
}

export function slugify(s: string) {
  return s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}
