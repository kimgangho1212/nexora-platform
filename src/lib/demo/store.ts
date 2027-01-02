import "server-only";
import fs from "fs";
import path from "path";
import { randomUUID } from "crypto";
import type { AboutContent, AdminNotification, AuditLog, Category, NavItem, Company, CompanyVerification, Consultation, Exhibition, Faq, Notice, Payment, Plan, Post, QrCampaign, ServicePrice, SiteSettings, Subscription, User, Expert } from "../types";
import { buildDemoCompanies } from "./companies";
import { DEFAULT_SERVICE_PRICES, FAQS, PLANS, buildExperts, buildPosts } from "./content";
import { DEFAULT_ABOUT } from "./about";
import { buildExhibitions } from "./exhibitions";
import { hashPassword } from "../password";
import type { MediaItem, SiteContent } from "../site/types";
import { defaultSiteContent, normalizeSiteContent } from "../site/defaults";
import { CATEGORIES } from "./reference";
import { cloneNav } from "@/components/layout/nav";
import { isDatabaseMode } from "../config";
import { remoteAudit, remoteDb, remoteForget, remoteNext, remoteQrScan, remoteReady, remoteSave } from "../data/remote";

/**
 * The app's data store.
 * With Supabase keys it reads and writes the database (see ../data/remote.ts).
 * Without them it is Demo Mode: in memory, saved best-effort to .demo-data/db.json so a local dev server
 * keeps state across restarts. On Vercel that file is temporary.
 *
 * Every page, layout, route and action starts with `await ready()`, and every change ends with `await save()`.
 * `npm run check:store` verifies the first rule.
 */
export interface DemoDB {
  version: number;
  users: User[];
  companies: Company[];
  experts: Expert[];
  consultations: Consultation[];
  posts: Post[];
  exhibitions: Exhibition[];
  faqs: Faq[];
  plans: Plan[];
  audit: AuditLog[];
  settings: SiteSettings;
  ticketSeq: number;
  payments: Payment[];
  subscriptions: Subscription[];
  orderSeq: number;
  /** Admin-editable home content, backgrounds, buttons and ad banners. */
  siteContent: SiteContent;
  media: MediaItem[];
  categories: Category[];
  navItems: NavItem[];
  /** Default category slugs the admin deleted, so upgrades do not bring them back. */
  removedCategories: string[];
  /** Bumped when the default top menu changes shape, so older stores pick up the new menu once. */
  navVersion?: number;
  servicePrices: ServicePrice[];
  about: AboutContent;
  notices: Notice[];
  qrCampaigns: QrCampaign[];
  notifications: AdminNotification[];
}

/** 3 = 회사소개 / 중국 기업 검색 / 비즈니스 서비스 / 이용요금 / 전시회·산업정보 / 고객센터, each with a sub-menu (2026-12-28). */
export const NAV_VERSION = 3;

const DB_VERSION = 1;
const OLD_COMPANY_INTRO_KO = "NEXORA는 한국 기업의 중국 비즈니스를 돕는 B2B 플랫폼입니다. 중국 기업 검색, 기업 조사, 제품 소싱, OEM·ODM, 무역 대행을 한 곳에서 지원합니다.";
const COMPANY_INTRO = {
  ko: "넥소라(NEXORA)는 한·중 B2B 비즈니스 전문 에이전시 & 플랫폼입니다. 기업을 찾고, 거래를 연결하고, 비즈니스를 관리합니다.",
  zh: "NEXORA（넥소라）是韩中B2B商务专业代理机构与平台。寻找企业，连接交易，管理业务。",
};
// On Vercel only /tmp is writable, and it is wiped when the server instance restarts.
const FILE = process.env.VERCEL
  ? path.join("/tmp", "nexora-demo", "db.json")
  : path.join(process.cwd(), ".demo-data", "db.json");

export const DEMO_ACCOUNTS = {
  admin: { email: "admin@nexora.demo", password: "Demo1234!" },
  customer: { email: "customer@nexora.demo", password: "Demo1234!" },
  staff: { email: "staff@nexora.demo", password: "Demo1234!" },
};


function seedCategories(): Category[] {
  return CATEGORIES.map((c, i) => ({
    ...c, name: { ...c.name }, desc: c.desc && { ...c.desc }, keywords: c.keywords && { ...c.keywords }, order: (i + 1) * 10, hidden: false,
  }));
}

function demoStaff(now: string): User {
  return { id: "demo-user-staff", email: DEMO_ACCOUNTS.staff.email, passwordHash: hashPassword(DEMO_ACCOUNTS.staff.password), name: "DEMO 직원", phone: "010-0000-0003", country: "KR", role: "staff", companyName: "NEXORA", industry: null, bizRegNo: null, approval: "approved", emailVerified: true, suspended: false, favorites: [], isDemo: true, createdAt: now };
}

