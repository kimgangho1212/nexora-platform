"use server";

import { z } from "zod";
import { randomUUID } from "crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getCurrentUser, isStaffOrAdmin } from "@/lib/auth";
import { audit, db, save, ready } from "@/lib/demo/store";
import { defaultSiteContent, DEFAULT_THEME, IMAGE_SLOTS } from "@/lib/site/defaults";
import { MAX_UPLOAD_BYTES, mediaUrl, removeMediaFile, storeUpload } from "@/lib/site/media";
import { BANNER_PLACEMENTS, HERO_MODES, SECTION_KEYS, type SiteButton, type SiteContent } from "@/lib/site/types";
import { ButtonListSchema, DATE_RE, color, href, imagePath, l10n } from "@/lib/site/validate";
import { ICON_NAMES } from "@/components/Icon";

/**
 * Site CMS actions. Every action re-checks the admin role on the server first:
 * hiding the admin UI from other users is not relied on for security.
 */
async function requireAdmin() {
  const u = await getCurrentUser();
  if (!u || !isStaffOrAdmin(u)) throw new Error("FORBIDDEN");
  return u;
}

const content = () => db().siteContent;

async function done(actor: string, action: string, target: string) {
  content().updatedAt = new Date().toISOString();
  audit(actor, action, target);
  await save();
  revalidatePath("/", "layout");
}

function back(path: string, err?: string): never {
  redirect(err ? `${path}?error=${encodeURIComponent(err)}` : `${path}?saved=1`);
}

const firstIssue = (e: z.ZodError) => e.issues[0]?.message ?? "입력값을 확인하세요.";
const str = (fd: FormData, k: string) => String(fd.get(k) ?? "").trim();
const on = (fd: FormData, k: string) => fd.get(k) === "on" || fd.get(k) === "true";
const optImage = (fd: FormData, k: string) => {
  const v = str(fd, k);
  return v ? v : null;
};
const optColor = (fd: FormData, k: string) => {
  const v = str(fd, k);
  return v ? v : null;
};
const overlay = (fd: FormData, k = "overlay") => Math.max(0, Math.min(90, Math.round(Number(fd.get(k)) || 0)));
const L = (fd: FormData, k: string) => ({ ko: str(fd, `${k}Ko`), zh: str(fd, `${k}Zh`) });

function parseButtons(fd: FormData): SiteButton[] | string {
  let raw: unknown;
  try {
    raw = JSON.parse(String(fd.get("buttons") ?? "[]"));
  } catch {
    return "버튼 정보를 읽을 수 없습니다.";
  }
  const r = ButtonListSchema.safeParse(raw);
  return r.success ? r.data : firstIssue(r.error);
}

/** Moves an item one step up or down in an array, in place. */
function move<T extends { id: string }>(list: T[], id: string, dir: string) {
  const i = list.findIndex((x) => x.id === id);
  const j = dir === "up" ? i - 1 : i + 1;
  if (i < 0 || j < 0 || j >= list.length) return;
  [list[i], list[j]] = [list[j], list[i]];
}

// ───────── Media library ─────────
export type UploadResult = { ok: true; url: string; id: string } | { ok: false; error: string };

const UPLOAD_ERRORS = {
  empty: "파일을 선택하세요.",
  tooLarge: `파일이 너무 큽니다. ${MAX_UPLOAD_BYTES / 1024 / 1024}MB 이하로 올려주세요.`,
  type: "PNG, JPG, WEBP, GIF 이미지만 올릴 수 있습니다. (SVG·문서·실행 파일 불가)",
  limit: "미디어가 너무 많습니다. 쓰지 않는 이미지를 먼저 지워주세요.",
};

export async function uploadMedia(fd: FormData): Promise<UploadResult> {
  await ready("write");
  const admin = await requireAdmin();
  const file = fd.get("file");
  if (!(file instanceof File)) return { ok: false, error: UPLOAD_ERRORS.empty };
  const r = await storeUpload(file, admin.email, db().media.length);
  if (typeof r === "string") return { ok: false, error: UPLOAD_ERRORS[r] };
  db().media.unshift(r);
  audit(admin.email, "media.upload", r.originalName);
  await save();
  revalidatePath("/[locale]/admin", "layout");
  return { ok: true, url: mediaUrl(r), id: r.id };
}

