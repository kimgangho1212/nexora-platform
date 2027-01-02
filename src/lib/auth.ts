import "server-only";
import { cookies } from "next/headers";
import { createHmac, timingSafeEqual } from "crypto";
import { getSessionSecret } from "./config";
import { db } from "./demo/store";
import type { User } from "./types";

const COOKIE = "nx_session";
const MAX_AGE = 60 * 60 * 24 * 7;

/** In live mode the built-in accounts with a published password cannot be used until the password is changed. */
export function isBlockedDemoAccount(u: User) {
  return u.isDemo && !u.passwordChangedAt && db().settings.operationMode === "live";
}

function sign(payload: string) {
  return createHmac("sha256", getSessionSecret()).update(payload).digest("base64url");
}

export async function createSession(userId: string) {
  const iat = Date.now();
  const exp = Math.floor(iat / 1000) + MAX_AGE;
  const payload = Buffer.from(JSON.stringify({ uid: userId, exp, iat })).toString("base64url");
  const token = `${payload}.${sign(payload)}`;
  (await cookies()).set(COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: MAX_AGE,
  });
}

export async function destroySession() {
  (await cookies()).delete(COOKIE);
}

export async function getCurrentUser(): Promise<User | null> {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  const [payload, sig] = token.split(".");
  if (!payload || !sig) return null;
  const expected = Buffer.from(sign(payload));
  const given = Buffer.from(sig);
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return null;
  try {
    const { uid, exp, iat = 0 } = JSON.parse(Buffer.from(payload, "base64url").toString()) as { uid: string; exp: number; iat?: number };
    if (exp < Date.now() / 1000) return null;
    const user = db().users.find((u) => u.id === uid);
    if (!user || user.suspended) return null;
    if (user.passwordChangedAt && iat < Date.parse(user.passwordChangedAt)) return null;
    if (isBlockedDemoAccount(user)) return null;
    return user;
  } catch {
    return null;
  }
}

/**
 * Staff (직원) can do everything in /admin and the inbox except change prices or money
 * (plan prices, refunds, manual payment confirmation, quote amounts) and see company-wide revenue.
 */
export function canUseInbox(u: { role: string; suspended?: boolean } | null | undefined) {
  return !!u && !u.suspended && (u.role === "admin" || u.role === "staff");
}
export const isStaffOrAdmin = canUseInbox;

/** Role is always read from the server-side store, never from client input. */
export async function isAdmin() {
  const u = await getCurrentUser();
  return u?.role === "admin";
}

export type PublicUser = Omit<User, "passwordHash">;
export function toPublic(u: User): PublicUser {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { passwordHash, ...rest } = u;
  return rest;
}
