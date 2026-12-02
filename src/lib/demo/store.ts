import "server-only";
import fs from "fs";
import path from "path";
import { randomUUID } from "crypto";
import type { AuditLog, Company, Consultation, ConsultationStatus, Faq, Payment, Plan, Post, SiteSettings, Subscription, User, Expert } from "../types";
import { buildDemoCompanies } from "./companies";
import { FAQS, PLANS, buildExperts, buildPosts } from "./content";
import { hashPassword } from "../password";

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
  faqs: Faq[];
  plans: Plan[];
  audit: AuditLog[];
  settings: SiteSettings;
  ticketSeq: number;
  payments: Payment[];
  subscriptions: Subscription[];
  orderSeq: number;
}

const DB_VERSION = 1;
// On Vercel only /tmp is writable, and it is wiped when the server instance restarts.
const FILE = process.env.VERCEL
  ? path.join("/tmp", "nexora-demo", "db.json")
  : path.join(process.cwd(), ".demo-data", "db.json");

export const DEMO_ACCOUNTS = {
  admin: { email: "admin@nexora.demo", password: "Demo1234!" },
  customer: { email: "customer@nexora.demo", password: "Demo1234!" },
};

const SERVICES = ["company-investigation", "china-sourcing", "china-oem", "china-trade", "china-factory"];
const STATUS_FLOW: ConsultationStatus[] = ["received", "reviewing", "quoting", "approved", "awaiting_payment", "in_progress", "result_review", "completed"];

function seed(): DemoDB {
  const now = new Date().toISOString();
  const adminId = "demo-user-admin";
  const customerId = "demo-user-customer";
  const users: User[] = [
    { id: adminId, email: DEMO_ACCOUNTS.admin.email, passwordHash: hashPassword(DEMO_ACCOUNTS.admin.password), name: "DEMO 관리자", phone: "010-0000-0000", country: "KR", role: "admin", companyName: "NEXORA", industry: null, bizRegNo: null, approval: "approved", emailVerified: true, suspended: false, favorites: [], isDemo: true, createdAt: now },
    { id: customerId, email: DEMO_ACCOUNTS.customer.email, passwordHash: hashPassword(DEMO_ACCOUNTS.customer.password), name: "DEMO 고객", phone: "010-0000-0001", country: "KR", role: "kr_company", companyName: "DEMO 테스트상사", industry: "household", bizRegNo: null, approval: "approved", emailVerified: true, suspended: false, favorites: ["demo-lumina-cosmetic"], isDemo: true, createdAt: now },
    { id: "demo-user-cn", email: "cn-company@nexora.demo", passwordHash: hashPassword(randomUUID()), name: "DEMO 中国企业", phone: "000-0000-0000", country: "CN", role: "cn_company", companyName: "DEMO 演示企业", industry: "electronics", bizRegNo: null, approval: "pending", emailVerified: true, suspended: false, favorites: [], isDemo: true, createdAt: now },
    { id: "demo-user-expert", email: "expert@nexora.demo", passwordHash: hashPassword(randomUUID()), name: "DEMO 전문가 신청자", phone: "010-0000-0002", country: "KR", role: "expert", companyName: null, industry: "trade", bizRegNo: null, approval: "pending", emailVerified: true, suspended: false, favorites: [], isDemo: true, createdAt: now },
  ];

  const consultations: Consultation[] = Array.from({ length: 10 }).map((_, i) => {
    const created = new Date(Date.now() - (10 - i) * 86400000 * 3).toISOString();
    const status = i === 9 ? "cancelled" : STATUS_FLOW[i % STATUS_FLOW.length];
    const idx = STATUS_FLOW.indexOf(status);
    const history = (idx >= 0 ? STATUS_FLOW.slice(0, idx + 1) : ["received", "cancelled"] as ConsultationStatus[]).map((s, k) => ({
      status: s,
      at: new Date(new Date(created).getTime() + k * 86400000).toISOString(),
      by: k === 0 ? "system" : "DEMO 관리자",
    }));
    return {
      id: `demo-cs-${i + 1}`,
      ticket: `NX-DEMO-${String(i + 1).padStart(4, "0")}`,
      kind: (["investigation", "sourcing", "oem", "trade", "general"] as const)[i % 5],
      userId: i < 4 ? customerId : null,
      name: `DEMO 신청자 ${i + 1}`,
      company: `DEMO 테스트기업 ${i + 1}`,
      phone: "010-0000-0000",
      email: i < 4 ? DEMO_ACCOUNTS.customer.email : `tester${i + 1}@example.com`,
      service: SERVICES[i % SERVICES.length],
      budget: ["100만원 이하", "100~500만원", "500~1,000만원", "협의"][i % 4],
      schedule: "1개월 이내",
      message: "테스트 상담 데이터입니다. 실제 고객 문의가 아닙니다.",
      details: {},
      attachments: [],
      relatedCompanySlug: i % 3 === 0 ? "demo-xinda-electronics" : null,
      status,
      assignee: i % 2 === 0 ? "DEMO 매니저" : null,
      internalMemo: "내부 메모 예시 (고객에게 노출되지 않음)",
      history,
      isDemo: true,
      createdAt: created,
      updatedAt: history[history.length - 1].at,
    };
  });

  return {
    version: DB_VERSION,
    users,
    companies: buildDemoCompanies(),
    experts: buildExperts(),
    consultations,
    posts: buildPosts(),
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