/** Where an image is used, as readable labels. Empty = safe to delete. */
export async function mediaUsage(url: string): Promise<string[]> {
  await ready("write");
  await requireAdmin();
  return usageOf(content(), url);
}

function usageOf(c: SiteContent, url: string): string[] {
  const out: string[] = [];
  if (c.hero.bgImage === url) out.push("히어로 배경");
  c.hero.slides.forEach((s, i) => s.bgImage === url && out.push(`히어로 슬라이드 ${i + 1}`));
  SECTION_KEYS.forEach((k) => c.sections[k].bgImage === url && out.push(`섹션 배경: ${k}`));
  c.services.forEach((s) => s.image === url && out.push(`서비스 카드: ${s.title.ko}`));
  Object.entries(c.images).forEach(([k, v]) => v === url && out.push(`사진 교체: ${k}`));
  c.banners.forEach((b) => (b.image === url || b.mobileImage === url) && out.push(`광고 배너: ${b.name}`));
  const d = db();
  if (d.about.ceo.photo === url) out.push("대표자 사진");
  if (d.settings.wechatQr === url) out.push("위챗 QR 코드");
  d.companies.forEach((x) => (x.photos.includes(url) || x.productPhotos?.includes(url)) && out.push(`기업 사진: ${x.nameKo}`));
  return out;
}

export async function deleteMedia(fd: FormData) {
  await ready("write");
  const admin = await requireAdmin();
  const m = db().media.find((x) => x.id === str(fd, "id"));
  if (!m) back("/admin/site/media");
  const used = usageOf(content(), mediaUrl(m));
  if (used.length) back("/admin/site/media", `사용 중인 이미지는 지울 수 없습니다: ${used.join(", ")}`);
  db().media = db().media.filter((x) => x.id !== m.id);
  await removeMediaFile(m.file);
  await done(admin.email, "media.delete", m.originalName);
  back("/admin/site/media");
}

// ───────── Theme colors ─────────
export async function saveTheme(fd: FormData) {
  await ready("write");
  const admin = await requireAdmin();
  if (fd.get("reset") === "1") {
    content().theme = { ...DEFAULT_THEME };
  } else {
    const r = z.object({ gold: color, navy900: color, surface: color }).safeParse({ gold: str(fd, "gold"), navy900: str(fd, "navy900"), surface: str(fd, "surface") });
    if (!r.success) back("/admin/site/sections", firstIssue(r.error));
    content().theme = { gold: r.data.gold.toLowerCase(), navy900: r.data.navy900.toLowerCase(), surface: r.data.surface.toLowerCase() };
  }
  await done(admin.email, "site.theme", "theme");
  back("/admin/site/sections");
}

// ───────── Hero ─────────
const BgSchema = z.object({ bgColor: color.nullable(), bgImage: imagePath.nullable(), overlay: z.number() });

export async function saveHeroBackground(fd: FormData) {
  await ready("write");
  const admin = await requireAdmin();
  const r = BgSchema.extend({ mode: z.enum(HERO_MODES) }).safeParse({ mode: str(fd, "mode"), bgColor: optColor(fd, "bgColor"), bgImage: optImage(fd, "bgImage"), overlay: overlay(fd) });
  if (!r.success) back("/admin/site", firstIssue(r.error));
  if (r.data.mode === "image" && !r.data.bgImage) back("/admin/site", "이미지 배경을 쓰려면 이미지를 선택하세요.");
  Object.assign(content().hero, r.data, { showSearch: on(fd, "showSearch") });
  await done(admin.email, "site.hero.background", r.data.mode);
  back("/admin/site");
}

const SlideSchema = z.object({
  eyebrow: l10n(80),
  title1: l10n(80),
  title2: l10n(80),
  desc: l10n(300),
  bgImage: imagePath.nullable(),
});

export async function saveSlide(fd: FormData) {
  await ready("write");
  const admin = await requireAdmin();
  const s = content().hero.slides.find((x) => x.id === str(fd, "id"));
  if (!s) back("/admin/site");
  const r = SlideSchema.safeParse({ eyebrow: L(fd, "eyebrow"), title1: L(fd, "title1"), title2: L(fd, "title2"), desc: L(fd, "desc"), bgImage: optImage(fd, "bgImage") });
  if (!r.success) back("/admin/site", firstIssue(r.error));
  if (!r.data.title1.ko && !r.data.title2.ko) back("/admin/site", "슬라이드 제목(한국어)을 입력하세요.");
  const buttons = parseButtons(fd);
  if (typeof buttons === "string") back("/admin/site", buttons);
  Object.assign(s, r.data, { buttons, enabled: on(fd, "enabled") });
  await done(admin.email, "site.slide.update", s.id);
  back("/admin/site");
}

