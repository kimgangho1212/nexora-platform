export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, "");

/** Production mode only when explicitly requested AND Supabase is configured. */
export function isSupabaseConfigured() {
  return Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
}

export function isDemoMode() {
  return process.env.NEXT_PUBLIC_APP_MODE !== "production" || !isSupabaseConfigured();
}

/** False means the public demo fallback signs sessions, which must never protect real data. */
export function hasPrivateSessionSecret() {
  return (process.env.SESSION_SECRET ?? "").length >= 32;
}

export function getSessionSecret() {
  const s = process.env.SESSION_SECRET;
  if (s && s.length >= 32) return s;
  if (!isDemoMode()) throw new Error("SESSION_SECRET (32+ chars) is required in production mode");
  // Demo-only fallback; never used when NEXT_PUBLIC_APP_MODE=production.
  return "nexora-demo-mode-only-session-secret-not-for-production";
}
