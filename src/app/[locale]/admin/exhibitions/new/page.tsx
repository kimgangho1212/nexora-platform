import { Link } from "@/i18n/routing";
import { ExhibitionForm } from "@/components/admin/ExhibitionForm";
import { allCategories } from "@/lib/repo";

export default function NewExhibition() {
  return (
    <div className="grid gap-5">
      <Link href="/admin/exhibitions" className="text-sm text-primary">← 전시회 목록</Link>
      <h1 className="text-2xl font-extrabold">전시회 등록</h1>
      <ExhibitionForm categories={allCategories()} />
    </div>
  );
}
