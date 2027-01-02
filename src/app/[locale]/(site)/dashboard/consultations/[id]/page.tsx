import { notFound, redirect } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { ArrowLeft } from "lucide-react";
import { Link } from "@/i18n/routing";
import { customerReply } from "@/app/actions/inbox";
import { getCurrentUser } from "@/lib/auth";
import { ownsConsultation } from "@/lib/inbox";
import { db, save, ready } from "@/lib/demo/store";
import { fullTime, messagesOf } from "@/lib/inbox";
import { pageMeta } from "@/lib/seo";
import { cn } from "@/lib/utils";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  await ready();
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "inquiry" });
  return pageMeta({ locale, path: "/dashboard", title: `${t("title")} | NEXORA`, description: t("title"), noindex: true });
}

export default async function MyConsultationThread({ params }: { params: Promise<{ locale: string; id: string }> }) {
  await ready();
  const { locale, id } = await params;
  setRequestLocale(locale);
  const user = await getCurrentUser();
  if (!user) redirect(`${locale === "ko" ? "" : "/" + locale}/login?next=/dashboard/consultations/${encodeURIComponent(id)}`);
  const c = db().consultations.find((x) => x.id === id);
  // Only the customer's own requests; anything else looks like it does not exist.
  if (!c || !ownsConsultation(user, c)) notFound();
  c.customerReadAt = new Date().toISOString();
  await save();

  const t = await getTranslations("inquiry");
  const ts = await getTranslations("status");
  const tcs = await getTranslations("consult.services");
  type Entry = { kind: "msg"; mine: boolean; body: string; at: string; first?: boolean } | { kind: "status"; status: string; at: string };
  const entries: Entry[] = [
    { kind: "msg" as const, mine: true, body: c.message, at: c.createdAt, first: true },
    ...messagesOf(c).map((m) => ({ kind: "msg" as const, mine: m.from === "customer", body: m.body, at: m.at })),
    ...c.history.slice(1).map((h) => ({ kind: "status" as const, status: h.status, at: h.at })),
  ].sort((a, b) => (a.at < b.at ? -1 : a.at > b.at ? 1 : 0));
  const hasStaff = messagesOf(c).some((m) => m.from === "staff");

  return (
    <div className="bg-surface pb-24">
      <div className="border-b border-line bg-white">
        <div className="container py-6">
          <Link href="/dashboard#consultations" className="inline-flex min-h-[40px] items-center gap-1 text-sm font-semibold text-primary"><ArrowLeft className="h-4 w-4" aria-hidden />{t("back")}</Link>
          <p className="eyebrow mt-2">{t("title")}</p>
          <div className="mt-1 flex flex-wrap items-center gap-3">
            <h1 className="text-[24px] font-extrabold text-navy">{tcs.has(c.service) ? tcs(c.service) : c.service}</h1>
            <span className="rounded-full bg-primary-soft px-3 py-1 text-xs font-bold text-primary">{ts(c.status)}</span>
          </div>
          <p className="mt-1 font-mono text-sm text-gold-dark">{c.ticket}</p>
        </div>
      </div>
      <div className="container max-w-3xl py-8">
        <ol className="grid gap-4" data-testid="my-thread">
          {entries.map((e, i) => e.kind === "status" ? (
            <li key={i} className="text-center"><span className="inline-block rounded-full bg-white px-3 py-1 text-xs text-ink-subtle shadow-sm">{fullTime(e.at, locale)} · {t("statusChanged", { status: ts(e.status) })}</span></li>
          ) : (
            <li key={i} className={cn("flex", e.mine ? "justify-end" : "justify-start")} data-testid={e.mine ? "my-msg" : "staff-msg"}>
              <div className="max-w-[88%] md:max-w-[75%]">
                <p className={cn("mb-1 text-xs text-ink-subtle", e.mine && "text-right")}><strong className="text-ink-muted">{e.mine ? t("you") : t("staff")}</strong> · {fullTime(e.at, locale)}{e.first ? ` · ${t("firstRequest")}` : ""}</p>
                <div className={cn("whitespace-pre-wrap break-words rounded-2xl px-4 py-3 text-[15px] leading-7",
                  e.mine ? "rounded-tr-sm border border-line bg-white text-ink" : "rounded-tl-sm bg-navy text-white")}>{e.body}</div>
              </div>
            </li>
          ))}
        </ol>
        {!hasStaff && <p className="mt-6 text-center text-sm text-ink-subtle">{t("noReplies")} {t("waiting")}</p>}
        <form action={customerReply} className="card mt-8 grid gap-3 p-5" data-testid="customer-reply">
          <input type="hidden" name="id" value={c.id} />
          <input type="hidden" name="locale" value={locale} />
          <label className="label mb-0" htmlFor="body">{t("replyLabel")}</label>
          <textarea id="body" name="body" required minLength={2} maxLength={5000} rows={4} className="input py-2.5 leading-7" placeholder={t("replyPlaceholder")} />
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-ink-subtle">{t("note")}</p>
            <button className="btn-navy btn-sm">{t("send")}</button>
          </div>
        </form>
      </div>
    </div>
  );
}
