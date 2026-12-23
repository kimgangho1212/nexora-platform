"use client";

import { useRef, useState } from "react";
import { useFormStatus } from "react-dom";
import { Send } from "lucide-react";

const TEMPLATES = [
  { label: "접수 확인", text: "안녕하세요, NEXORA입니다.\n문의 주신 내용 잘 받았습니다. 내용을 검토한 뒤 다시 안내드리겠습니다." },
  { label: "자료 요청", text: "검토를 위해 아래 자료를 추가로 보내주시면 감사하겠습니다.\n- 제품 사진 또는 사양서\n- 희망 수량과 단가\n- 희망 납기" },
  { label: "견적 안내", text: "요청하신 내용으로 견적을 준비하고 있습니다. 준비되는 대로 마이페이지의 결제 요청으로 보내드리겠습니다." },
];

function SendButton() {
  const { pending } = useFormStatus();
  return (
    <button className="btn-navy btn-sm gap-1.5" disabled={pending} data-testid="reply-send">
      <Send className="h-4 w-4" aria-hidden />{pending ? "보내는 중…" : "답장 보내기"}
    </button>
  );
}

export function ReplyBox({ action, hidden, statuses, current }: {
  action: (fd: FormData) => void | Promise<void>;
  hidden: Record<string, string>;
  statuses: { value: string; label: string }[];
  current: string;
}) {
  const [text, setText] = useState("");
  const ref = useRef<HTMLTextAreaElement>(null);
  const formRef = useRef<HTMLFormElement>(null);
  return (
    <form ref={formRef} action={action} className="grid gap-2 rounded-xl border border-line bg-white p-3 shadow-card" data-testid="reply-box"
      onSubmit={() => setTimeout(() => setText(""), 0)}>
      {Object.entries(hidden).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="text-xs font-semibold text-ink-subtle">자주 쓰는 문구</span>
        {TEMPLATES.map((t) => (
          <button key={t.label} type="button" className="rounded-full border border-line px-2.5 py-1 text-xs font-semibold text-ink-muted hover:border-gold hover:text-gold-dark"
            onClick={() => { setText((s) => (s ? s + "\n\n" : "") + t.text); ref.current?.focus(); }}>{t.label}</button>
        ))}
      </div>
      <label className="sr-only" htmlFor="reply-body">답장 내용</label>
      <textarea id="reply-body" ref={ref} name="body" required rows={3} value={text} onChange={(e) => setText(e.target.value)} maxLength={5000}
        placeholder="고객에게 보낼 답장을 쓰세요. (Ctrl+Enter로 보내기)" className="input resize-y py-2.5 text-[15px] leading-7"
        onKeyDown={(e) => { if (e.key === "Enter" && (e.ctrlKey || e.metaKey) && text.trim()) formRef.current?.requestSubmit(); }} />
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label className="flex items-center gap-2 text-xs text-ink-muted">
          <span className="font-semibold">보낸 뒤 진행 상태</span>
          <select name="status" defaultValue={current} className="input min-h-[36px] w-auto py-0 text-sm">
            {statuses.map((s) => <option key={s.value} value={s.value}>{s.value === current ? `${s.label} (그대로)` : s.label}</option>)}
          </select>
        </label>
        <SendButton />
      </div>
    </form>
  );
}
