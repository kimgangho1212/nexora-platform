import "server-only";
import fs from "fs";
import path from "path";
import { randomUUID } from "crypto";
import { sniffImage } from "./site/media";
import type { Attachment } from "./types";

/**
 * Files customers attach to a consultation. They are private: never under /public, never served by /api/media,
 * and only readable through /api/consultation-files after a permission check.
 * On Vercel the folder is wiped on restart, like the rest of the demo store (see README).
 */
const DIR = process.env.VERCEL
  ? path.join("/tmp", "nexora-demo", "consultations")
  : path.join(process.cwd(), ".demo-data", "consultations");

export const MAX_FILES = 5;
/** All files together. Vercel functions accept about 4.5 MB per request. */
export const MAX_TOTAL_BYTES = 4 * 1024 * 1024;

const EXT: Record<string, string> = {
  jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", webp: "image/webp", pdf: "application/pdf",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  pptx: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  hwpx: "application/hwp+zip", hwp: "application/x-hwp",
};

/** The content must match the extension. Old .doc/.xls and macro files are not accepted. */
function matches(b: Buffer, ext: string) {
  if (["jpg", "jpeg", "png", "webp"].includes(ext)) return sniffImage(b) === (ext === "jpeg" ? "jpg" : ext);
  if (ext === "pdf") return b.subarray(0, 1024).includes("%PDF-");
  if (ext === "hwp") return b.subarray(0, 8).equals(Buffer.from([0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1]));
  if (!b.subarray(0, 4).equals(Buffer.from([0x50, 0x4b, 0x03, 0x04]))) return false;
  const folder = { docx: "word/", xlsx: "xl/", pptx: "ppt/", hwpx: "Contents/" }[ext];
  return !!folder && b.includes(folder) && !b.includes("vbaProject.bin");
}

export type FileError = "fileCount" | "fileType" | "fileSize";

/** Checks every file first and writes them only when all pass. */
export async function storeAttachments(files: File[]): Promise<Attachment[] | FileError> {
  if (files.length > MAX_FILES) return "fileCount";
  if (files.reduce((n, f) => n + f.size, 0) > MAX_TOTAL_BYTES) return "fileSize";
  const ready: { buf: Buffer; meta: Attachment & { file: string } }[] = [];
  for (const f of files) {
    const ext = (f.name.split(".").pop() ?? "").toLowerCase();
    if (!Object.hasOwn(EXT, ext)) return "fileType";
    const buf = Buffer.from(await f.arrayBuffer());
    if (!matches(buf, ext)) return "fileType";
    ready.push({ buf, meta: { name: f.name.replace(/[^\p{L}\p{N}._ ()-]/gu, "_").slice(-120), size: buf.length, type: EXT[ext], file: randomUUID() } });
  }
  if (ready.length) fs.mkdirSync(DIR, { recursive: true, mode: 0o700 });
  for (const r of ready) fs.writeFileSync(path.join(DIR, r.meta.file), r.buf, { mode: 0o600 });
  return ready.map((r) => r.meta);
}

export function readAttachment(a: Attachment): Buffer | null {
  if (!a.file || !/^[a-f0-9-]{36}$/.test(a.file)) return null;
  try {
    return fs.readFileSync(path.join(DIR, a.file));
  } catch {
    return null;
  }
}
