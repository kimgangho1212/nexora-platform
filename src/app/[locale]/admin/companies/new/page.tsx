import { Link } from "@/i18n/routing";
import { CompanyForm } from "@/components/admin/CompanyForm";
import { allCategories } from "@/lib/repo";
import { ready } from "@/lib/demo/store";

export default async function NewCompany() {
  await ready();
  return (
    <div className="grid gap-5">
      <Link href="/admin/companies" className="text-sm text-primary">← 기업 목록</Link>
      <h1 className="text-2xl font-extrabold">기업 등록</h1>
      <CompanyForm categories={allCategories()} />
    </div>
  );
}
