import "server-only";
import fs from "fs";
import path from "path";
import { randomUUID } from "crypto";
import type { MediaItem } from "./types";

/**
 * Uploaded images (Demo Mode storage).
 * Files live next to the demo DB: .demo-data/media locally, /tmp on Vercel (wiped on restart).
 * Production should move this to Supabase Storage (see README).
 */
export const MEDIA_DIR = process.env.VERCEL
  ? path.join("/tmp", "nexora-demo", "media")
  : path.join(process.cwd(), ".demo-data", "media");

export const MAX_UPLOAD_BYTES = 4 * 1024 * 1024; // Vercel functions accept ~4.5 MB request bodies.
export const MAX_MEDIA_ITEMS = 300;

const TYPES = {
  png: { mime: "image/png", ext: "png" },
  jpg: { mime: "image/jpeg", ext: "jpg" },
  webp: { mime: "image/webp", ext: "webp" },
  gif: { mime: "image/gif", ext: "gif" },
} as const;
export type MediaExt = keyof typeof TYPES;
export const mimeForExt = (ext: string) => (TYPES as Record<string, { mime: string }>)[ext]?.mime ?? null;

/**
 * Detects the type from the file's bytes (magic numbers), never from its name or the browser's MIME.
 * SVG is not accepted, because it can carry scripts.
 */
export function sniffImage(b: Buffer): MediaExt | null {
  if (b.length >= 8 && b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "png";
  if (b.length >= 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "jpg";
  if (b.length >= 12 && b.toString("ascii", 0, 4) === "RIFF" && b.toString("ascii", 8, 12) === "WEBP") return "webp";
  if (b.length >= 6 && /^GIF8[79]a$/.test(b.toString("ascii", 0, 6))) return "gif";
  return null;
}

/** Best-effort pixel size from the header (no image library needed). */
export function imageSize(b: Buffer, ext: MediaExt): { width: number; height: number } | null {
  try {
    if (ext === "png") return { width: b.readUInt32BE(16), height: b.readUInt32BE(20) };
    if (ext === "gif") return { width: b.readUInt16LE(6), height: b.readUInt16LE(8) };
    if (ext === "webp") {
      const kind = b.toString("ascii", 12, 16);
      if (kind === "VP8X") return { width: 1 + b.readUIntLE(24, 3), height: 1 + b.readUIntLE(27, 3) };
      if (kind === "VP8 ") return { width: b.readUInt16LE(26) & 0x3fff, height: b.readUInt16LE(28) & 0x3fff };
      if (kind === "VP8L") {
        const bits = b.readUInt32LE(21);
        return { width: (bits & 0x3fff) + 1, height: ((bits >> 14) & 0x3fff) + 1 };
      }
    }
    if (ext === "jpg") {
      let i = 2;
      while (i + 9 < b.length) {
        if (b[i] !== 0xff) return null;
        const marker = b[i + 1];
        const len = b.readUInt16BE(i + 2);
        if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) return { width: b.readUInt16BE(i + 7), height: b.readUInt16BE(i + 5) };
        i += 2 + len;
      }
    }
  } catch {
    /* fall through */
  }
  return null;
}

export type UploadError = "empty" | "tooLarge" | "type" | "limit";

export async function storeUpload(file: File, uploadedBy: string, count: number): Promise<MediaItem | UploadError> {
  if (!file || file.size === 0) return "empty";
  if (file.size > MAX_UPLOAD_BYTES) return "tooLarge";
  if (count >= MAX_MEDIA_ITEMS) return "limit";
  const buf = Buffer.from(await file.arrayBuffer());
  if (buf.length > MAX_UPLOAD_BYTES) return "tooLarge";
  const ext = sniffImage(buf);
  if (!ext) return "type";
  const id = randomUUID();
  const name = `${id}.${ext}`;
  fs.mkdirSync(MEDIA_DIR, { recursive: true });
  fs.writeFileSync(path.join(MEDIA_DIR, name), buf);
  const size = imageSize(buf, ext);
  return {
    id,
    file: name,
    originalName: (file.name || "image").replace(/[^\p{L}\p{N}._ -]/gu, "_").slice(0, 120),
    mime: TYPES[ext].mime,
    size: buf.length,
    width: size?.width ?? null,
    height: size?.height ?? null,
    uploadedAt: new Date().toISOString(),
    uploadedBy,
  };
}

const FILE_RE = /^[a-f0-9-]{36}\.(png|jpg|webp|gif)$/;

export function readMediaFile(file: string): Buffer | null {
  if (!FILE_RE.test(file)) return null;
  try {
    return fs.readFileSync(path.join(MEDIA_DIR, file));
  } catch {
    return null;
  }
}

export function removeMediaFile(file: string) {
  if (!FILE_RE.test(file)) return;
  try {
    fs.unlinkSync(path.join(MEDIA_DIR, file));
  } catch {
    /* already gone */
  }
}

export const mediaUrl = (m: Pick<MediaItem, "file">) => `/api/media/${m.file}`;
