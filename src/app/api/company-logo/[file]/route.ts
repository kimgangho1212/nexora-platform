import { readLogo } from "@/lib/company-logo";

/** Public read-only access to company logos. Upload/removal happens only in the admin company form. */
export async function GET(_req: Request, { params }: { params: Promise<{ file: string }> }) {
  const { file } = await params;
  const r = await readLogo(file);
  if (!r) return new Response("Not found", { status: 404 });
  return new Response(new Uint8Array(r.buf), {
    headers: {
      "Content-Type": r.mime,
      "Cache-Control": "public, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "default-src 'none'; sandbox",
    },
  });
}
