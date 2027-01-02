import { NextResponse, type NextRequest } from "next/server";
import { DOCS, type DocKey, renderDoc } from "@/lib/pdf/documents";
import { rateLimit } from "@/lib/rate-limit";
import { ready } from "@/lib/demo/store";

export const dynamic = "force-dynamic";
export const maxDuration = 30;

/** Company brochure and price list, made from the content and prices the admin manages. */
export async function GET(req: NextRequest, { params }: { params: Promise<{ doc: string }> }) {
  await ready();
  const { doc } = await params;
  if (!Object.hasOwn(DOCS, doc)) return new NextResponse("Not found", { status: 404 });
  if (!(await rateLimit("docs", 20, 60_000))) return new NextResponse("Too many requests", { status: 429 });
  const lang = req.nextUrl.searchParams.get("lang") === "zh" ? "zh" : "ko";
  const buf = await renderDoc(doc as DocKey, lang);
  return new NextResponse(new Uint8Array(buf), {
    headers: { "Content-Type": "application/pdf", "Content-Disposition": `attachment; filename="NEXORA_${doc}_${lang}.pdf"`, "Cache-Control": "private, max-age=60" },
  });
}