const clone = <T,>(v: T): T => JSON.parse(JSON.stringify(v)) as T;

/** Company verification used to be verified / pending / unverified. Fictional companies never carry a mark. */
function upgradeCompany(c: Company) {
  const old: Record<string, CompanyVerification> = { verified: "basic", pending: "unverified" };
  c.verification = old[c.verification as string] ?? c.verification;
  if (c.isDemo) {
    c.verification = "unverified";
    c.verifiedAt = null;
    c.verifiedBy = null;
    c.lastCheckedAt = null;
  }
}

function seed(): DemoDB {
  const now = new Date().toISOString();
  const adminId = "demo-user-admin";
  const customerId = "demo-user-customer";
  const users: User[] = [
    { id: adminId, email: DEMO_ACCOUNTS.admin.email, passwordHash: hashPassword(DEMO_ACCOUNTS.admin.password), name: "DEMO 관리자", phone: "010-0000-0000", country: "KR", role: "admin", companyName: "NEXORA", industry: null, bizRegNo: null, approval: "approved", emailVerified: true, suspended: false, favorites: [], isDemo: true, createdAt: now },
    { id: customerId, email: DEMO_ACCOUNTS.customer.email, passwordHash: hashPassword(DEMO_ACCOUNTS.customer.password), name: "DEMO 고객", phone: "010-0000-0001", country: "KR", role: "kr_company", companyName: "DEMO 테스트상사", industry: "household", bizRegNo: null, approval: "approved", emailVerified: true, suspended: false, favorites: ["demo-lumina-cosmetic"], isDemo: true, createdAt: now },
    demoStaff(now),
    { id: "demo-user-cn", email: "cn-company@nexora.demo", passwordHash: hashPassword(randomUUID()), name: "DEMO 中国企业", phone: "000-0000-0000", country: "CN", role: "cn_company", companyName: "DEMO 演示企业", industry: "electronics", bizRegNo: null, approval: "pending", emailVerified: true, suspended: false, favorites: [], isDemo: true, createdAt: now },
    { id: "demo-user-expert", email: "expert@nexora.demo", passwordHash: hashPassword(randomUUID()), name: "DEMO 전문가 신청자", phone: "010-0000-0002", country: "KR", role: "expert", companyName: null, industry: "trade", bizRegNo: null, approval: "pending", emailVerified: true, suspended: false, favorites: [], isDemo: true, createdAt: now },
  ];

  // No sample consultations: the admin list starts empty and only holds real requests.
  const consultations: Consultation[] = [];

  return {
    version: DB_VERSION,
    users,
    companies: buildDemoCompanies(),
    experts: buildExperts(),
    consultations,
    posts: buildPosts(),
    exhibitions: buildExhibitions(),
    faqs: clone(FAQS),
    plans: clone(PLANS),
    audit: [],
    settings: {
      companyIntro: {
        ko: COMPANY_INTRO.ko,
        zh: COMPANY_INTRO.zh,
      },
      email: null,
      phone: null,
      address: null,
      bizRegNo: null,
      ceo: null,
      mailOrderNo: null,
      naverVerification: process.env.NAVER_SITE_VERIFICATION || null,
      googleVerification: process.env.GOOGLE_SITE_VERIFICATION || null,
      demoDataEnabled: true,
      operationMode: "demo",
      exhibitionsPublic: false,
      kakaoUrl: null,
      wechatId: null,
      wechatQr: null,
    },
    ticketSeq: 0,
    payments: [],
    subscriptions: [],
    orderSeq: 0,
    siteContent: defaultSiteContent(),
    media: [],
    categories: seedCategories(),
    navItems: cloneNav(),
    removedCategories: [],
    navVersion: NAV_VERSION,
    servicePrices: clone(DEFAULT_SERVICE_PRICES),
    about: clone(DEFAULT_ABOUT),
    notices: [],
    qrCampaigns: [],
    notifications: [],
  };
}

