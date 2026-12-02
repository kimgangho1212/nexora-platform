import { Link } from "@/i18n/routing";
import { CsvUploader } from "@/components/admin/CsvUploader";

export default function UploadPage() {
  return (
    <div className="grid gap-5">
      <Link href="/admin/companies" className="text-sm text-primary">← 기업 목록</Link>
      <h1 className="text-2xl font-extrabold">기업 CSV 일괄 업로드</h1>
      <CsvUploader />
    </div>
  );
}
