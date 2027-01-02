"use server";

import { z } from "zod";
import { randomUUID } from "crypto";
import { revalidatePath } from "next/cache";
import { getCurrentUser, isStaffOrAdmin } from "@/lib/auth";
import { audit, db, save, ready } from "@/lib/demo/store";
import { EDU_AREAS, EDU_FIELDS, REGIONS } from "@/lib/demo/reference";
import { COMPANY_VERIFICATIONS, CONSULTATION_STATUSES, DEAL_STAGES, type Company, type CompanyVerification, type DealStage, type ConsultationStatus, type Exhibition } from "@/lib/types";
import { redirect } from "next/navigation";
import { slugify } from "@/lib/utils";
import { IMAGE_PATH_RE } from "@/lib/site/validate";
import { removeLogo, saveLogo } from "@/lib/company-logo";

/** Every admin action re-checks the role server-side. Client-provided roles are never trusted. */
async function requireAdmin() {
  const u = await getCurrentUser();
  if (!u || !isStaffOrAdmin(u)) throw new Error("FORBIDDEN");
  return u;
}

/** Owner-only: prices and staff accounts. */
async function requireOwner() {
  const u = await getCurrentUser();
  if (!u || u.role !== "admin") throw new Error("FORBIDDEN");
  return u;
}

async function done(actor: string, action: string, target: string) {
  audit(actor, action, target);
  await save();
  revalidatePath("/[locale]/admin", "layout");
}

// ───────── Consultations ─────────
export async function updateConsultation(fd: FormData) {
  await ready("write");
  const admin = await requireAdmin();
  const id = String(fd.get("id"));
  const c = db().consultations.find((x) => x.id === id);
  if (!c) return;
  const status = String(fd.get("status") || "") as ConsultationStatus;
  const assignee = String(fd.get("assignee") ?? "").trim().slice(0, 50);
  const memo = String(fd.get("memo") ?? "").slice(0, 4000);
  const note = String(fd.get("note") ?? "").trim().slice(0, 300);
  const now = new Date().toISOString();
  if (CONSULTATION_STATUSES.includes(status) && status !== c.status) {
    c.status = status;
    c.history.push({ status, at: now, by: admin.name, ...(note ? { note } : {}) });
  }
  c.assignee = assignee || null;
  c.internalMemo = memo || null;
  const stage = String(fd.get("dealStage") ?? "") as DealStage;
  if (DEAL_STAGES.includes(stage)) {
    const contractDate = String(fd.get("contractDate") ?? "").trim();
    const next = { stage, contractDate: /^\d{4}-\d{2}-\d{2}$/.test(contractDate) ? contractDate : null, note: String(fd.get("dealNote") ?? "").trim().slice(0, 1000) || null };
    if (stage !== "none" || c.deal) {
      if (next.stage !== c.deal?.stage || next.contractDate !== c.deal?.contractDate || next.note !== c.deal?.note) c.deal = { ...next, updatedAt: now, updatedBy: admin.name };
    }
  }
  c.updatedAt = now;
  await done(admin.email, "consultation.update", c.ticket);
}

// ───────── Members ─────────
export async function updateMember(fd: FormData) {
  await ready("write");
  const admin = await requireAdmin();
  const id = String(fd.get("id"));
  const op = String(fd.get("op"));
  const u = db().users.find((x) => x.id === id);
  if (!u || u.id === admin.id || u.role === "admin") return;
  // Only the owner admin manages staff accounts.
  if (admin.role !== "admin" && (u.role === "staff" || op === "staff" || op === "unstaff")) return;
  if (op === "approve") u.approval = "approved";
  if (op === "reject") u.approval = "rejected";
  if (op === "suspend") u.suspended = true;
  if (op === "unsuspend") u.suspended = false;
  // Staff can use the inbox only. Admin rights are never granted from here.
  if (op === "staff") { u.role = "staff"; u.approval = "approved"; }
  if (op === "unstaff" && u.role === "staff") u.role = "individual";
  await done(admin.email, `member.${op}`, u.email);
}

