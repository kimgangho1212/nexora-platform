import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { BottomNav } from "@/components/layout/BottomNav";
import { DemoBanner } from "@/components/DemoBanner";
import { UtmCapture } from "@/components/UtmCapture";
import { ready } from "@/lib/demo/store";

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  await ready();
  return (
    <>
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded focus:bg-white focus:px-4 focus:py-2">Skip to content</a>
      <DemoBanner />
      <Header />
      <main id="main">{children}</main>
      <Footer />
      <BottomNav />
      <UtmCapture />
    </>
  );
}
