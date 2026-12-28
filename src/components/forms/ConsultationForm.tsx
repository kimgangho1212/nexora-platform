"use client";

import { useActionState, useState } from "react";
import { useTranslations } from "next-intl";
import { CheckCircle2 } from "lucide-react";
import { Link } from "@/i18n/routing";
import { submitConsultation, type ConsultState } from "@/app/actions/consultation";
import { Field } from "./Field";

const SERVICE_KEYS = ["general", "china-factory", "china-sourcing", "china-oem", "company-investigation", "business-communication", "china-trade", "factory-inspection", "business-trip", "subscription", "expo", "partnership", "matching", "custom-discovery", "company-contact", "info-correction", "info-report"] as const;
const MAX_TOTAL = 4 * 1024 * 1024;
const INVESTIGATION = ["targetCompany", "targetCompanyZh", "link", "purpose", "items", "dueDate"];
const SOURCING = ["productName", "productLink", "quantity", "targetPrice", "certification", "importCountry"];
const OEM = ["productName", "spec", "quantity", "targetPrice", "logo", "packaging", "sample", "mold", "certification"];
const TRADE = ["productName", "partner", "quantity", "amount", "currency", "tasks"];

function extraFor(service: string) {
  if (["company-investigation", "factory-inspection", "company-contact", "info-correction", "info-report"].includes(service)) return INVESTIGATION;
  if (["china-sourcing", "china-factory", "custom-discovery"].includes(service)) return SOURCING;
  if (service === "china-oem") return OEM;
  if (service === "china-trade") return TRADE;
  return [];
}

