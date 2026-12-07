"use client";

import { useActionState, useState } from "react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/routing";
import { loginAction, signupAction, resetPasswordAction, type FormState } from "@/app/actions/auth";
import type { Category } from "@/lib/types";
import { Field } from "./Field";

export function LoginForm({ next, demo }: { next?: string; demo: { admin: string; customer: string; password: string } | null }) {
  const t = useTranslations("auth");
  const tc = useTranslations("common");
  const [state, action, pending] = useActionState<FormState, FormData>(loginAction, { ok: false });
  return (
    <form action={action} className="grid gap-5">
      {state.error && <p role="alert" className="rounded-lg bg-red-50 px-4 py-3 text-sm text-danger">{state.error === "invalid" ? t("invalid") : tc("error")}</p>}
      <input type="hidden" name="next" value={next ?? ""} />
      <Field id="email" label={t("email")} required><input id="email" name="email" type="email" autoComplete="email" className="input" required /></Field>
      <Field id="password" label={t("password")} required><input id="password" name="password" type="password" autoComplete="current-password" className="input" required /></Field>
      <button className="btn-navy min-h-[52px]" disabled={pending}>{pending ? tc("loading") : t("loginBtn")}</button>
      <div className="flex justify-between text-sm">
        <Link href="/reset-password" className="text-ink-muted hover:text-primary">{t("forgot")}</Link>
        <Link href="/signup" className="font-semibold text-primary">{t("noAccount")}</Link>
      </div>
      {demo && (
        <div className="rounded-lg border border-gold/40 bg-gold-soft p-4 text-sm text-gold-dark">
          <p className="mb-1 font-bold">{t("demoAccounts")} (DEMO)</p>
          <p>Admin: <code>{demo.admin}</code></p>
          <p>Customer: <code>{demo.customer}</code></p>
          <p>Password: <code>{demo.password}</code></p>
        </div>
      )}
    </form>
  );
}

