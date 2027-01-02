"use server";

import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/lib/auth";
import { db, save, ready } from "@/lib/demo/store";

export async function toggleFavoriteAction(slug: string): Promise<{ ok: boolean; saved?: boolean; error?: "login" }> {
  await ready("write");
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "login" };
  if (!db().companies.some((c) => c.slug === slug)) return { ok: false };
  const set = new Set(user.favorites);
  const saved = !set.has(slug);
  if (saved) set.add(slug); else set.delete(slug);
  user.favorites = [...set];
  await save();
  revalidatePath("/[locale]/dashboard", "page");
  return { ok: true, saved };
}
