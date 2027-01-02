import { notFound } from "next/navigation";
import { Link } from "@/i18n/routing";
import { ExhibitionForm } from "@/components/admin/ExhibitionForm";
import { db, ready } from "@/lib/demo/store";
import { allCategories } from "@/lib/repo";

export default async function EditExhibition({ params }: { params: Promise<{ id: string }> }) {
  await ready();
  const { id } = await params;
  const e = db().exhibitions.find((x) => x.id === id);
  if (!e) notFound();
  return (
    <div className="grid gap-5">
      <Link href="/admin/exhibitions" className="text-sm text-primary">← 전시회 목록</Link>
      <h1 className="text-2xl font-extrabold">전시회 수정</h1>
      <ExhibitionForm exhibition={e} categories={allCategories()} />
    </div>
  );
}
