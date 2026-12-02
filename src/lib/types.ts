import type { L10n } from "./utils";

export type Role = "individual" | "kr_company" | "cn_company" | "expert" | "admin";
export type ApprovalStatus = "none" | "pending" | "approved" | "rejected";
export type Verification = "verified" | "pending" | "unverified";
export type CompanyType = "manufacturer" | "trading" | "wholesale";

export interface Category { slug: string; name: L10n; icon: string }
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
  products: L10n[];
  intro: L10n | null;
  oem: boolean | null;
  odm: boolean | null;
  moq: number | null;
  moqUnit: L10n | null;
  exportable: boolean | null;
  verification: Verification;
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
  photos: string[];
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
  attachments: { name: string; size: number; type: string }[];
  relatedCompanySlug: string | null;
  status: ConsultationStatus;
  assignee: string | null;
  internalMemo: string | null; // never exposed to customers
  history: StatusHistory[];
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
  isDemo: boolean;
  createdAt: string;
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

export interface Faq { id: string; q: L10n; a: L10n; group: string; order: number }

export interface Plan {
  code: "FREE" | "STARTER" | "BUSINESS" | "ENTERPRISE";
  price: number;
  monthlyInvestigations: number;
  features: L10n[];
  isPublic: boolean;
  discountRate: number;
  vatIncluded: boolean;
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
}
