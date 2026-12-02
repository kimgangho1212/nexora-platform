"use client";

import { useActionState, useState } from "react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/routing";
import { startCheckout, type CheckoutState } from "@/app/actions/payment";
import { Field } from "@/components/forms/Field";

export function CheckoutForm({ type, item, plan, cycle, needsRequest }: { type: "one_off" | "subscription"; item?: string; plan?: string; cycle?: string; needsRequest: boolean }) {
  const t = useTranslations("checkout");
  const tv = useTranslations("validation");
  const [state, action, pending] = useActionState<CheckoutState, FormData>(startCheckout, { ok: false });
  const fe = state.fieldErrors ?? {};
  // Controlled so values survive a failed submit (React resets uncontrolled form fields after an action).
  const [request, setRequest] = useState("");
  const [agree, setAgree] = useState(false);
  return (
    <form action={action} className="grid gap-5" noValidate>
      {state.error && <p role="alert" className="rounded-lg bg-red-50 px-4 py-3 text-sm text-danger">{t(state.error as "invalidItem")}</p>}
      <input type="hidden" name="type" value={type} />
      {item && <input type="hidden" name="item" value={item} />}
      {plan && <input type="hidden" name="plan" value={plan} />}
      {cycle && <input type="hidden" name="cycle" value={cycle} />}
      {needsRequest && (
        <Field id="request" label={t("request")} required error={fe.request} help={t("requestHelp")}>
          <textarea id="request" name="request" value={request} onChange={(e) => setRequest(e.target.value)} rows={4} className="input py-3" maxLength={2000} aria-invalid={!!fe.request} aria-describedby={fe.request ? "request-error" : "request-help"} />
        </Field>
      )}
      <div>
        <label className="flex items-start gap-3 text-[15px]">
          <input type="checkbox" name="agree" checked={agree} onChange={(e) => setAgree(e.target.checked)} className="mt-1 h-5 w-5 accent-[#2459A6]" aria-invalid={!!fe.agree} aria-describedby={fe.agree ? "agree-error" : undefined} />
          <span>{t("agree")}</span>
        </label>
        <p className="mt-1 pl-8 text-sm"><Link href="/terms" className="text-primary underline">{t("terms")}</Link> · <Link href="/refund" className="text-primary underline">{t("refund")}</Link></p>
        {fe.agree && <p id="agree-error" role="alert" className="field-error pl-8">{tv("agree")}</p>}
      </div>
      <button type="submit" className="btn-navy w-full" disabled={pending} data-testid="checkout-submit">{pending ? t("processing") : t("pay")}</button>
    </form>
  );
}
