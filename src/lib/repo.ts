import "server-only";
import type { BannerPlacement } from "@/lib/site/types";
import { db } from "./demo/store";
import type { Category, Company, CompanyType, Exhibition, NavItem, Notice, ServicePrice, User, CompanyVerification } from "./types";
import { REGIONS } from "./demo/reference";

const byOrder = <T extends { order?: number }>(a: T, b: T) => (a.order ?? 0) - (b.order ?? 0);

/** Industry categories shown on the site (admin can add, hide, reorder and delete). */
export function categories(): Category[] {
  return db().categories.filter((c) => !c.hidden).sort(byOrder);
}
/** Every category including hidden ones, for admin screens and lookups. */
export function allCategories(): Category[] {
  return [...db().categories].sort(byOrder);
}
export function categoryBySlug(slug: string) {
  return db().categories.find((c) => c.slug === slug);
}
export function navItems(): NavItem[] {
  return db().navItems.filter((n) => !n.hidden).sort(byOrder);
}

export interface CompanyQuery {
  q?: string;
  type?: "all" | "company" | "product" | "manufacturer" | "expert";
  region?: string;
  category?: string;
  /** Education companies: subject field and teaching area. */
  field?: string;
  area?: string;
  companyType?: CompanyType | "";
  /** Leave this company type out (the main search keeps wholesalers on their own page). */
  excludeType?: CompanyType;
  oem?: boolean;
  odm?: boolean;
  exportable?: boolean;
  maxMoq?: number;
  verification?: CompanyVerification | "";
  sort?: "relevance" | "newest" | "updated";
  page?: number;
  pageSize?: number;
}

/** The owner switched the site to real operation at /admin/mode. */
export function isLiveMode() {
  return db().settings.operationMode === "live";
}
/** Sample data is never shown in live mode, whatever the demo switch says. */
export function showDemoData() {
  return !isLiveMode() && db().settings.demoDataEnabled;
}

/** Live mode shows only real companies whose registration was checked. */
export function isCompanyVisible(c: Company) {
  if (!c.isPublic) return false;
  if (isLiveMode()) return !c.isDemo && c.verification !== "unverified";
  return db().settings.demoDataEnabled || !c.isDemo;
}
function visibleCompanies(): Company[] {
  return db().companies.filter(isCompanyVisible);
}
const VERIFICATION_RANK: Record<CompanyVerification, number> = { unverified: 0, basic: 1, detailed: 2, onsite: 3 };

function score(c: Company, q: string, type: CompanyQuery["type"]) {
  const needle = q.toLowerCase();
  const nameHay = [c.nameKo, c.nameZh, c.nameEn].join(" ").toLowerCase();
  const productHay = c.products.map((p) => `${p.ko} ${p.zh}`).join(" ").toLowerCase();
  const cat = categoryBySlug(c.categorySlug);
  const reg = REGIONS.find((r) => r.code === c.regionCode);
  const metaHay = [cat?.name.ko, cat?.name.zh, reg?.name.ko, reg?.name.zh, c.city?.ko, c.city?.zh].join(" ").toLowerCase();
  let s = 0;
  if (type !== "product" && nameHay.includes(needle)) s += 10;
  if (type !== "company" && productHay.includes(needle)) s += 6;
  if (type === "all" || type === undefined || type === "manufacturer") if (metaHay.includes(needle)) s += 3;
  // Keyword helpers like "중국OEM", "중국공장"
  const k = needle.replace(/^중국/, "");
  if (k !== needle && k) {
    if (k.includes("oem") && c.oem) s += 2;
    if (k.includes("odm") && c.odm) s += 2;
    if ((k.includes("공장") || k.includes("제조")) && c.type === "manufacturer") s += 2;
    if (k.includes("금형") && c.categorySlug === "mold-plastic") s += 4;
    if ((k.includes("소싱") || k.includes("무역")) && c.exportable) s += 1;
  }
  return s;
}

export function searchCompanies(query: CompanyQuery) {
  const pageSize = query.pageSize ?? 12;
  const page = Math.max(1, query.page ?? 1);
  let list = visibleCompanies();
  if (query.type === "manufacturer") list = list.filter((c) => c.type === "manufacturer");
  if (query.region) list = list.filter((c) => c.regionCode === query.region);
  if (query.category) list = list.filter((c) => c.categorySlug === query.category);
  if (query.field) list = list.filter((c) => c.eduField === query.field);
  if (query.area) list = list.filter((c) => c.eduArea === query.area);
  if (query.companyType) list = list.filter((c) => c.type === query.companyType);
  if (query.excludeType) list = list.filter((c) => c.type !== query.excludeType);
  if (query.oem) list = list.filter((c) => c.oem === true);
  if (query.odm) list = list.filter((c) => c.odm === true);
  if (query.exportable) list = list.filter((c) => c.exportable === true);
  if (query.maxMoq) list = list.filter((c) => c.moq !== null && c.moq <= query.maxMoq!);
  if (query.verification) list = list.filter((c) => c.verification === query.verification);

  let scored = list.map((c) => ({ c, s: query.q ? score(c, query.q.trim(), query.type) : 0 }));
  if (query.q?.trim()) scored = scored.filter((x) => x.s > 0);

  const sort = query.sort ?? "relevance";
  scored.sort((a, b) => {
    if (sort === "newest") return b.c.createdAt.localeCompare(a.c.createdAt);
    if (sort === "updated") return b.c.updatedAt.localeCompare(a.c.updatedAt);
    return b.s - a.s || VERIFICATION_RANK[b.c.verification] - VERIFICATION_RANK[a.c.verification] || b.c.updatedAt.localeCompare(a.c.updatedAt);
  });
  const total = scored.length;
  const items = scored.slice((page - 1) * pageSize, page * pageSize).map((x) => x.c);
  return { items, total, page, pageSize, totalPages: Math.max(1, Math.ceil(total / pageSize)) };
}