export async function addSlide() {
  await ready("write");
  const admin = await requireAdmin();
  const slides = content().hero.slides;
  if (slides.length >= 8) back("/admin/site", "슬라이드는 최대 8개입니다.");
  const e = { ko: "", zh: "" };
  slides.push({ id: `slide-${randomUUID().slice(0, 8)}`, enabled: false, eyebrow: e, title1: { ko: "새 슬라이드 제목", zh: "" }, title2: e, desc: e, buttons: [], bgImage: null });
  await done(admin.email, "site.slide.add", "hero");
  back("/admin/site");
}

export async function slideOp(fd: FormData) {
  await ready("write");
  const admin = await requireAdmin();
  const hero = content().hero;
  const id = str(fd, "id");
  const op = str(fd, "op");
  if (op === "delete") {
    if (hero.slides.length <= 1) back("/admin/site", "슬라이드는 최소 1개가 있어야 합니다.");
    hero.slides = hero.slides.filter((x) => x.id !== id);
  } else if (op === "up" || op === "down") move(hero.slides, id, op);
  await done(admin.email, `site.slide.${op}`, id);
  back("/admin/site");
}

// ───────── Sections ─────────
export async function saveSection(fd: FormData) {
  await ready("write");
  const admin = await requireAdmin();
  const key = str(fd, "key") as (typeof SECTION_KEYS)[number];
  if (!SECTION_KEYS.includes(key)) back("/admin/site/sections");
  const r = BgSchema.safeParse({ bgColor: optColor(fd, "bgColor"), bgImage: optImage(fd, "bgImage"), overlay: overlay(fd) });
  if (!r.success) back("/admin/site/sections", firstIssue(r.error));
  content().sections[key] = { ...r.data, visible: on(fd, "visible") };
  await done(admin.email, "site.section", key);
  back("/admin/site/sections");
}

// ───────── Service cards ─────────
const ServiceSchema = z.object({
  title: l10n(60).refine((l) => l.ko.length > 0, "카드 제목(한국어)을 입력하세요."),
  desc: l10n(200),
  href,
  icon: z.string().refine((v) => (ICON_NAMES as readonly string[]).includes(v), "아이콘을 목록에서 고르세요."),
  image: imagePath.nullable(),
});

export async function saveServiceCard(fd: FormData) {
  await ready("write");
  const admin = await requireAdmin();
  const s = content().services.find((x) => x.id === str(fd, "id"));
  if (!s) back("/admin/site/buttons");
  const r = ServiceSchema.safeParse({ title: L(fd, "title"), desc: L(fd, "desc"), href: str(fd, "href"), icon: str(fd, "icon"), image: optImage(fd, "image") });
  if (!r.success) back("/admin/site/buttons", firstIssue(r.error));
  Object.assign(s, r.data, { enabled: on(fd, "enabled") });
  await done(admin.email, "site.service.update", s.id);
  back("/admin/site/buttons");
}

export async function serviceOp(fd: FormData) {
  await ready("write");
  const admin = await requireAdmin();
  const c = content();
  const id = str(fd, "id");
  const op = str(fd, "op");
  if (op === "add") {
    if (c.services.length >= 16) back("/admin/site/buttons", "서비스 카드는 최대 16개입니다.");
    c.services.push({ id: `svc-${randomUUID().slice(0, 8)}`, enabled: false, title: { ko: "새 서비스", zh: "" }, desc: { ko: "", zh: "" }, href: "/services", icon: "LayoutGrid", image: null });
  } else if (op === "delete") c.services = c.services.filter((x) => x.id !== id);
  else if (op === "up" || op === "down") move(c.services, id, op);
  await done(admin.email, `site.service.${op}`, id || "new");
  back("/admin/site/buttons");
}

// ───────── Contact band buttons + floating buttons ─────────
export async function saveContactButtons(fd: FormData) {
  await ready("write");
  const admin = await requireAdmin();
  const buttons = parseButtons(fd);
  if (typeof buttons === "string") back("/admin/site/buttons", buttons);
  content().contactButtons = buttons;
  content().floatingButtons = on(fd, "floatingButtons");
  await done(admin.email, "site.buttons.contact", `${buttons.length}`);
  back("/admin/site/buttons");
}

