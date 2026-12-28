import type { L10n } from "./utils";

export type Role = "individual" | "kr_company" | "cn_company" | "expert" | "staff" | "admin";
export type ApprovalStatus = "none" | "pending" | "approved" | "rejected";
/** Expert qualification check. Companies use CompanyVerification below. */
export type Verification = "verified" | "pending" | "unverified";
/** 미검증 / 기본 정보 확인 / 상세 조사 완료 / 현장 실사 완료. */
export const COMPANY_VERIFICATIONS = ["unverified", "basic", "detailed", "onsite"] as const;
export type CompanyVerification = (typeof COMPANY_VERIFICATIONS)[number];
export type CompanyType = "manufacturer" | "trading" | "wholesale";

/**
 * Industry category. "product" categories fill the 생산공장/도매업체 dropdowns;
 * "service" ones (logistics, education) are reached from their own menu buttons.
 */
export interface Category { slug: string; name: L10n; icon: string; order?: number; hidden?: boolean; group?: "product" | "service"; desc?: L10n; keywords?: L10n }
/** Top navigation button, managed in admin. href must be a site path. */
export interface NavItem { id: string; label: L10n; href: string; order: number; hidden: boolean; /** Show the product categories as a dropdown under this button. */ dropdown?: boolean; /** Sub-menu links shown under this button. */ children?: NavChild[] }
export interface NavChild { id: string; label: L10n; href: string }
export interface Region { code: string; name: L10n }

