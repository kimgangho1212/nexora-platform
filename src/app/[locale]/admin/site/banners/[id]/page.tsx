import { notFound } from "next/navigation";
import { siteContent } from "@/lib/repo";
import { BannerForm } from "@/components/admin/site/BannerForm";
import { mediaOptions } from "@/components/admin/site/cms";

export default async function EditBanner({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const b = siteContent().banners.find((x) => x.id === id);
  if (!b) notFound();
  return (
    <div className="grid gap-4">
      <h2 className="text-lg font-bold">배너 수정</h2>
      <BannerForm b={b} media={mediaOptions()} />
    </div>
  );
}