// ───────── Companies ─────────
const photoList = z.string().optional().default("[]").transform((v, ctx) => {
  try {
    const list = JSON.parse(v || "[]");
    if (Array.isArray(list) && list.length <= 12 && list.every((x) => typeof x === "string" && IMAGE_PATH_RE.test(x))) return list as string[];
  } catch { /* fall through */ }
  ctx.addIssue({ code: "custom", message: "사진 경로를 확인하세요" });
  return z.NEVER;
});
const CompanySchema = z.object({
  nameKo: z.string().trim().min(1).max(120),
  nameZh: z.string().trim().min(1).max(120),
  nameEn: z.string().trim().max(160).optional().default(""),
  regionCode: z.string().refine((v) => REGIONS.some((r) => r.code === v), "region"),
  categorySlug: z.string().refine((v) => db().categories.some((c) => c.slug === v), "category"),
  type: z.enum(["manufacturer", "trading", "wholesale"]),
  products: z.string().trim().max(500).optional().default(""),
  introKo: z.string().trim().max(3000).optional().default(""),
  introZh: z.string().trim().max(3000).optional().default(""),
  oem: z.enum(["", "true", "false"]).optional().default(""),
  odm: z.enum(["", "true", "false"]).optional().default(""),
  exportable: z.enum(["", "true", "false"]).optional().default(""),
  moq: z.string().trim().regex(/^\d*$/).optional().default(""),
  creditCode: z.string().trim().max(18).optional().default(""),
  website: z.string().trim().url().or(z.literal("")).optional().default(""),
  source: z.string().trim().min(1).max(200),
  isPublic: z.enum(["true", "false"]).optional().default("true"),
  establishedAt: z.string().trim().regex(/^(\d{4}-\d{2}-\d{2})?$/).optional().default(""),
  registeredCapital: z.string().trim().max(100).optional().default(""),
  legalRepresentative: z.string().trim().max(100).optional().default(""),
  sampleAvailable: z.enum(["", "true", "false"]).optional().default(""),
  cityKo: z.string().trim().max(80).optional().default(""),
  cityZh: z.string().trim().max(80).optional().default(""),
  moqUnitKo: z.string().trim().max(20).optional().default(""),
  moqUnitZh: z.string().trim().max(20).optional().default(""),
  capacityKo: z.string().trim().max(300).optional().default(""),
  capacityZh: z.string().trim().max(300).optional().default(""),
  exportKo: z.string().trim().max(300).optional().default(""),
  exportZh: z.string().trim().max(300).optional().default(""),
  certifications: z.string().trim().max(300).optional().default(""),
  lastCheckedAt: z.string().trim().regex(/^(\d{4}-\d{2}-\d{2})?$/).refine((v) => !v || v <= new Date(Date.now() + 86400000).toISOString().slice(0, 10), "미래 날짜는 넣을 수 없습니다").optional().default(""),
  photos: photoList,
  productPhotos: photoList,
  eduField: z.string().refine((v) => v === "" || EDU_FIELDS.some((f) => f.code === v), "eduField").optional().default(""),
  eduArea: z.string().refine((v) => v === "" || EDU_AREAS.some((a) => a.code === v), "eduArea").optional().default(""),
});

const tri = (v: string) => (v === "" ? null : v === "true");
const pair = (ko: string, zh: string) => (ko || zh ? { ko: ko || zh, zh: zh || ko } : null);
/** Fields shared by create and edit. Empty means "not checked" and is shown as 확인 필요. */
function extraFields(v: z.infer<typeof CompanySchema>) {
  return {
    sampleAvailable: tri(v.sampleAvailable), city: pair(v.cityKo, v.cityZh), moqUnit: pair(v.moqUnitKo, v.moqUnitZh),
    capacity: pair(v.capacityKo, v.capacityZh), exportExperience: pair(v.exportKo, v.exportZh),
    certifications: v.certifications.split(/[,，、]/).map((s) => s.trim()).filter(Boolean).slice(0, 20),
    lastCheckedAt: v.lastCheckedAt || null, photos: v.photos, productPhotos: v.productPhotos,
  };
}

const LOGO_ERRORS = { tooLarge: "로고 파일은 2MB 이하만 올릴 수 있습니다.", type: "로고는 PNG, JPG, WEBP 이미지만 올릴 수 있습니다." } as const;

/** Reads the optional logo file from the company form. undefined = unchanged, null = removed. */
async function logoFromForm(fd: FormData): Promise<{ url?: string | null; error?: string }> {
  const r = await saveLogo(fd.get("logo") as File | null);
  if (r === "tooLarge" || r === "type") return { error: LOGO_ERRORS[r] };
  if (r) return { url: r };
  if (fd.get("removeLogo") === "on") return { url: null };
  return {};
}

