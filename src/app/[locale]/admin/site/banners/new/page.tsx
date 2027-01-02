import { BannerForm } from "@/components/admin/site/BannerForm";
import { mediaOptions } from "@/components/admin/site/cms";
import { ready } from "@/lib/demo/store";

export default async function NewBanner() {
  await ready();
  return (
    <div className="grid gap-4">
      <h2 className="text-lg font-bold">배너 등록</h2>
      <BannerForm media={mediaOptions()} />
    </div>
  );
}
