import { createHmac } from "crypto";

export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, "");

/**
 * Supabase URL and server-only key. Both the new secret key (sb_secret_…) and the older service_role key work.
 * The names match the ones Vercel's Supabase integration creates.
 */
export function databaseCredentials() {
  const url = (process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL || "").trim().replace(/\/+$/, "");
  const secretKey = (process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY || "").trim();
  return url && secretKey ? { url, secretKey } : null;
}

/** true = data is kept in Supabase. false = temporary demo store. */
export function isDatabaseMode() {
  return databaseCredentials() !== null;
}

/** Production mode only when explicitly requested AND Supabase is configured. */
export function isDemoMode() {
  return process.env.NEXT_PUBLIC_APP_MODE !== "production" || !isDatabaseMode();
}

/** False means the public demo fallback signs sessions, which must never protect real data. */
export function hasPrivateSessionSecret() {
  return (process.env.SESSION_SECRET ?? "").length >= 32 || isDatabaseMode();
}

export function getSessionSecret() {
  const s = process.env.SESSION_SECRET;
  if (s && s.length >= 32) return s;
  // Real data is never protected by the public demo value: without SESSION_SECRET, a private one is derived from the database key.
  const database = databaseCredentials();
  if (database) return createHmac("sha256", database.secretKey).update("nexora-session").digest("hex");
  if (!isDemoMode()) throw new Error("SESSION_SECRET (32+ chars) is required in production mode");
  // Demo-only fallback; never used when NEXT_PUBLIC_APP_MODE=production.
  return "nexora-demo-mode-only-session-secret-not-for-production";
}
