import "server-only";
import fs from "fs";
import path from "path";
import { isDatabaseMode } from "../config";
import { supabase } from "./client";

/**
 * Uploaded files. With a database they are in private Supabase Storage buckets.
 * Without one they are on disk: .demo-data/<folder> locally, /tmp on Vercel (wiped on restart).
 * Callers check the file name, so it can never point outside the folder.
 */
export const BUCKETS = { media: "nexora-media", logos: "nexora-logos", consultations: "nexora-consultations" } as const;
export type Folder = keyof typeof BUCKETS;

const ROOT = process.env.VERCEL ? path.join("/tmp", "nexora-demo") : path.join(process.cwd(), ".demo-data");

export async function putFile(folder: Folder, name: string, buf: Buffer, contentType: string) {
  if (isDatabaseMode()) {
    const { error } = await supabase().storage.from(BUCKETS[folder]).upload(name, buf, { contentType, upsert: false });
    if (error) throw new Error(`File upload failed: ${error.message}`);
    return;
  }
  const dir = path.join(ROOT, folder);
  fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
  fs.writeFileSync(path.join(dir, name), buf, { mode: 0o600 });
}

export async function getFile(folder: Folder, name: string): Promise<Buffer | null> {
  if (isDatabaseMode()) {
    const { data } = await supabase().storage.from(BUCKETS[folder]).download(name);
    return data ? Buffer.from(await data.arrayBuffer()) : null;
  }
  try {
    return fs.readFileSync(path.join(ROOT, folder, name));
  } catch {
    return null;
  }
}

/** A leftover file is harmless, so a failed delete never fails the action. */
export async function removeFile(folder: Folder, name: string) {
  if (isDatabaseMode()) {
    await supabase().storage.from(BUCKETS[folder]).remove([name]);
    return;
  }
  try {
    fs.unlinkSync(path.join(ROOT, folder, name));
  } catch {
    /* already gone */
  }
}