function buildCompany(v: z.infer<typeof CompanySchema>): Company {
  const now = new Date().toISOString();
  const base = slugify(v.nameEn || v.creditCode || randomUUID().slice(0, 8)) || randomUUID().slice(0, 8);
  let slug = base;
  let n = 2;
  while (db().companies.some((c) => c.slug === slug)) slug = `${base}-${n++}`;
  const products = v.products.split(/[,，、]/).map((s) => s.trim()).filter(Boolean).map((p) => ({ ko: p, zh: p }));
  return {
    id: randomUUID(), slug, nameKo: v.nameKo, nameZh: v.nameZh, nameEn: v.nameEn, regionCode: v.regionCode,
    categorySlug: v.categorySlug, type: v.type, products, eduField: v.eduField || null, eduArea: v.eduArea || null,
    intro: v.introKo || v.introZh ? { ko: v.introKo || v.introZh, zh: v.introZh || v.introKo } : null,
    oem: tri(v.oem), odm: tri(v.odm), moq: v.moq ? Number(v.moq) : null, exportable: tri(v.exportable),
    verification: "unverified", featured: false, isPublic: v.isPublic === "true", isDemo: false,
    creditCode: v.creditCode || null, establishedAt: v.establishedAt || null, registeredCapital: v.registeredCapital || null,
    legalRepresentative: v.legalRepresentative || null,
    website: v.website || null, source: v.source, collectedAt: now, verifiedAt: null, verifiedBy: null,
    ...extraFields(v), createdAt: now, updatedAt: now,
  };
}

function findDuplicate(input: { creditCode?: string | null; nameZh?: string; regionCode?: string }) {
  return db().companies.find(
    (c) =>
      (input.creditCode && c.creditCode && c.creditCode === input.creditCode) ||
      (input.nameZh && c.nameZh.replace(/（演示）$/, "") === input.nameZh && c.regionCode === input.regionCode),
  );
}

export async function createCompany(_: { ok: boolean; error?: string; slug?: string }, fd: FormData) {
  await ready("write");
  const admin = await requireAdmin();
  const parsed = CompanySchema.safeParse(Object.fromEntries(fd.entries()));
  if (!parsed.success) return { ok: false, error: parsed.error.issues.map((i) => `${i.path[0]}: ${i.message}`).join(", ") };
  const dup = findDuplicate(parsed.data);
  if (dup) return { ok: false, error: `duplicate: ${dup.nameZh} (${dup.slug})` };
  const logo = await logoFromForm(fd);
  if (logo.error) return { ok: false, error: logo.error };
  const c = buildCompany(parsed.data);
  if (logo.url) c.logo = logo.url;
  db().companies.unshift(c);
  await done(admin.email, "company.create", c.slug);
  return { ok: true, slug: c.slug };
}

/** Edits an existing company's details. Verification status is changed separately in the list. */
export async function updateCompany(_: { ok: boolean; error?: string; slug?: string }, fd: FormData) {
  await ready("write");
  const admin = await requireAdmin();
  const c = db().companies.find((x) => x.id === String(fd.get("id") || ""));
  if (!c) return { ok: false, error: "not found" };
  const parsed = CompanySchema.safeParse(Object.fromEntries(fd.entries()));
  if (!parsed.success) return { ok: false, error: parsed.error.issues.map((i) => `${i.path[0]}: ${i.message}`).join(", ") };
  const v = parsed.data;
  const dup = findDuplicate(v);
  if (dup && dup.id !== c.id) return { ok: false, error: `duplicate: ${dup.nameZh} (${dup.slug})` };
  const logo = await logoFromForm(fd);
  if (logo.error) return { ok: false, error: logo.error };
  if (logo.url !== undefined) {
    await removeLogo(c.logo);
    c.logo = logo.url;
  }
  // Keep existing Chinese product names when the Korean list was not changed.
  const oldProducts = c.products.map((p) => p.ko).join(", ");
  if (v.products !== oldProducts) {
    c.products = v.products.split(/[,，、]/).map((x) => x.trim()).filter(Boolean).map((x) => ({ ko: x, zh: c.products.find((p) => p.ko === x)?.zh ?? x }));
  }
  Object.assign(c, {
    nameKo: v.nameKo, nameZh: v.nameZh, nameEn: v.nameEn, regionCode: v.regionCode, categorySlug: v.categorySlug, type: v.type,
    eduField: v.eduField || null, eduArea: v.eduArea || null,
    intro: v.introKo || v.introZh ? { ko: v.introKo || v.introZh, zh: v.introZh || v.introKo } : null,
    oem: tri(v.oem), odm: tri(v.odm), exportable: tri(v.exportable), moq: v.moq ? Number(v.moq) : null,
    creditCode: v.creditCode || null, website: v.website || null, source: v.source, isPublic: v.isPublic === "true",
    establishedAt: v.establishedAt || null, registeredCapital: v.registeredCapital || null, legalRepresentative: v.legalRepresentative || null,
    ...extraFields(v),
    updatedAt: new Date().toISOString(),
  });
  await done(admin.email, "company.update", c.slug);
  revalidatePath("/[locale]/companies", "layout");
  return { ok: true, slug: c.slug };
}

