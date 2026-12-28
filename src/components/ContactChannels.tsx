import { getTranslations } from "next-intl/server";
import { Mail, MessageCircle, Phone } from "lucide-react";
import { settings } from "@/lib/repo";
import { cn } from "@/lib/utils";

/** KakaoTalk, WeChat, email and phone. Each one appears only when an admin has registered it. */
export async function ContactChannels({ className }: { className?: string }) {
  const s = settings();
  if (!s.email && !s.phone && !s.kakaoUrl && !s.wechatId) return null;
  const t = await getTranslations("channels");
  const row = "flex min-h-[44px] items-center gap-3 text-[15px] font-semibold text-navy";
  return (
    <ul className={cn("grid gap-1", className)} data-testid="contact-channels">
      {s.kakaoUrl && <li><a href={s.kakaoUrl} target="_blank" rel="noopener noreferrer" className={`${row} hover:text-primary`}><MessageCircle className="h-4 w-4 text-gold-dark" aria-hidden />{t("kakao")}</a></li>}
      {s.wechatId && (
        <li>
          <p className={row}><MessageCircle className="h-4 w-4 text-gold-dark" aria-hidden />{t("wechat")}: <span className="select-all font-mono">{s.wechatId}</span></p>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {s.wechatQr && <img src={s.wechatQr} alt={t("wechatQr")} className="mt-1 h-32 w-32 rounded-lg border border-line object-contain" />}
        </li>
      )}
      {s.email && <li><a href={`mailto:${s.email}`} className={`${row} break-all hover:text-primary`}><Mail className="h-4 w-4 shrink-0 text-gold-dark" aria-hidden />{s.email}</a></li>}
      {s.phone && <li><a href={`tel:${s.phone.replace(/[^\d+]/g, "")}`} className={`${row} hover:text-primary`}><Phone className="h-4 w-4 text-gold-dark" aria-hidden />{s.phone}</a></li>}
    </ul>
  );
}
