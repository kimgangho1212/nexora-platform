import "server-only";
import { randomUUID } from "crypto";
import { getFile, putFile, removeFile } from "./data/files";

/** Company logo files: Supabase Storage with a database, temporary files without one (see data/files.ts). */
export const MAX_LOGO_BYTES = 2 * 1024 * 1024;

const MIME = { png: "image/png", jpg: "image/jpeg", webp: "image/webp" } as const;
type Ext = keyof typeof MIME;

/** Detects the type from the bytes, never from the file name. SVG/GIF are refused. */
function sniff(b: Buffer): Ext | null {
  if (b.length >= 8 && b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "png";
  if (b.length >= 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "jpg";
  if (b.length >= 12 && b.toString("ascii", 0, 4) === "RIFF" && b.toString("ascii", 8, 12) === "WEBP") return "webp";
  return null;
}

export type LogoError = "tooLarge" | "type";

/** Saves an uploaded logo and returns its public URL. Returns null when no file was chosen. */
export async function saveLogo(file: File | null): Promise<string | null | LogoError> {
  if (!file || typeof file === "string" || file.size === 0) return null;
  if (file.size > MAX_LOGO_BYTES) return "tooLarge";
  const buf = Buffer.from(await file.arrayBuffer());
  const ext = sniff(buf);
  if (!ext) return "type";
  const name = `${randomUUID()}.${ext}`;
  await putFile("logos", name, buf, MIME[ext]);
  return `/api/company-logo/${name}`;
}

const FILE_RE = /^[a-f0-9-]{36}\.(png|jpg|webp)$/;

export async function readLogo(file: string): Promise<{ buf: Buffer; mime: string } | null> {
  if (!FILE_RE.test(file)) return null;
  const buf = await getFile("logos", file);
  return buf && { buf, mime: MIME[file.split(".").pop() as Ext] };
}

export async function removeLogo(url: string | null | undefined) {
  const file = url?.startsWith("/api/company-logo/") ? url.slice("/api/company-logo/".length) : "";
  if (FILE_RE.test(file)) await removeFile("logos", file);
}