export async function updateCompanyFlags(fd: FormData) {
  await ready("write");
  const admin = await requireAdmin();
  const c = db().companies.find((x) => x.id === String(fd.get("id")));
  if (!c) return;
  const op = String(fd.get("op"));
  const now = new Date().toISOString();
  if (op === "feature") c.featured = !c.featured;
  if (op === "publish") c.isPublic = !c.isPublic;
  if (op === "verify") {
    // Fictional companies can never carry a verification mark.
    if (c.isDemo) return;
    const v = String(fd.get("verification")) as CompanyVerification;
    if (COMPANY_VERIFICATIONS.includes(v)) {
      const checked = v !== "unverified";
      c.verification = v;
      c.verifiedAt = checked ? now : null;
      c.verifiedBy = checked ? admin.name : null;
      if (checked) c.lastCheckedAt = now;
    }
  }
  c.updatedAt = now;
  await done(admin.email, `company.${op}`, c.slug);
}

export async function deleteCompany(fd: FormData) {
  await ready("write");
  const admin = await requireAdmin();
  const id = String(fd.get("id"));
  const c = db().companies.find((x) => x.id === id);
  if (!c) return;
  await removeLogo(c.logo);
  db().companies = db().companies.filter((x) => x.id !== id);
  for (const u of db().users) u.favorites = u.favorites.filter((s) => s !== c.slug);
  await done(admin.email, "company.delete", c.slug);
}

/** Deletes several companies at once (admin list checkboxes). */
export async function deleteCompanies(fd: FormData) {
  await ready("write");
  const admin = await requireAdmin();
  const ids = new Set(fd.getAll("ids").map(String).slice(0, 1000));
  if (!ids.size) return { deleted: 0 };
  const gone = db().companies.filter((c) => ids.has(c.id));
  if (!gone.length) return { deleted: 0 };
  const slugs = new Set(gone.map((c) => c.slug));
  for (const c of gone) await removeLogo(c.logo);
  db().companies = db().companies.filter((c) => !ids.has(c.id));
  for (const u of db().users) u.favorites = u.favorites.filter((s) => !slugs.has(s));
  await done(admin.email, "company.bulk_delete", `${gone.length}: ${[...slugs].slice(0, 20).join(", ")}${slugs.size > 20 ? " …" : ""}`.slice(0, 500));
  revalidatePath("/[locale]/companies", "layout");
  return { deleted: gone.length };
}

export type ImportRow = Record<string, string>;
export type ImportResult = { row: number; status: "created" | "duplicate" | "error"; message: string; slug?: string };