// ───────── Built-in photo replacement ─────────
export async function setImageSlot(fd: FormData) {
  await ready("write");
  const admin = await requireAdmin();
  const key = str(fd, "key");
  if (!IMAGE_SLOTS.some((s) => s.key === key)) back("/admin/site/images");
  const v = str(fd, "image");
  if (!v || fd.get("reset") === "1") delete content().images[key];
  else {
    const r = imagePath.safeParse(v);
    if (!r.success) back("/admin/site/images", firstIssue(r.error));
    content().images[key] = r.data;
  }
  await done(admin.email, "site.image", key);
  back("/admin/site/images");
}

// ───────── Ad banners ─────────
const BannerSchema = z
  .object({
    name: z.string().trim().min(1, "관리용 이름을 입력하세요.").max(80),
    placement: z.enum(BANNER_PLACEMENTS),
    image: imagePath,
    mobileImage: imagePath.nullable(),
    alt: l10n(150).refine((l) => l.ko.length > 0, "대체 텍스트(한국어)를 입력하세요. 화면낭독기 이용자에게 읽힙니다."),
    href: href.nullable(),
    startDate: z.string().regex(DATE_RE).nullable(),
    endDate: z.string().regex(DATE_RE).nullable(),
  })
  .refine((b) => !b.startDate || !b.endDate || b.startDate <= b.endDate, "종료일이 시작일보다 빠릅니다.");

export async function saveBanner(fd: FormData) {
  await ready("write");
  const admin = await requireAdmin();
  const id = str(fd, "id");
  const formPath = id ? `/admin/site/banners/${id}` : "/admin/site/banners/new";
  const r = BannerSchema.safeParse({
    name: str(fd, "name"),
    placement: str(fd, "placement"),
    image: str(fd, "image"),
    mobileImage: optImage(fd, "mobileImage"),
    alt: L(fd, "alt"),
    href: str(fd, "href") || null,
    startDate: str(fd, "startDate") || null,
    endDate: str(fd, "endDate") || null,
  });
  if (!r.success) back(formPath, firstIssue(r.error));
  const banners = content().banners;
  const now = new Date().toISOString();
  const fields = { ...r.data, newTab: on(fd, "newTab"), enabled: on(fd, "enabled"), showAdLabel: on(fd, "showAdLabel"), updatedAt: now };
  if (id) {
    const b = banners.find((x) => x.id === id);
    if (!b) back("/admin/site/banners");
    Object.assign(b, fields);
  } else {
    if (banners.length >= 50) back(formPath, "배너는 최대 50개입니다.");
    banners.push({ id: randomUUID(), order: banners.length, ...fields });
  }
  await done(admin.email, id ? "banner.update" : "banner.create", r.data.name);
  back("/admin/site/banners");
}

export async function bannerOp(fd: FormData) {
  await ready("write");
  const admin = await requireAdmin();
  const c = content();
  const id = str(fd, "id");
  const op = str(fd, "op");
  const b = c.banners.find((x) => x.id === id);
  if (!b) back("/admin/site/banners");
  if (op === "delete") c.banners = c.banners.filter((x) => x.id !== id);
  else if (op === "toggle") b.enabled = !b.enabled;
  else if (op === "up" || op === "down") {
    const sorted = [...c.banners].sort((x, y) => x.order - y.order);
    move(sorted, id, op);
    sorted.forEach((x, i) => (x.order = i));
  }
  await done(admin.email, `banner.${op}`, b.name);
  back("/admin/site/banners");
}

// ───────── Reset ─────────
export async function resetSiteContent(fd: FormData) {
  await ready("write");
  const admin = await requireAdmin();
  const area = str(fd, "area");
  const d = defaultSiteContent();
  const c = content();
  if (area === "hero") c.hero = d.hero;
  else if (area === "sections") c.sections = d.sections;
  else if (area === "buttons") {
    c.services = d.services;
    c.contactButtons = d.contactButtons;
    c.floatingButtons = true;
  } else if (area === "images") c.images = {};
  else back("/admin/site");
  await done(admin.email, "site.reset", area);
  back(area === "hero" ? "/admin/site" : `/admin/site/${area}`);
}
