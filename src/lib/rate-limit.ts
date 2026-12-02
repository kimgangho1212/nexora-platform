import "server-only";
import { headers } from "next/headers";

const buckets = new Map<string, number[]>();

/** Simple sliding-window limiter (per instance). Use a shared store (e.g. Upstash/Supabase) in production. */
export async function rateLimit(scope: string, limit: number, windowMs: number) {
  const h = await headers();
  const ip = (h.get("x-forwarded-for") || h.get("x-real-ip") || "local").split(",")[0].trim();
  const key = `${scope}:${ip}`;
  const now = Date.now();
  const hits = (buckets.get(key) || []).filter((t) => now - t < windowMs);
  if (hits.length >= limit) return false;
  hits.push(now);
  buckets.set(key, hits);
  return true;
}