/** Bulk import from CSV rows already mapped to our field names on the client. */
export async function importCompanies(rows: ImportRow[]): Promise<{ results: ImportResult[] }> {
  await ready("write");
  const admin = await requireAdmin();
  if (!Array.isArray(rows) || rows.length > 2000) throw new Error("Too many rows (max 2000)");
  const results: ImportResult[] = [];
  rows.forEach((r, i) => {
    const regionCode = REGIONS.find((x) => x.code === r.region || x.name.ko === r.region || x.name.zh === r.region)?.code ?? "";
    const categorySlug = db().categories.find((x) => x.slug === r.category || x.name.ko === r.category || x.name.zh === r.category)?.slug ?? "";
    const typeMap: Record<string, string> = { 제조업체: "manufacturer", 生产厂家: "manufacturer", 무역회사: "trading", 贸易公司: "trading", 도매업체: "wholesale", 批发商: "wholesale" };
    const yn = (v?: string) => (!v ? "" : /^(y|yes|true|1|o|가능|是|可以)$/i.test(v.trim()) ? "true" : /^(n|no|false|0|x|불가|否|不可)$/i.test(v.trim()) ? "false" : "");
    const parsed = CompanySchema.safeParse({
      nameKo: r.nameKo || r.nameZh, nameZh: r.nameZh, nameEn: r.nameEn ?? "", regionCode, categorySlug,
      type: typeMap[r.type ?? ""] ?? r.type ?? "manufacturer", products: r.products ?? "", introKo: r.introKo ?? "", introZh: r.introZh ?? "",
      oem: yn(r.oem), odm: yn(r.odm), exportable: yn(r.exportable), moq: (r.moq ?? "").replace(/[^\d]/g, ""), sampleAvailable: yn(r.sampleAvailable),
      capacityKo: (r.capacity ?? "").slice(0, 300), exportKo: (r.exportExperience ?? "").slice(0, 300), certifications: (r.certifications ?? "").slice(0, 300),
      creditCode: r.creditCode ?? "", website: r.website ?? "", source: r.source || "CSV upload", isPublic: r.isPublic === "false" ? "false" : "true",
    });
    if (!parsed.success) {
      results.push({ row: i + 2, status: "error", message: parsed.error.issues.map((x) => `${String(x.path[0])}: ${x.message}`).join("; ") });
      return;
    }
    const dup = findDuplicate(parsed.data);
    if (dup) {
      results.push({ row: i + 2, status: "duplicate", message: `${dup.nameZh} (${dup.slug})`, slug: dup.slug });
      return;
    }
    const c = buildCompany(parsed.data);
    db().companies.unshift(c);
    results.push({ row: i + 2, status: "created", message: "OK", slug: c.slug });
  });
  await done(admin.email, "company.import", `${results.filter((r) => r.status === "created").length} rows`);
  return { results };
}

// ───────── Content ─────────
export async function updatePostStatus(fd: FormData) {
  await ready("write");
  const admin = await requireAdmin();
  const p = db().posts.find((x) => x.slug === String(fd.get("slug")));
  const status = String(fd.get("status"));
  if (!p || !["draft", "review", "published"].includes(status)) return;
  p.status = status as typeof p.status;
  p.publishedAt = status === "published" ? p.publishedAt ?? new Date().toISOString() : null;
  p.updatedAt = new Date().toISOString();
  await done(admin.email, `post.${status}`, p.slug);
}

export async function savePost(fd: FormData) {
  await ready("write");
  const admin = await requireAdmin();
  const slug = slugify(String(fd.get("slug") || "")) || `post-${Date.now()}`;
  const titleKo = String(fd.get("titleKo") || "").trim().slice(0, 200);
  const titleZh = String(fd.get("titleZh") || "").trim().slice(0, 200) || titleKo;
  if (!titleKo) return;
  const bodyKo = String(fd.get("bodyKo") || "").split(/\n{2,}/).map((s) => s.trim()).filter(Boolean);
  const bodyZh = String(fd.get("bodyZh") || "").split(/\n{2,}/).map((s) => s.trim()).filter(Boolean);
  const category = String(fd.get("category") || "trade-practice");
  const existing = db().posts.find((p) => p.slug === slug);
  const now = new Date().toISOString();
  const data = {
    slug, category, title: { ko: titleKo, zh: titleZh },
    excerpt: { ko: (bodyKo[0] ?? "").slice(0, 90), zh: (bodyZh[0] ?? bodyKo[0] ?? "").slice(0, 60) },
    body: { ko: bodyKo, zh: bodyZh.length ? bodyZh : bodyKo }, updatedAt: now,
    // Once an admin writes the text it is real content, not a placeholder.
    isDemo: false,
  };
  if (existing) Object.assign(existing, data);
  // New posts always start as draft; publishing is a separate, explicit step.
  else db().posts.unshift({ ...data, status: "draft", publishedAt: null });
  await done(admin.email, existing ? "post.update" : "post.create", slug);
}

export async function saveFaq(fd: FormData) {
  await ready("write");
  const admin = await requireAdmin();
  const id = String(fd.get("id") || "");
  const q = { ko: String(fd.get("qKo") || "").trim(), zh: String(fd.get("qZh") || "").trim() };
  const a = { ko: String(fd.get("aKo") || "").trim(), zh: String(fd.get("aZh") || "").trim() };
  if (!q.ko || !a.ko) return;
  const f = db().faqs.find((x) => x.id === id);
  if (f) { f.q = q; f.a = a; } else db().faqs.push({ id: randomUUID(), q, a, group: "general", order: db().faqs.length + 1 });
  await done(admin.email, f ? "faq.update" : "faq.create", q.ko.slice(0, 40));
}