export function SignupForm({ categories }: { categories: Category[] }) {
  const t = useTranslations("auth");
  const tc = useTranslations("common");
  const tv = useTranslations("validation");
  const [state, action, pending] = useActionState<FormState, FormData>(signupAction, { ok: false });
  const [role, setRole] = useState(state.data?.role ?? "individual");
  const fe = state.fieldErrors ?? {};
  const d = state.data ?? {};
  const isCompany = role === "kr_company" || role === "cn_company";
  const err = (k: string) => (fe[k] ? tv(fe[k], { min: 8, max: 100 }) : undefined);
  return (
    <form action={action} className="grid gap-5" noValidate>
      {state.error && <p role="alert" className="rounded-lg bg-red-50 px-4 py-3 text-sm text-danger">{state.error === "emailTaken" ? t("emailTaken") : tc("error")}</p>}
      <fieldset>
        <legend className="label">{t("role")} <span className="text-danger">*</span></legend>
        <div className="grid grid-cols-2 gap-2">
          {(["individual", "kr_company", "cn_company", "expert"] as const).map((r) => (
            <label key={r} className={`flex min-h-[48px] cursor-pointer items-center gap-2 rounded-lg border px-3 text-sm font-semibold ${role === r ? "border-navy bg-navy-50 text-navy" : "border-line"}`}>
              <input type="radio" name="role" value={r} checked={role === r} onChange={() => setRole(r)} className="text-primary" />{t(`roles.${r}`)}
            </label>
          ))}
        </div>
        {role !== "individual" && <p className="mt-2 text-xs text-ink-subtle">{t("pendingApproval")}</p>}
      </fieldset>
      <div className="grid gap-5 md:grid-cols-2">
        <Field id="email" label={t("email")} required error={fe.email}><input id="email" name="email" type="email" autoComplete="email" className="input" defaultValue={d.email} /></Field>
        <Field id="name" label={t("name")} required error={fe.name}><input id="name" name="name" autoComplete="name" className="input" defaultValue={d.name} /></Field>
        <div>
          <Field id="password" label={t("password")} required><input id="password" name="password" type="password" autoComplete="new-password" className="input" /></Field>
          {fe.password && <p role="alert" className="field-error">{err("password")}</p>}
        </div>
        <div>
          <Field id="passwordConfirm" label={t("passwordConfirm")} required><input id="passwordConfirm" name="passwordConfirm" type="password" autoComplete="new-password" className="input" /></Field>
          {fe.passwordConfirm && <p role="alert" className="field-error">{err("passwordConfirm")}</p>}
        </div>
        <Field id="phone" label={t("phone")} required error={fe.phone}><input id="phone" name="phone" type="tel" autoComplete="tel" className="input" defaultValue={d.phone} /></Field>
        <Field id="country" label={t("country")} required>
          <select id="country" name="country" className="input" defaultValue={d.country ?? "KR"}>
            {(["KR", "CN", "OTHER"] as const).map((c) => <option key={c} value={c}>{t(`countries.${c}`)}</option>)}
          </select>
        </Field>
        <div>
          <Field id="companyName" label={t("companyName")} required={isCompany}><input id="companyName" name="companyName" autoComplete="organization" className="input" defaultValue={d.companyName} /></Field>
          {fe.companyName && <p role="alert" className="field-error">{err("companyName")}</p>}
        </div>
        <Field id="industry" label={t("industry")}>
          <select id="industry" name="industry" className="input" defaultValue={d.industry ?? ""}>
            <option value="">—</option>
            {categories.map((c) => <option key={c.slug} value={c.slug}>{c.name.ko} / {c.name.zh}</option>)}
          </select>
        </Field>
        {isCompany && (
          <Field id="bizRegNo" label={t("bizRegNo")} help={t("bizRegNoHelp")}><input id="bizRegNo" name="bizRegNo" className="input" defaultValue={d.bizRegNo} /></Field>
        )}
      </div>
      <div className="grid gap-2 rounded-lg bg-surface p-4 text-[15px]">
        <div className="flex items-center gap-3"><label className="flex flex-1 items-center gap-3"><input type="checkbox" name="agreeTerms" className="h-4 w-4 rounded text-primary" /><span>{t("agreeTerms")}</span></label><Link href="/terms" target="_blank" className="text-xs text-ink-subtle underline">{tc("viewDetail")}</Link></div>
        {fe.agreeTerms && <p role="alert" className="field-error">{tv("agree")}</p>}
        <div className="flex items-center gap-3"><label className="flex flex-1 items-center gap-3"><input type="checkbox" name="agreePrivacy" className="h-4 w-4 rounded text-primary" /><span>{t("agreePrivacy")}</span></label><Link href="/privacy" target="_blank" className="text-xs text-ink-subtle underline">{tc("viewDetail")}</Link></div>
        {fe.agreePrivacy && <p role="alert" className="field-error">{tv("agree")}</p>}
      </div>
      <p className="text-xs text-ink-subtle">{t("verifyNotice")}</p>
      <button className="btn-navy min-h-[52px]" disabled={pending}>{pending ? tc("submitting") : t("signupBtn")}</button>
      <p className="text-center text-sm">{t("haveAccount")} <Link href="/login" className="font-semibold text-primary">{t("loginBtn")}</Link></p>
    </form>
  );
}

export function ResetForm({ demo }: { demo: boolean }) {
  const t = useTranslations("auth");
  const [state, action, pending] = useActionState<FormState, FormData>(resetPasswordAction, { ok: false });
  if (state.ok) return <p role="status" className="rounded-lg bg-emerald-50 p-4 text-sm text-success">{t("resetSent")}{demo && <><br />{t("resetDemo")}</>}</p>;
  return (
    <form action={action} className="grid gap-5">
      <Field id="email" label={t("email")} required error={state.fieldErrors?.email}><input id="email" name="email" type="email" className="input" /></Field>
      <button className="btn-navy" disabled={pending}>{t("resetBtn")}</button>
    </form>
  );
}