/** Brings data saved by an older version of the site up to date. Safe to run again on current data. */
function upgrade(parsed: DemoDB) {
  // Upgrade older demo files in place (Phase 2 added payments).
  parsed.payments ??= [];
  parsed.subscriptions ??= [];
  parsed.orderSeq ??= 0;
  parsed.exhibitions ??= buildExhibitions();
  parsed.siteContent = normalizeSiteContent(parsed.siteContent);
  parsed.media ??= [];
  parsed.removedCategories ??= [];
  parsed.categories ??= seedCategories();
  // New default categories appear in older files unless the admin removed them.
  for (const c of seedCategories()) {
    if (!parsed.categories.some((x) => x.slug === c.slug) && !parsed.removedCategories.includes(c.slug)) parsed.categories.push(c);
  }
  // Fill in group, description and keywords on categories saved before those fields existed.
  for (const c of seedCategories()) {
    const x = parsed.categories.find((y) => y.slug === c.slug);
    if (!x) continue;
    x.group ??= c.group;
    if (!x.desc && c.desc) x.desc = { ...c.desc };
    if (!x.keywords && c.keywords) x.keywords = { ...c.keywords };
  }
  if (!parsed.navItems || (parsed.navVersion ?? 1) < NAV_VERSION) {
    parsed.navItems = cloneNav();
    parsed.navVersion = NAV_VERSION;
  }
  // 2026-12-28: price list, company introduction, notices, QR codes, notifications and operation mode.
  parsed.servicePrices ??= clone(DEFAULT_SERVICE_PRICES);
  parsed.about = { ...clone(DEFAULT_ABOUT), ...parsed.about };
  parsed.notices ??= [];
  parsed.qrCampaigns ??= [];
  parsed.notifications ??= [];
  parsed.settings = { ...parsed.settings, operationMode: parsed.settings.operationMode ?? "demo", exhibitionsPublic: parsed.settings.exhibitionsPublic ?? false, kakaoUrl: parsed.settings.kakaoUrl ?? null, wechatId: parsed.settings.wechatId ?? null, wechatQr: parsed.settings.wechatQr ?? null };
  if (parsed.settings.companyIntro.ko === OLD_COMPANY_INTRO_KO) parsed.settings.companyIntro = { ...COMPANY_INTRO };
  parsed.companies.forEach(upgradeCompany);
  for (const e of parsed.exhibitions) {
    e.country ??= "CN";
    // Older entries were saved without a check of the official dates.
    e.scheduleStatus ??= "unconfirmed";
  }
  // Default FAQ answers that explained the old verification marks, unless an admin rewrote them.
  for (const f of FAQS) {
    const x = parsed.faqs.find((y) => y.id === f.id);
    if (x && (x.q.ko.includes("'검증 완료' 표시는") || (x.id === "f3" && x.a.ko.includes("'미확인'으로")))) { x.q = { ...f.q }; x.a = { ...f.a }; }
  }
}

function load(): DemoDB {
  try {
    if (fs.existsSync(FILE)) {
      const parsed = JSON.parse(fs.readFileSync(FILE, "utf8")) as DemoDB;
      if (parsed.version === DB_VERSION) {
        upgrade(parsed);
        // The demo staff account arrived with the customer inbox (2026-12-12).
        if (!parsed.users.some((u) => u.id === "demo-user-staff")) parsed.users.push(demoStaff(new Date().toISOString()));
        // Sample consultations were removed from the seed; drop them from older files too.
        parsed.consultations = (parsed.consultations ?? []).filter((c) => !c.isDemo);
        return parsed;
      }
    }
  } catch {
    /* fall through to seed */
  }
  const db = seed();
  persist(db);
  return db;
}

function persist(db: DemoDB) {
  try {
    fs.mkdirSync(path.dirname(FILE), { recursive: true });
    fs.writeFileSync(FILE, JSON.stringify(db));
  } catch {
    /* read-only FS (e.g. serverless) → in-memory only */
  }
}

const g = globalThis as unknown as { __nexoraDemoDB?: DemoDB };

/** Loads the data for this request. Pass "write" in actions that change something. */
export async function ready(mode: "read" | "write" = "read"): Promise<void> {
  if (isDatabaseMode()) await remoteReady(mode === "write", seed, upgrade);
}

export function db(): DemoDB {
  if (isDatabaseMode()) return remoteDb();
  if (!g.__nexoraDemoDB) g.__nexoraDemoDB = load();
  return g.__nexoraDemoDB;
}

/** Keeps the changes made to db(). Throws ConflictError when someone else changed the same thing first. */
export async function save(): Promise<void> {
  if (isDatabaseMode()) return remoteSave();
  persist(db());
}

/** Drops unsaved changes and loads the current data again, for example after a ConflictError. */
export async function reload(): Promise<void> {
  if (!isDatabaseMode()) return;
  remoteForget();
  await ready("write");
}

/** Next ticket or order number. Two requests never get the same one. */
export async function nextNumber(name: "ticketSeq" | "orderSeq"): Promise<number> {
  if (isDatabaseMode()) return remoteNext(name);
  return (db()[name] += 1);
}

export async function countQrScan(id: string): Promise<void> {
  if (isDatabaseMode()) { await remoteQrScan(id); return; }
  const q = db().qrCampaigns.find((x) => x.id === id);
  if (q) { q.scans += 1; await save(); }
}

/** Adds an activity record. It is stored by the next save(). */
export function audit(actor: string, action: string, target: string) {
  db().audit.unshift({ id: randomUUID(), actor, action, target, at: new Date().toISOString() });
  db().audit = db().audit.slice(0, 500);
}

export async function recentAudit(limit: number): Promise<AuditLog[]> {
  return isDatabaseMode() ? remoteAudit(limit) : db().audit.slice(0, limit);
}