// ───────── Settings ─────────
export async function saveSettings(fd: FormData) {
  await ready("write");
  const admin = await requireAdmin();
  const s = db().settings;
  const str = (k: string, max = 300) => {
    const v = String(fd.get(k) ?? "").trim().slice(0, max);
    return v || null;
  };
  s.companyIntro = { ko: str("introKo", 2000) ?? s.companyIntro.ko, zh: str("introZh", 2000) ?? s.companyIntro.zh };
  s.email = str("email");
  s.phone = str("phone");
  s.address = str("address");
  s.bizRegNo = str("bizRegNo");
  s.ceo = str("ceo");
  s.mailOrderNo = str("mailOrderNo");
  s.naverVerification = str("naverVerification", 200);
  s.googleVerification = str("googleVerification", 200);
  // Contact channels show on the site only when filled in.
  const kakao = str("kakaoUrl", 200);
  s.kakaoUrl = kakao && /^https:\/\/[^\s<>"']+$/.test(kakao) ? kakao : null;
  s.wechatId = str("wechatId", 60);
  const qr = str("wechatQr");
  s.wechatQr = qr && IMAGE_PATH_RE.test(qr) ? qr : null;
  s.exhibitionsPublic = fd.get("exhibitionsPublic") === "on";
  await done(admin.email, "settings.update", "site_settings");
}

export async function savePlan(fd: FormData) {
  await ready("write");
  const admin = await requireOwner();
  const p = db().plans.find((x) => x.code === String(fd.get("code")));
  if (!p) return;
  const price = Number(String(fd.get("price") || "").replace(/[^\d]/g, ""));
  const quota = Number(String(fd.get("quota") || "").replace(/[^\d]/g, ""));
  if (Number.isFinite(price)) p.price = price;
  if (Number.isFinite(quota)) p.monthlyInvestigations = quota;
  p.discountRate = Math.min(100, Math.max(0, Number(fd.get("discount") || 0)));
  p.isPublic = fd.get("isPublic") === "on";
  p.vatIncluded = fd.get("vatIncluded") === "on";
  await done(admin.email, "plan.update", p.code);
}

// ───────── Exhibitions ─────────
const date = z.string().trim().regex(/^(\d{4}-\d{2}-\d{2})?$/).optional().default("");
const ExhibitionSchema = z.object({
  id: z.string().max(80).optional().default(""),
  country: z.enum(["KR", "CN"]),
  scheduleConfirmed: z.literal("on").optional(),
  nameKo: z.string().trim().min(2).max(160),
  nameZh: z.string().trim().max(160).optional().default(""),
  startDate: date,
  endDate: date,
  noteKo: z.string().trim().max(500).optional().default(""),
  noteZh: z.string().trim().max(500).optional().default(""),
  cityKo: z.string().trim().min(1).max(80),
  cityZh: z.string().trim().max(80).optional().default(""),
  venueKo: z.string().trim().max(160).optional().default(""),
  venueZh: z.string().trim().max(160).optional().default(""),
  organizer: z.string().trim().max(200).optional().default(""),
  website: z.string().trim().url().refine((u) => /^https?:\/\//.test(u), "http").or(z.literal("")).optional().default(""),
  guideKo: z.string().trim().max(3000).optional().default(""),
  guideZh: z.string().trim().max(3000).optional().default(""),
  isPublic: z.enum(["true", "false"]).optional().default("true"),
});
const l10n = (ko: string, zh: string) => (ko || zh ? { ko: ko || zh, zh: zh || ko } : null);

/** Creates or updates a trade show. Dates are optional: leave them empty until the organiser confirms them. */
export async function saveExhibition(_: { ok: boolean; error?: string }, fd: FormData): Promise<{ ok: boolean; error?: string }> {
  await ready("write");
  const admin = await requireAdmin();
  const parsed = ExhibitionSchema.safeParse(Object.fromEntries([...fd.entries()].filter(([k]) => k !== "industries")));
  if (!parsed.success) return { ok: false, error: parsed.error.issues.map((i) => `${String(i.path[0])}: ${i.message}`).join(", ") };
  const v = parsed.data;
  if (v.startDate && v.endDate && v.endDate < v.startDate) return { ok: false, error: "endDate: 종료일이 시작일보다 빠릅니다." };
  if (v.scheduleConfirmed && (!v.startDate || !v.website)) return { ok: false, error: "일정을 확정으로 표시하려면 시작일과 공식 홈페이지 주소가 필요합니다." };
  const industries = fd.getAll("industries").map(String).filter((s) => db().categories.some((c) => c.slug === s));
  const now = new Date().toISOString();
  const fields = {
    country: v.country, scheduleStatus: v.scheduleConfirmed ? "confirmed" as const : "unconfirmed" as const,
    name: l10n(v.nameKo, v.nameZh)!, startDate: v.startDate || null, endDate: v.endDate || v.startDate || null,
    scheduleNote: l10n(v.noteKo, v.noteZh), city: l10n(v.cityKo, v.cityZh)!, venue: l10n(v.venueKo, v.venueZh),
    industries, organizer: v.organizer || null, website: v.website || null, guide: l10n(v.guideKo, v.guideZh),
    isPublic: v.isPublic === "true", updatedAt: now,
  };
  const existing = v.id ? db().exhibitions.find((e) => e.id === v.id) : undefined;
  if (v.id && !existing) return { ok: false, error: "not found" };
  if (existing) {
    // A sample an admin confirmed against the official site becomes a real entry.
    Object.assign(existing, fields, v.scheduleConfirmed ? { isDemo: false } : {});
    await done(admin.email, "exhibition.update", existing.id);
  } else {
    const e: Exhibition = { id: randomUUID(), ...fields, isDemo: false, createdAt: now };
    db().exhibitions.unshift(e);
    await done(admin.email, "exhibition.create", e.id);
  }
  revalidatePath("/[locale]/exhibitions", "layout");
  redirect("/admin/exhibitions?saved=1");
}

export async function deleteExhibition(fd: FormData) {
  await ready("write");
  const admin = await requireAdmin();
  const id = String(fd.get("id") || "");
  const e = db().exhibitions.find((x) => x.id === id);
  if (!e) return;
  db().exhibitions = db().exhibitions.filter((x) => x.id !== id);
  await done(admin.email, "exhibition.delete", `${id} ${e.name.ko}`.slice(0, 200));
  revalidatePath("/[locale]/exhibitions", "layout");
}

// ───────── Site structure: industry categories ─────────
const L10nIn = (fd: FormData, k: string, max = 60) => {
  const ko = String(fd.get(`${k}Ko`) ?? "").trim().slice(0, max);
  const zh = String(fd.get(`${k}Zh`) ?? "").trim().slice(0, max) || ko;
  return { ko, zh };
};
const ICON_OK = /^[A-Z][A-Za-z0-9]{1,30}$/;

export async function saveCategory(fd: FormData) {
  await ready("write");
  const admin = await requireAdmin();
  const name = L10nIn(fd, "name");
  if (!name.ko) return;
  const icon = String(fd.get("icon") || "LayoutGrid");
  const order = Math.max(0, Math.min(9999, Number(fd.get("order")) || 0));
  const hidden = fd.get("hidden") === "on";
  const original = String(fd.get("original") || "");
  const group = fd.get("group") === "service" ? "service" : "product";
  const desc = L10nIn(fd, "desc", 300);
  const keywords = L10nIn(fd, "keywords", 200);
  const extra = { group, desc: desc.ko ? desc : undefined, keywords: keywords.ko ? keywords : undefined } as const;
  const cats = db().categories;
  const existing = cats.find((c) => c.slug === original);
  if (existing) {
    Object.assign(existing, { name, icon: ICON_OK.test(icon) ? icon : existing.icon, order, hidden });
    // Inline row saves don't send the detail fields; only touch them when the details form did.
    if (fd.has("group")) Object.assign(existing, extra);
    await done(admin.email, "category.update", existing.slug);
  } else {
    let slug = slugify(String(fd.get("slug") || "")) || slugify(name.ko) || `cat-${Date.now().toString(36)}`;
    while (cats.some((c) => c.slug === slug)) slug = `${slug}-2`;
    cats.push({ slug, name, icon: ICON_OK.test(icon) ? icon : "LayoutGrid", order: order || (Math.max(0, ...cats.map((c) => c.order ?? 0)) + 10), hidden, ...extra });
    db().removedCategories = db().removedCategories.filter((s) => s !== slug);
    await done(admin.email, "category.create", slug);
  }
  revalidatePath("/[locale]", "layout");
}

/** Deleting is refused while companies still use the category; hide it or move those companies first. */
export async function deleteCategory(fd: FormData) {
  await ready("write");
  const admin = await requireAdmin();
  const slug = String(fd.get("slug"));
  if (slug === "other") return;
  if (db().companies.some((c) => c.categorySlug === slug)) return;
  const before = db().categories.length;
  db().categories = db().categories.filter((c) => c.slug !== slug);
  if (db().categories.length === before) return;
  if (!db().removedCategories.includes(slug)) db().removedCategories.push(slug);
  await done(admin.email, "category.delete", slug);
  revalidatePath("/[locale]", "layout");
}

// ───────── Site structure: top menu buttons ─────────
/** Only site-internal paths, so a menu button can never point visitors to another site. */
const HREF_OK = /^\/[a-z0-9\-/?=&_.%]*(#[a-z0-9\-_]+)?$/i;
const NAV_REF = /\s*\|\s*/;

export async function saveNavItem(fd: FormData) {
  await ready("write");
  const admin = await requireAdmin();
  const label = L10nIn(fd, "label", 30);
  const href = String(fd.get("href") || "").trim().slice(0, 200);
  if (!label.ko || !HREF_OK.test(href) || href.startsWith("//")) return;
  const order = Math.max(0, Math.min(9999, Number(fd.get("order")) || 0));
  const hidden = fd.get("hidden") === "on";
  const dropdown = fd.get("dropdown") === "on";
  const id = String(fd.get("id") || "");
  const items = db().navItems;
  const existing = items.find((n) => n.id === id);
  // Sub-menu: one "한국어 | 中文 | /address" per line. Lines with a wrong address are skipped.
  const children = !fd.has("children") ? existing?.children : String(fd.get("children")).split("\n").map((l) => l.trim()).filter(Boolean).slice(0, 15).flatMap((l, i) => {
    const parts = l.split(NAV_REF);
    const to = (parts.at(-1) ?? "").slice(0, 200);
    if (parts.length < 2 || !parts[0] || !HREF_OK.test(to) || to.startsWith("//")) return [];
    const ko = parts[0].slice(0, 30);
    return [{ id: existing?.children?.find((c) => c.href === to && c.label.ko === ko)?.id ?? `${id || "nav"}-${i}-${randomUUID().slice(0, 6)}`, label: { ko, zh: (parts.length > 2 ? parts[1] : "").slice(0, 30) || ko }, href: to }];
  });
  if (existing) Object.assign(existing, { label, href, order, hidden, dropdown, children });
  else items.push({ id: randomUUID(), label, href, order: order || Math.max(0, ...items.map((n) => n.order)) + 1, hidden, dropdown });
  await done(admin.email, existing ? "nav.update" : "nav.create", href);
  revalidatePath("/[locale]", "layout");
}

export async function deleteNavItem(fd: FormData) {
  await ready("write");
  const admin = await requireAdmin();
  const id = String(fd.get("id"));
  const n = db().navItems.find((x) => x.id === id);
  if (!n) return;
  db().navItems = db().navItems.filter((x) => x.id !== id);
  await done(admin.email, "nav.delete", n.href);
  revalidatePath("/[locale]", "layout");
}

export async function resetNavItems() {
  await ready("write");
  const admin = await requireAdmin();
  const { cloneNav } = await import("@/components/layout/nav");
  db().navItems = cloneNav();
  await done(admin.email, "nav.reset", "default");
  revalidatePath("/[locale]", "layout");
}

// ───────── Content deletes ─────────
export async function deletePost(fd: FormData) {
  await ready("write");
  const admin = await requireAdmin();
  const slug = String(fd.get("slug"));
  const before = db().posts.length;
  db().posts = db().posts.filter((p) => p.slug !== slug);
  if (db().posts.length !== before) await done(admin.email, "post.delete", slug);
}

export async function deleteFaq(fd: FormData) {
  await ready("write");
  const admin = await requireAdmin();
  const id = String(fd.get("id"));
  const f = db().faqs.find((x) => x.id === id);
  if (!f) return;
  db().faqs = db().faqs.filter((x) => x.id !== id);
  await done(admin.email, "faq.delete", f.q.ko.slice(0, 40));
}
