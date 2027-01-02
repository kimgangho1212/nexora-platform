import { readMediaFile, mimeForExt } from "@/lib/site/media";

/** Public read-only access to uploaded images. Upload and delete are admin server actions only. */
export async function GET(_req: Request, { params }: { params: Promise<{ file: string }> }) {
  const { file } = await params;
  const buf = await readMediaFile(file);
  const mime = mimeForExt(file.split(".").pop() ?? "");
  if (!buf || !mime) return new Response("Not found", { status: 404 });
  return new Response(new Uint8Array(buf), {
    headers: {
      "Content-Type": mime,
      "Cache-Control": "public, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "default-src 'none'; sandbox",
    },
  });
}
