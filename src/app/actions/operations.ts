"use server";

import { randomUUID } from "crypto";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { getLocale } from "next-intl/server";
import { createSession, getCurrentUser, isStaffOrAdmin } from "@/lib/auth";
import { hasPrivateSessionSecret } from "@/lib/config";
import { audit, DEMO_ACCOUNTS, db, save, ready } from "@/lib/demo/store";
import { hashPassword, verifyPassword } from "@/lib/password";
import { rateLimit } from "@/lib/rate-limit";
import { IMAGE_PATH_RE } from "@/lib/site/validate";
import { PLAN_TERM_KEYS, type PlanTerms } from "@/lib/types";
import type { L10n } from "@/lib/utils";

/** Prices, contract terms, company introduction, notices, QR codes, notifications, operation mode, own account. */

async function requireAdmin() {
  const u = await getCurrentUser();
  if (!u || !isStaffOrAdmin(u)) throw new Error("FORBIDDEN");
  return u;
}
async function requireOwner() {
  const u = await getCurrentUser();
  if (!u || u.role !== "admin") throw new Error("FORBIDDEN");
  return u;
}
async function finish(actor: string, action: string, target: string, path: string, error?: string): Promise<never> {
  if (!error) {
    audit(actor, action, target);
    await save();
    revalidatePath("/", "layout");
  }
  const locale = await getLocale();
  const [p, hash] = path.split("#");
  redirect(`${locale === "ko" ? "" : `/${locale}`}${p}?${error ? `error=${encodeURIComponent(error)}` : "saved=1"}${hash ? `#${hash}` : ""}`);
}
const str = (fd: FormData, k: string, max: number) => String(fd.get(k) ?? "").trim().slice(0, max);
const pair = (fd: FormData, k: string, max: number): L10n | null => {
  const ko = str(fd, `${k}Ko`, max);
  const zh = str(fd, `${k}Zh`, max);
  return ko || zh ? { ko: ko || zh, zh: zh || ko } : null;
};
const lines = (fd: FormData, k: string) => str(fd, k, 6000).split("\n").map((l) => l.trim().slice(0, 200)).filter(Boolean).slice(0, 30);

// ───────── Prices and contract terms (owner only) ─────────
export async function saveServicePrice(fd: FormData) {
  await ready("write");
  const admin = await requireOwner();
  const p = db().servicePrices.find((x) => x.key === str(fd, "key", 60));
  if (!p) return finish(admin.email, "", "", "/admin/pricing", "항목을 찾을 수 없습니다.");
  const raw = str(fd, "price", 20).replace(/[,\s원]/g, "");
  if (raw && !/^\d{1,9}$/.test(raw)) return finish(admin.email, "", "", "/admin/pricing", `${p.name.ko}: 금액은 숫자로만 적어 주세요.`);
  const price = raw ? Number(raw) : null;
  if (price !== null && price < 1000) return finish(admin.email, "", "", "/admin/pricing", `${p.name.ko}: 금액은 1,000원 이상이어야 합니다. 별도 견적이면 비워 두세요.`);
  p.name = pair(fd, "name", 60) ?? p.name;
  p.price = price;
  p.from = fd.get("from") === "on";
  p.note = pair(fd, "note", 200);
  return finish(admin.email, "price.update", `${p.key}=${price ?? "quote"}`, "/admin/pricing");
}

export async function savePlanTerms(fd: FormData) {
  await ready("write");
  const admin = await requireOwner();
  const p = db().plans.find((x) => x.code === str(fd, "code", 20));
  if (!p) return finish(admin.email, "", "", "/admin/pricing#terms", "구독 상품을 찾을 수 없습니다.");
  p.terms = Object.fromEntries(PLAN_TERM_KEYS.map((k) => [k, pair(fd, k, 500)])) as PlanTerms;
  return finish(admin.email, "plan.terms", p.code, "/admin/pricing#terms");
}

// ───────── Company introduction ─────────
export async function saveAbout(fd: FormData) {
  await ready("write");
  const admin = await requireAdmin();
  const a = db().about;
  const part = str(fd, "part", 20);
  if (part === "text") {
    for (const k of ["purpose", "role", "vision"] as const) a[k] = pair(fd, k, 2000) ?? a[k];
  } else if (part === "values" || part === "strengths") {
    const list = Array.from({ length: 8 }, (_, i) => ({ title: pair(fd, `title${i}`, 60), desc: pair(fd, `desc${i}`, 400) }))
      .filter((x) => x.title && x.desc) as { title: L10n; desc: L10n }[];
    if (list.length) a[part] = list;
  } else if (part === "ceo") {
    const photo = str(fd, "photo", 300);
    a.ceo = {
      name: pair(fd, "name", 60), title: pair(fd, "title", 60), message: pair(fd, "message", 3000),
      career: { ko: lines(fd, "careerKo"), zh: lines(fd, "careerZh") }, expertise: { ko: lines(fd, "expertiseKo"), zh: lines(fd, "expertiseZh") },
      photo: IMAGE_PATH_RE.test(photo) ? photo : null,
    };
  } else return finish(admin.email, "", "", "/admin/about", "저장할 항목을 찾을 수 없습니다.");
  return finish(admin.email, "about.update", part, `/admin/about#${part}`);
}

export async function saveNetwork(fd: FormData) {
  await ready("write");
  const admin = await requireAdmin();
  const a = db().about;
  const id = str(fd, "id", 60);
  if (fd.get("op") === "delete") {
    a.network = a.network.filter((n) => n.id !== id);
    return finish(admin.email, "about.network_delete", id, "/admin/about#network");
  }
  const region = pair(fd, "region", 80);
  const role = pair(fd, "role", 120);
  if (!region || !role) return finish(admin.email, "", "", "/admin/about#network", "지역과 역할을 입력하세요.");
  const next = { id: id || randomUUID(), region, role, desc: pair(fd, "desc", 500) };
  const i = a.network.findIndex((n) => n.id === id);
  if (i >= 0) a.network[i] = next;
  else a.network.push(next);
  return finish(admin.email, "about.network", region.ko, "/admin/about#network");
}

// ───────── Notices ─────────
export async function saveNotice(fd: FormData) {
  await ready("write");
  const admin = await requireAdmin();
  const title = pair(fd, "title", 150);
  const body = pair(fd, "body", 10000);
  if (!title || !body) return finish(admin.email, "", "", "/admin/notices", "제목과 내용을 입력하세요.");
  const now = new Date().toISOString();
  const published = fd.get("published") === "on";
  const list = db().notices;
  const n = list.find((x) => x.id === str(fd, "id", 60));
  const data = { title, body, pinned: fd.get("pinned") === "on", published, updatedAt: now };
  if (n) Object.assign(n, data, { publishedAt: published ? n.publishedAt ?? now : n.publishedAt });
  else list.unshift({ id: randomUUID(), ...data, publishedAt: published ? now : null, createdAt: now });
  return finish(admin.email, "notice.save", title.ko.slice(0, 80), "/admin/notices");
}
export async function deleteNotice(fd: FormData) {
  await ready("write");
  const admin = await requireAdmin();
  const id = str(fd, "id", 60);
  db().notices = db().notices.filter((x) => x.id !== id);
  return finish(admin.email, "notice.delete", id, "/admin/notices");
}

// ───────── QR codes ─────────
export async function createQr(fd: FormData) {
  await ready("write");
  const admin = await requireAdmin();
  const name = str(fd, "name", 80);
  const code = str(fd, "code", 40).toLowerCase() || randomUUID().slice(0, 8);
  if (!name) return finish(admin.email, "", "", "/admin/qr", "이름을 입력하세요.");
  if (!/^[a-z0-9-]{3,40}$/.test(code)) return finish(admin.email, "", "", "/admin/qr", "주소는 영문 소문자, 숫자, 하이픈으로 3자 이상 적어 주세요.");
  if (db().qrCampaigns.some((q) => q.code === code)) return finish(admin.email, "", "", "/admin/qr", "이미 있는 주소입니다.");
  db().qrCampaigns.unshift({ id: randomUUID(), code, name, createdAt: new Date().toISOString(), scans: 0 });
  return finish(admin.email, "qr.create", code, "/admin/qr");
}
export async function deleteQr(fd: FormData) {
  await ready("write");
  const admin = await requireAdmin();
  const id = str(fd, "id", 60);
  db().qrCampaigns = db().qrCampaigns.filter((q) => q.id !== id);
  return finish(admin.email, "qr.delete", id, "/admin/qr");
}

// ───────── Notifications ─────────
export async function markNotificationsRead(fd: FormData) {
  await ready("write");
  const admin = await requireAdmin();
  const id = str(fd, "id", 60);
  for (const n of db().notifications) if ((!id || n.id === id) && !n.readBy.includes(admin.id)) n.readBy.push(admin.id);
  await save();
  revalidatePath("/[locale]/admin", "layout");
}

// ───────── Own password ─────────
export async function changePassword(fd: FormData) {
  await ready("write");
  const user = await requireAdmin();
  const to = "/admin/account";
  if (!(await rateLimit("password", 5, 60_000))) return finish(user.email, "", "", to, "시도가 많습니다. 잠시 후 다시 해 주세요.");
  const next = String(fd.get("next") ?? "");
  if (!verifyPassword(String(fd.get("current") ?? ""), user.passwordHash)) return finish(user.email, "", "", to, "현재 비밀번호가 맞지 않습니다.");
  if (next.length < 10 || next.length > 72 || !/[A-Za-z]/.test(next) || !/\d/.test(next)) return finish(user.email, "", "", to, "새 비밀번호는 10자 이상이고 영문과 숫자가 모두 있어야 합니다.");
  if (next !== String(fd.get("confirm") ?? "")) return finish(user.email, "", "", to, "새 비밀번호가 서로 다릅니다.");
  if (Object.values(DEMO_ACCOUNTS).some((a) => a.password === next)) return finish(user.email, "", "", to, "공개된 데모 비밀번호는 쓸 수 없습니다.");
  user.passwordHash = hashPassword(next);
  user.passwordChangedAt = new Date().toISOString();
  // Other devices are signed out; this one gets a fresh session.
  await createSession(user.id);
  return finish(user.email, "account.password", user.email, to);
}

// ───────── Operation mode (owner only) ─────────
export async function setOperationMode(fd: FormData) {
  await ready("write");
  const admin = await requireOwner();
  const mode = fd.get("mode") === "live" ? "live" : "demo";
  if (mode === "live") {
    if (fd.get("confirm") !== "on") return finish(admin.email, "", "", "/admin/mode", "안내를 확인했다는 표시를 해 주세요.");
    if (admin.isDemo && !admin.passwordChangedAt) return finish(admin.email, "", "", "/admin/mode", "먼저 관리자 비밀번호를 바꿔 주세요.");
    if (!hasPrivateSessionSecret()) return finish(admin.email, "", "", "/admin/mode", "서버에 로그인 보안 키(SESSION_SECRET)가 없어 운영 모드로 바꿀 수 없습니다.");
  }
  db().settings.operationMode = mode;
  return finish(admin.email, "settings.mode", mode, "/admin/mode");
}
export async function setDemoData(fd: FormData) {
  await ready("write");
  const admin = await requireOwner();
  db().settings.demoDataEnabled = fd.get("demoDataEnabled") === "on";
  return finish(admin.email, "settings.demo_data", String(db().settings.demoDataEnabled), "/admin/mode");
}