export function ConsultationForm({ defaults, quota = null, channel = "web", campaign, compact = false }: { quota?: number | null; channel?: "web" | "expo" | "qr"; campaign?: string; /** Short form for QR visitors: no service-specific extras. */ compact?: boolean; defaults: { service: string; companySlug?: string; companyName?: string; plan?: string; q?: string; name?: string; email?: string; phone?: string; company?: string } }) {
  const t = useTranslations("consult");
  const tc = useTranslations("common");
  const tv = useTranslations("validation");
  const [state, action, pending] = useActionState<ConsultState, FormData>(submitConsultation, { ok: false });
  const [service, setService] = useState(SERVICE_KEYS.includes(defaults.service as never) ? defaults.service : "general");
  const [fileError, setFileError] = useState<string | null>(null);
  const fe: Record<string, string> = { ...state.fieldErrors, ...(fileError ? { attachments: fileError } : {}) };

  if (state.ok && state.ticket) {
    return (
      <div className="card p-8 text-center" role="status">
        <CheckCircle2 className="mx-auto h-12 w-12 text-success" aria-hidden />
        <h2 className="mt-4 text-2xl font-extrabold">{t("successTitle")}</h2>
        <p className="mt-2 text-ink-muted">{t("successDesc")}</p>
        <p className="mx-auto mt-6 inline-block rounded-lg bg-navy-50 px-6 py-3 font-mono text-lg font-bold text-navy" data-testid="ticket">{t("ticket")}: {state.ticket}</p>
        {state.quotaUsed && <p className="mt-3 text-sm font-semibold text-primary" data-testid="quota-used">{t("quotaUsed")}</p>}
        <p className="mt-5 text-sm text-ink-subtle">{t("trackHint")}</p>
        <div className="mt-6 flex justify-center gap-2"><Link href="/" className="btn-outline">{tc("goHome")}</Link><Link href="/dashboard" className="btn-navy">{tc("viewDetail")}</Link></div>
      </div>
    );
  }

  const extras = compact ? [] : extraFor(service);
  const err = (k: string) => (fe[k] ? { "aria-invalid": true, "aria-describedby": `${k}-error` } : {});

  return (
    <form action={action} className="card grid gap-5 p-6 md:p-8" noValidate>
      {state.error === "rateLimited" && <p role="alert" className="rounded-lg bg-red-50 px-4 py-3 text-sm text-danger">{t("rateLimited")}</p>}
      {state.error === "noQuota" && <p role="alert" className="rounded-lg bg-red-50 px-4 py-3 text-sm text-danger">{t("noQuota")} <Link href="/checkout?type=one_off&item=extra_investigation" className="font-semibold underline">→</Link></p>}
      {defaults.companySlug && (
        <p className="rounded-lg bg-navy-50 px-4 py-3 text-sm text-navy">{t("relatedCompany")}: <strong>{defaults.companyName}</strong></p>
      )}
      <input type="hidden" name="company_slug" value={defaults.companySlug ?? ""} />
      <input type="hidden" name="channel" value={channel} />
      {campaign && <input type="hidden" name="campaign" value={campaign} />}
      {defaults.plan && <input type="hidden" name="x_plan" value={defaults.plan} />}
      {/* honeypot */}
      <div aria-hidden className="absolute -left-[9999px]"><label>Website<input name="website" tabIndex={-1} autoComplete="off" /></label></div>

      <div className="grid gap-5 md:grid-cols-2">
        <Field id="name" label={t("name")} required error={fe.name}><input id="name" name="name" className="input" autoComplete="name" defaultValue={defaults.name} required {...err("name")} /></Field>
        <Field id="company" label={t("company")}><input id="company" name="company" className="input" autoComplete="organization" defaultValue={defaults.company} /></Field>
        <Field id="phone" label={t("phone")} help={t("contactHelp")} error={fe.phone}><input id="phone" name="phone" type="tel" className="input" autoComplete="tel" defaultValue={defaults.phone} {...err("phone")} /></Field>
        <Field id="email" label={t("email")} error={fe.email}><input id="email" name="email" type="email" className="input" autoComplete="email" defaultValue={defaults.email} {...err("email")} /></Field>
      </div>
      <div className="grid gap-5 md:grid-cols-3">
        <Field id="service" label={t("service")} error={fe.service}>
          <select id="service" name="service" className="input" value={service} onChange={(e) => setService(e.target.value)}>
            {SERVICE_KEYS.map((k) => <option key={k} value={k}>{t(`services.${k}`)}</option>)}
          </select>
        </Field>
        <Field id="budget" label={t("budget")}>
          <select id="budget" name="budget" className="input" defaultValue="">
            <option value="">—</option>
            {["b1", "b2", "b3", "b4", "b5"].map((b) => <option key={b} value={t(`budgets.${b}`)}>{t(`budgets.${b}`)}</option>)}
          </select>
        </Field>
        <Field id="schedule" label={t("schedule")}>
          <select id="schedule" name="schedule" className="input" defaultValue="">
            <option value="">—</option>
            {["s1", "s2", "s3", "s4"].map((b) => <option key={b} value={t(`schedules.${b}`)}>{t(`schedules.${b}`)}</option>)}
          </select>
        </Field>
      </div>

      {extras.length > 0 && (
        <fieldset className="rounded-xl border border-line bg-surface p-5">
          <legend className="px-1 text-sm font-bold text-navy">{t("extra.title")}</legend>
          <div className="grid gap-4 md:grid-cols-2">
            {extras.map((k) => (
              <div key={k}>
                <label htmlFor={`x_${k}`} className="label">{t(`extra.${k}`)}</label>
                <input id={`x_${k}`} name={`x_${k}`} className="input" type={k === "dueDate" ? "date" : k.toLowerCase().includes("link") ? "url" : "text"} defaultValue={k === "targetCompany" ? defaults.companyName : k === "productName" ? defaults.q : undefined} />
              </div>
            ))}
          </div>
        </fieldset>
      )}

      <Field id="message" label={t("message")} error={fe.message}>
        <textarea id="message" name="message" rows={compact ? 4 : 6} className="input py-3" placeholder={t("messagePlaceholder")} defaultValue={extras.includes("productName") ? undefined : defaults.q} {...err("message")} />
      </Field>
      <Field id="attachments" label={t("attachments")} help={t("attachHelp")} error={fe.attachments}>
        <input id="attachments" name="attachments" type="file" multiple accept=".jpg,.jpeg,.png,.webp,.pdf,.docx,.xlsx,.pptx,.hwp,.hwpx" onChange={(e) => { const f = [...(e.target.files ?? [])]; setFileError(f.length > 5 ? "fileCount" : f.reduce((n, x) => n + x.size, 0) > MAX_TOTAL ? "fileSize" : null); }} className="block w-full text-sm file:mr-3 file:min-h-[40px] file:rounded-lg file:border-0 file:bg-navy-50 file:px-4 file:font-semibold file:text-navy" />
      </Field>
      {quota != null && service === "company-investigation" && (
        <label className="flex items-start gap-3 rounded-lg border border-primary/30 bg-primary-soft px-4 py-3 text-[15px]">
          <input type="checkbox" name="use_quota" className="mt-1 h-4 w-4" defaultChecked={quota > 0} disabled={quota <= 0} data-testid="use-quota" />
          <span>{t("useQuota", { n: quota })}{quota <= 0 && <span className="mt-1 block text-xs text-danger">{t("noQuota")}</span>}</span>
        </label>
      )}
      <div>
        <label className="flex items-start gap-3 text-[15px]">
          <input type="checkbox" name="privacy" className="mt-1 h-4 w-4 rounded border-line text-primary" {...err("privacy")} />
          <span>{t("privacy")}<span className="mt-1 block text-xs text-ink-subtle">{t("privacyDetail")}</span></span>
        </label>
        {fe.privacy && <p id="privacy-error" role="alert" className="field-error">{tv("agree")}</p>}
      </div>
      <button type="submit" disabled={pending || !!fileError} className="btn-navy min-h-[52px] text-base">{pending ? tc("submitting") : t("submit")}</button>
    </form>
  );
}