export interface Company {
  id: string;
  slug: string;
  nameKo: string;
  nameZh: string;
  nameEn: string;
  regionCode: string;
  city: L10n | null;
  categorySlug: string;
  type: CompanyType;
  /** Education companies only: subject field (EDU_FIELDS) and teaching area (EDU_AREAS). */
  eduField?: string | null;
  eduArea?: string | null;
  products: L10n[];
  intro: L10n | null;
  oem: boolean | null;
  odm: boolean | null;
  moq: number | null;
  moqUnit: L10n | null;
  exportable: boolean | null;
  /** Whether the company makes samples. null = not checked. */
  sampleAvailable?: boolean | null;
  /** Export markets and experience, as confirmed. */
  exportExperience?: L10n | null;
  verification: CompanyVerification;
  featured: boolean;
  isPublic: boolean;
  isDemo: boolean;
  creditCode: string | null;
  establishedAt: string | null;
  registeredCapital: string | null;
  legalRepresentative: string | null;
  capacity: L10n | null;
  certifications: string[];
  website: string | null;
  /** Factory photos (/api/media/…). */
  photos: string[];
  productPhotos?: string[];
  /** Uploaded company logo (/api/company-logo/…). Empty = a generated monogram thumbnail is shown. */
  logo?: string | null;
  source: string;
  collectedAt: string | null;
  verifiedAt: string | null;
  verifiedBy: string | null;
  lastCheckedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface Expert {
  id: string;
  slug: string;
  displayName: string;
  fields: string[];
  careerYears: number;
  qualifications: L10n | null;
  languages: string[];
  regions: L10n;
  intro: L10n;
  available: boolean;
  priceFrom: number | null;
  verification: Verification;
  approved: boolean;
  isDemo: boolean;
}

export type ConsultationStatus =
  | "received" | "reviewing" | "quoting" | "approved" | "awaiting_payment"
  | "in_progress" | "result_review" | "completed" | "cancelled";

export const CONSULTATION_STATUSES: ConsultationStatus[] = [
  "received", "reviewing", "quoting", "approved", "awaiting_payment",
  "in_progress", "result_review", "completed", "cancelled",
];

export interface StatusHistory { status: ConsultationStatus; at: string; by: string; note?: string }

/** Sales progress of a consultation: quote, negotiation, contract. Amounts live in payments, not here. */
export const DEAL_STAGES = ["none", "quote_preparing", "quote_sent", "negotiating", "contract_review", "contracted", "lost"] as const;
export type DealStage = (typeof DEAL_STAGES)[number];
export interface Deal { stage: DealStage; contractDate: string | null; note: string | null; updatedAt: string; updatedBy: string }

/** `file` is the private storage name. Requests made before files were stored have none. */
export interface Attachment { name: string; size: number; type: string; file?: string }

/** One message in a consultation's conversation. The customer's first request is Consultation.message, not an entry here. */
export interface ConsultationMessage {
  id: string;
  from: "staff" | "customer";
  body: string;
  at: string;
  by: string;
}

export interface Consultation {
  id: string;
  ticket: string;
  kind: "general" | "investigation" | "sourcing" | "oem" | "trade" | "company_contact" | "custom_discovery";
  userId: string | null;
  name: string;
  company: string | null;
  phone: string;
  email: string;
  service: string;
  budget: string | null;
  schedule: string | null;
  message: string;
  details: Record<string, string>;
  attachments: Attachment[];
  relatedCompanySlug: string | null;
  status: ConsultationStatus;
  assignee: string | null;
  internalMemo: string | null; // never exposed to customers
  history: StatusHistory[];
  /** Replies after the first request, shown to the customer on My Page. */
  messages?: ConsultationMessage[];
  /** When staff last opened the conversation in the inbox (null = unread). */
  staffReadAt?: string | null;
  /** When the customer last opened the conversation on My Page. */
  customerReadAt?: string | null;
  starred?: boolean;
  deal?: Deal;
  /** Which page the request came from: the website, the trade-fair page, or a QR code. */
  channel?: "web" | "expo" | "qr";
  /** QR campaign code, when the visitor scanned one. */
  campaign?: string | null;
  isDemo: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface User {
  id: string;
  email: string;
  passwordHash: string;
  name: string;
  phone: string;
  country: string;
  role: Role;
  companyName: string | null;
  industry: string | null;
  bizRegNo: string | null;
  approval: ApprovalStatus;
  emailVerified: boolean;
  suspended: boolean;
  favorites: string[]; // company slugs
  /** Sessions made before this moment are no longer valid. */
  passwordChangedAt?: string | null;
  isDemo: boolean;
  createdAt: string;
}

/** Korean or Chinese trade show listing. */
export interface Exhibition {
  id: string;
  country: "KR" | "CN";
  /** Dates are only shown as a confirmed schedule when an admin checked the official announcement. */
  scheduleStatus: "confirmed" | "unconfirmed";
  name: L10n;
  startDate: string | null; // YYYY-MM-DD; null when the official dates are not confirmed yet
  endDate: string | null;
  scheduleNote: L10n | null; // e.g. "every spring; check the official site"
  city: L10n;
  venue: L10n | null;
  industries: string[]; // category slugs
  organizer: string | null;
  website: string | null;
  guide: L10n | null; // how to take part
  isPublic: boolean;
  isDemo: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Post {
  slug: string;
  category: string;
  title: L10n;
  excerpt: L10n;
  body: { ko: string[]; zh: string[] };
  status: "draft" | "review" | "published";
  publishedAt: string | null;
  updatedAt: string;
  isDemo: boolean;
}

export interface Notice {
  id: string;
  title: L10n;
  body: L10n;
  pinned: boolean;
  published: boolean;
  publishedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

/** A QR code printed for a fair, a business card or a leaflet. Opens /qr/<code>. */
export interface QrCampaign { id: string; code: string; name: string; createdAt: string; scans: number }

/** In-app notice for admins and staff. Never contains the customer's contact details. */
export interface AdminNotification { id: string; kind: "consultation"; title: string; href: string; at: string; readBy: string[] }

export interface Faq { id: string; q: L10n; a: L10n; group: string; order: number }

export interface Plan {
  code: "FREE" | "STARTER" | "BUSINESS" | "ENTERPRISE";
  price: number;
  monthlyInvestigations: number;
  features: L10n[];
  isPublic: boolean;
  discountRate: number;
  vatIncluded: boolean;
  /** Contract terms. An empty one is shown as "to be agreed", never guessed. */
  terms?: PlanTerms;
}
export const PLAN_TERM_KEYS = ["scope", "support", "extra", "overage"] as const;
export type PlanTermKey = (typeof PLAN_TERM_KEYS)[number];
export type PlanTerms = Record<PlanTermKey, L10n | null>;

/** Per-request price list. The single source for /pricing, /rates, checkout and the price list PDF. */
export interface ServicePrice {
  key: string;
  name: L10n;
  /** KRW, VAT excluded. null = quoted case by case. */
  price: number | null;
  /** true = "from" price, false = fixed price. */
  from: boolean;
  note: L10n | null;
  /** Consultation service preset. */
  service: string;
  /** Can be ordered through checkout. */
  buyable: boolean;
  order: number;
}

export interface CeoProfile {
  name: L10n | null;
  title: L10n | null;
  /** Greeting or message. */
  message: L10n | null;
  /** One line per career entry. Only facts the owner entered. */
  career: { ko: string[]; zh: string[] };
  expertise: { ko: string[]; zh: string[] };
  photo: string | null;
}
export interface AboutContent {
  purpose: L10n;
  role: L10n;
  vision: L10n;
  values: { title: L10n; desc: L10n }[];
  strengths: { title: L10n; desc: L10n }[];
  ceo: CeoProfile;
  /** Cooperation network. Empty until the owner registers real partners. */
  network: { id: string; region: L10n; role: L10n; desc: L10n | null }[];
}

export interface AuditLog { id: string; actor: string; action: string; target: string; at: string }

export interface SiteSettings {
  companyIntro: L10n;
  email: string | null;
  phone: string | null;
  address: string | null;
  bizRegNo: string | null;
  ceo: string | null;
  mailOrderNo: string | null;
  naverVerification: string | null;
  googleVerification: string | null;
  demoDataEnabled: boolean;
  /** demo = test site with sample data. live = only verified, real data is shown. Owner only. */
  operationMode: "demo" | "live";
  /** Off by default: trade shows are for approved company members. */
  exhibitionsPublic: boolean;
  /** Contact channels. Buttons appear on the site only when a value is registered. */
  kakaoUrl: string | null;
  wechatId: string | null;
  wechatQr: string | null;
}

// ───────── Payments (Phase 2) ─────────
/** `test` = approved in test mode only. It is never shown or counted as a real payment. */
export type PaymentStatus = "pending" | "test" | "paid" | "failed" | "cancelled" | "refunded";
export type PaymentKind = "one_off" | "subscription" | "quote";
export type BillingCycle = "monthly" | "yearly";
export type PaymentProviderId = "test" | "toss" | "manual";

export interface Payment {
  id: string;
  orderId: string; // sent to the PG; unique
  userId: string;
  kind: PaymentKind;
  itemKey: string; // one-off key, plan code, or consultation id for quotes
  orderName: L10n;
  cycle: BillingCycle | null;
  supplyAmount: number;
  vatAmount: number;
  amount: number; // total charged, always computed on the server
  currency: "KRW";
  provider: PaymentProviderId;
  providerRef: string | null; // e.g. Toss paymentKey — never card data
  method: string | null;
  status: PaymentStatus;
  request: string | null; // customer's request note for one-off services
  consultationId: string | null;
  refundedAmount: number;
  refunds: { amount: number; reason: string; by: string; at: string }[];
  failureReason: string | null;
  createdAt: string;
  paidAt: string | null;
  cancelledAt: string | null;
  isTest: boolean;
}

export type SubscriptionStatus = "active" | "cancel_scheduled" | "cancelled" | "expired";

export interface Subscription {
  id: string;
  userId: string;
  planCode: Plan["code"];
  cycle: BillingCycle;
  status: SubscriptionStatus;
  quota: number; // basic investigations per month
  periodStart: string; // current monthly usage window
  periodEnd: string;
  nextBillingAt: string | null;
  usage: { at: string; consultationId: string | null; delta: number; by: string; note?: string }[];
  paymentIds: string[];
  isTest: boolean;
  createdAt: string;
  updatedAt: string;
}
