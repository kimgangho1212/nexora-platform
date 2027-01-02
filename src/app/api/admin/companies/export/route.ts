import { NextResponse } from "next/server";
import { getCurrentUser, isStaffOrAdmin } from "@/lib/auth";
import { audit, db, save, ready } from "@/lib/demo/store";
import { toCSV } from "@/lib/csv";

export const dynamic = "force-dynamic";

export async function GET() {
  await ready();
  const u = await getCurrentUser();
  if (!u || !isStaffOrAdmin(u)) return new NextResponse("Forbidden", { status: 403 });
  const rows = db().companies.map((c) => [
    c.slug, c.nameKo, c.nameZh, c.nameEn, c.creditCode, c.regionCode, c.categorySlug, c.type,
    c.products.map((p) => p.ko).join(" | "), c.oem === null ? "" : c.oem ? "Y" : "N", c.odm === null ? "" : c.odm ? "Y" : "N",
    c.exportable === null ? "" : c.exportable ? "Y" : "N", c.moq, c.verification, c.source, c.collectedAt, c.updatedAt, c.verifiedAt, c.verifiedBy,
    c.isPublic ? "Y" : "N", c.isDemo ? "DEMO" : "",
  ]);
  const csv = toCSV([["slug", "nameKo", "nameZh", "nameEn", "creditCode", "region", "category", "type", "products", "oem", "odm", "exportable", "moq", "verification", "source", "collectedAt", "updatedAt", "verifiedAt", "verifiedBy", "isPublic", "demo"], ...rows]);
  audit(u.email, "company.export", `${rows.length} rows`);
  await save();
  return new NextResponse(csv, { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="nexora_companies_${new Date().toISOString().slice(0, 10)}.csv"`, "Cache-Control": "no-store" } });
}
