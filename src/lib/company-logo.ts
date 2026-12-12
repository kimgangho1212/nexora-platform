import "server-only";
import fs from "fs";
import path from "path";
import { randomUUID } from "crypto";

/**
 * Company logo files (Demo Mode storage).
 * Local: .demo-data/logos. Vercel: /tmp (wiped on restart, like the demo DB).
 * Production should move this to Supabase Storage.
 */
const DIR = process.env.VERCEL
  ? path.join("/tmp", "nexora-demo", "logos")
  : path.join(process.cwd(), ".demo-data", "logos");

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
  fs.mkdirSync(DIR, { recursive: true });
  fs.writeFileSync(path.join(DIR, name), buf);
  return `/api/company-logo/${name}`;
}

const FILE_RE = /^[a-f0-9-]{36}\.(png|jpg|webp)$/;

export function readLogo(file: string): { buf: Buffer; mime: string } | null {
  if (!FILE_RE.test(file)) return null;
  try {
    return { buf: fs.readFileSync(path.join(DIR, file)), mime: MIME[file.split(".").pop() as Ext] };
  } catch {
    return null;
  }
}

export function removeLogo(url: string | null | undefined) {
  const file = url?.startsWith("/api/company-logo/") ? url.slice("/api/company-logo/".length) : "";
  if (!FILE_RE.test(file)) return;
  try {
    fs.unlinkSync(path.join(DIR, file));
  } catch {
    /* already gone */
  }
}
