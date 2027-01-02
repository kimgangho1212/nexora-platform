import { notFound } from "next/navigation";
import { Link } from "@/i18n/routing";
import { CompanyForm } from "@/components/admin/CompanyForm";
import { db, ready } from "@/lib/demo/store";
import { allCategories } from "@/lib/repo";

export default async function EditCompany({ params }: { params: Promise<{ id: string }> }) {
  await ready();
  const { id } = await params;
  const company = db().companies.find((c) => c.id === id);
  if (!company) notFound();
  return (
    <div className="grid gap-5">
      <Link href="/admin/companies" className="text-sm text-primary">← 기업 목록</Link>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h1 className="text-2xl font-extrabold">기업 정보 수정</h1>
        <Link href={`/companies/${company.slug}`} className="text-sm text-primary underline">공개 페이지 보기</Link>
      </div>
      <CompanyForm company={company} categories={allCategories()} />
    </div>
  );
}
