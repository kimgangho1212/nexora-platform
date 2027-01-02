"use server";

import { z } from "zod";
import { randomUUID } from "crypto";
import { redirect } from "next/navigation";
import { getLocale } from "next-intl/server";
import { createSession, destroySession, isBlockedDemoAccount } from "@/lib/auth";
import { audit, db, save, ready } from "@/lib/demo/store";
import { ConflictError } from "@/lib/data/client";
import { hashPassword, verifyPassword } from "@/lib/password";
import { rateLimit } from "@/lib/rate-limit";
import type { Role } from "@/lib/types";

export type FormState = { ok: boolean; error?: string; fieldErrors?: Record<string, string>; data?: Record<string, string> };

function localePath(locale: string, p: string) {
  return locale === "ko" ? p : `/${locale}${p}`;
}

function safeNext(next: unknown) {
  return typeof next === "string" && next.startsWith("/") && !next.startsWith("//") ? next : null;
}

export async function loginAction(_: FormState, fd: FormData): Promise<FormState> {
  await ready("write");
  if (!(await rateLimit("login", 10, 60_000))) return { ok: false, error: "rateLimited" };
  const email = String(fd.get("email") || "").trim().toLowerCase();
  const password = String(fd.get("password") || "");
  const user = db().users.find((u) => u.email === email);
  if (!user || !verifyPassword(password, user.passwordHash) || user.suspended || isBlockedDemoAccount(user)) return { ok: false, error: "invalid" };
  await createSession(user.id);
  const locale = await getLocale();
  const next = safeNext(fd.get("next"));
  redirect(next ?? localePath(locale, user.role === "admin" ? "/admin" : user.role === "staff" ? "/inbox" : "/dashboard"));
}

export async function logoutAction() {
  await ready("write");
  await destroySession();
  const locale = await getLocale();
  redirect(localePath(locale, "/"));
}

const SignupSchema = z
  .object({
    email: z.string().trim().toLowerCase().email("email"),
    password: z.string().min(8, "passwordRule").max(72).regex(/[A-Za-z]/, "passwordRule").regex(/\d/, "passwordRule"),
    passwordConfirm: z.string(),
    name: z.string().trim().min(1, "required").max(50, "max"),
    phone: z.string().trim().regex(/^[0-9+\-\s()]{7,20}$/, "phone"),
    country: z.enum(["KR", "CN", "OTHER"]),
    // "admin" is intentionally NOT accepted here — admin can only be granted server-side.
    role: z.enum(["individual", "kr_company", "cn_company", "expert"]),
    companyName: z.string().trim().max(100).optional(),
    industry: z.string().trim().max(50).optional(),
    bizRegNo: z.string().trim().max(30).optional(),
    agreeTerms: z.literal("on", { errorMap: () => ({ message: "agree" }) }),
    agreePrivacy: z.literal("on", { errorMap: () => ({ message: "agree" }) }),
  })
  .refine((v) => v.password === v.passwordConfirm, { path: ["passwordConfirm"], message: "passwordMismatch" })
  .refine((v) => !["kr_company", "cn_company"].includes(v.role) || (v.companyName && v.companyName.length > 0), { path: ["companyName"], message: "required" });

export async function signupAction(_: FormState, fd: FormData): Promise<FormState> {
  await ready("write");
  if (!(await rateLimit("signup", 5, 60_000))) return { ok: false, error: "rateLimited" };
  const raw = Object.fromEntries(fd.entries()) as Record<string, string>;
  const parsed = SignupSchema.safeParse(raw);
  const { password: _p, passwordConfirm: _pc, ...echo } = raw; // never echo passwords back
  void _p; void _pc;
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const i of parsed.error.issues) fieldErrors[String(i.path[0])] ??= i.message;
    return { ok: false, fieldErrors, data: echo };
  }
  const v = parsed.data;
  if (db().users.some((u) => u.email === v.email)) return { ok: false, error: "emailTaken", data: echo };
  const role: Role = v.role;
  const needsApproval = role === "kr_company" || role === "cn_company" || role === "expert";
  const user = {
    id: randomUUID(),
    email: v.email,
    passwordHash: hashPassword(v.password),
    name: v.name,
    phone: v.phone,
    country: v.country,
    role,
    companyName: v.companyName || null,
    industry: v.industry || null,
    bizRegNo: v.bizRegNo || null,
    approval: needsApproval ? ("pending" as const) : ("none" as const),
    emailVerified: true, // Demo Mode: no mail. Addresses are not confirmed until a mail service is connected.
    suspended: false,
    favorites: [],
    isDemo: false,
    createdAt: new Date().toISOString(),
  };
  db().users.push(user);
  audit("system", "user.signup", user.email);
  try {
    await save();
  } catch (e) {
    // The same email was registered a moment earlier.
    if (e instanceof ConflictError) return { ok: false, error: "emailTaken", data: echo };
    throw e;
  }
  await createSession(user.id);
  const locale = await getLocale();
  redirect(localePath(locale, "/dashboard?welcome=1"));
}

export async function resetPasswordAction(_: FormState, fd: FormData): Promise<FormState> {
  await ready("write");
  if (!(await rateLimit("reset", 5, 60_000))) return { ok: false, error: "rateLimited" };
  const email = String(fd.get("email") || "").trim();
  if (!z.string().email().safeParse(email).success) return { ok: false, fieldErrors: { email: "email" } };
  // Always the same response to avoid account enumeration.
  return { ok: true };
}
