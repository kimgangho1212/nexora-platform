import { NextResponse } from "next/server";
import { getCurrentUser, isStaffOrAdmin } from "@/lib/auth";
import { readAttachment } from "@/lib/consult-files";
import { audit, db, save, ready } from "@/lib/demo/store";

export const dynamic = "force-dynamic";

/** Private download: staff, admins, and the member who sent the request. Everyone else gets the same 404. */
export async function GET(_: Request, { params }: { params: Promise<{ id: string; index: string }> }) {
  await ready();
  const { id, index } = await params;
  const user = await getCurrentUser();
  const c = user && db().consultations.find((x) => x.id === id);
  const staff = !!user && isStaffOrAdmin(user);
  const a = c && (staff || c.userId === user.id) ? c.attachments[Number(index)] : undefined;
  const buf = a && (await readAttachment(a));
  if (!user || !c || !a || !buf) return new NextResponse("Not found", { status: 404 });
  if (staff) {
    audit(user.email, "consultation.file_download", `${c.ticket} ${a.name}`.slice(0, 200));
    await save();
  }
  return new NextResponse(new Uint8Array(buf), {
    headers: {
      // Always a download, never opened inside the site.
      "Content-Type": "application/octet-stream",
      "Content-Disposition": `attachment; filename*=UTF-8''${encodeURIComponent(a.name)}`,
      "Content-Security-Policy": "default-src 'none'; sandbox",
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "private, no-store",
    },
  });
}