export function getCompany(slug: string) {
  return visibleCompanies().find((c) => c.slug === slug) ?? null;
}

export function featuredCompanies() {
  return visibleCompanies().filter((c) => c.featured).slice(0, 6);
}

export function similarCompanies(c: Company) {
  return visibleCompanies().filter((x) => x.categorySlug === c.categorySlug && x.slug !== c.slug).slice(0, 3);
}

export function publishedPosts() {
  return db().posts.filter((p) => p.status === "published" && !(isLiveMode() && p.isDemo)).sort((a, b) => (b.publishedAt ?? "").localeCompare(a.publishedAt ?? ""));
}

export function getPost(slug: string) {
  return publishedPosts().find((p) => p.slug === slug) ?? null;
}

export function publicExperts() {
  return db().experts.filter((e) => e.approved && (showDemoData() || !e.isDemo));
}

export function faqs() {
  return [...db().faqs].sort((a, b) => a.order - b.order);
}

export function plans() {
  return db().plans.filter((p) => p.isPublic);
}

export function settings() {
  return db().settings;
}

// ───────── Exhibitions (company members only) ─────────
export type ExhibitionAccess = "ok" | "login" | "notCompany" | "pending";

/** Approved Korean/Chinese company members and admins can read trade show info. */
export function exhibitionAccess(user: User | null): ExhibitionAccess {
  if (db().settings.exhibitionsPublic) return "ok";
  if (!user) return "login";
  if (user.role === "admin" || user.role === "staff") return "ok";
  if (user.role !== "kr_company" && user.role !== "cn_company") return "notCompany";
  return user.approval === "approved" && !user.suspended ? "ok" : "pending";
}

/** Upcoming first (by start date), then entries without confirmed dates, then past ones. */
export function listExhibitions(opts: { industry?: string; past?: boolean; country?: "KR" | "CN"; q?: string; month?: string } = {}): Exhibition[] {
  const d = db();
  const today = new Date().toISOString().slice(0, 10);
  const q = opts.q?.trim().toLowerCase();
  const hay = (e: Exhibition) => [e.name.ko, e.name.zh, e.city.ko, e.city.zh, e.venue?.ko, e.venue?.zh, e.organizer, ...e.industries.flatMap((s) => [categoryBySlug(s)?.name.ko, categoryBySlug(s)?.name.zh])].join(" ").toLowerCase();
  // The month filter only matches fairs with confirmed dates.
  const inMonth = (e: Exhibition) => !!e.startDate && e.scheduleStatus === "confirmed" && e.startDate.slice(0, 7) <= opts.month! && (e.endDate ?? e.startDate).slice(0, 7) >= opts.month!;
  const list = d.exhibitions.filter((e) => e.isPublic && (showDemoData() || !e.isDemo)
    && (!opts.industry || e.industries.includes(opts.industry)) && (!opts.country || e.country === opts.country)
    && (!q || hay(e).includes(q)) && (!opts.month || inMonth(e)));
  const isPast = (e: Exhibition) => !!(e.endDate ?? e.startDate) && (e.endDate ?? e.startDate)! < today;
  return list
    .filter((e) => (opts.past ? isPast(e) : !isPast(e)))
    .sort((a, b) => (opts.past ? (b.startDate ?? "").localeCompare(a.startDate ?? "") : (a.startDate ?? "9999").localeCompare(b.startDate ?? "9999")));
}

export function getExhibition(id: string) {
  const e = db().exhibitions.find((x) => x.id === id);
  return e && e.isPublic && (showDemoData() || !e.isDemo) ? e : null;
}

// ───────── Price list, notices, company introduction ─────────
export function servicePrices(): ServicePrice[] {
  return [...db().servicePrices].sort(byOrder);
}
export function servicePrice(key: string) {
  return db().servicePrices.find((p) => p.key === key);
}
export function about() {
  return db().about;
}
export function publishedNotices(): Notice[] {
  return db().notices.filter((n) => n.published).sort((a, b) => Number(b.pinned) - Number(a.pinned) || (b.publishedAt ?? "").localeCompare(a.publishedAt ?? ""));
}

// ───────── Site content (admin CMS) ─────────
export function siteContent() {
  return db().siteContent;
}

/** Ad banners that are switched on and inside their date range, for one placement. */
export function activeBanners(placement: BannerPlacement, today = new Date().toISOString().slice(0, 10)) {
  return db()
    .siteContent.banners.filter((b) => b.enabled && b.placement === placement && (!b.startDate || b.startDate <= today) && (!b.endDate || b.endDate >= today))
    .sort((a, b) => a.order - b.order);
}

/** Built-in photo path, or the admin's replacement for that slot. */
export function slotImage(key: string, fallback: string) {
  return db().siteContent.images[key] ?? fallback;
}
