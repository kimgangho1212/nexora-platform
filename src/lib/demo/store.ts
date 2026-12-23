import "server-only";
import fs from "fs";
import path from "path";
import { randomUUID } from "crypto";
import type { AuditLog, Category, NavItem, Company, Consultation, Exhibition, Faq, Payment, Plan, Post, SiteSettings, Subscription, User, Expert } from "../types";
import { buildDemoCompanies } from "./companies";
import { FAQS, PLANS, buildExperts, buildPosts } from "./content";
import { buildExhibitions } from "./exhibitions";
import { hashPassword } from "../password";
import type { MediaItem, SiteContent } from "../site/types";
import { defaultSiteContent, normalizeSiteContent } from "../site/defaults";
import { CATEGORIES } from "./reference";
import { DEFAULT_NAV } from "@/components/layout/nav";

/**
 * Demo Mode data store.
 * In-memory, persisted best-effort to .demo-data/db.json so a local dev server
 * keeps state across restarts. NOT for production — production uses Supabase.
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
}

/** 2 = 생산공장 / 도매업체 / 물류·유통업체 / 전시회 정보 / 중고차 / 교육회사 / 고객센터 (2026-12-12). */
export const NAV_VERSION = 2;

const DB_VERSION = 1;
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
    faqs: FAQS,
    plans: PLANS,
    audit: [],
    settings: {
      companyIntro: {
        ko: "NEXORA는 한국 기업의 중국 비즈니스를 돕는 B2B 플랫폼입니다. 중국 기업 검색, 기업 조사, 제품 소싱, OEM·ODM, 무역 대행을 한 곳에서 지원합니다.",
        zh: "NEXORA是帮助韩国企业开展中国业务的B2B平台，一站式提供中国企业搜索、企业调查、产品采购、OEM·ODM及贸易代理服务。",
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
    },
    ticketSeq: 0,
    payments: [],
    subscriptions: [],
    orderSeq: 0,
    siteContent: defaultSiteContent(),
    media: [],
    categories: seedCategories(),
    navItems: DEFAULT_NAV.map((n) => ({ ...n, label: { ...n.label } })),
    removedCategories: [],
    navVersion: NAV_VERSION,
  };
}

function load(): DemoDB {
  try {
    if (fs.existsSync(FILE)) {
      const parsed = JSON.parse(fs.readFileSync(FILE, "utf8")) as DemoDB;
      if (parsed.version === DB_VERSION) {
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
          parsed.navItems = DEFAULT_NAV.map((n) => ({ ...n, label: { ...n.label } }));
          parsed.navVersion = NAV_VERSION;
        }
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

export function db(): DemoDB {
  if (!g.__nexoraDemoDB) g.__nexoraDemoDB = load();
  return g.__nexoraDemoDB;
}

export function save() {
  persist(db());
}

export function audit(actor: string, action: string, target: string) {
  db().audit.unshift({ id: randomUUID(), actor, action, target, at: new Date().toISOString() });
  db().audit = db().audit.slice(0, 500);
}

export function resetDemo() {
  g.__nexoraDemoDB = seed();
  persist(g.__nexoraDemoDB);
}
