import { Inbox } from "lucide-react";
import { InboxList, readInboxParams } from "@/components/inbox/InboxList";
import { ready } from "@/lib/demo/store";

export default async function InboxPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await ready();
  const { filter, q, qs } = readInboxParams(await searchParams);
  return (
    <div className="grid min-h-0 flex-1 lg:grid-cols-[400px_1fr]">
      <div className="min-h-0 border-r border-line lg:h-[calc(100vh-3.5rem)] lg:overflow-hidden [&>div]:h-full">
        <InboxList filter={filter} q={q} qs={qs} />
      </div>
      <div className="hidden items-center justify-center p-10 text-center lg:flex">
        <div>
          <Inbox className="mx-auto h-10 w-10 text-gold" aria-hidden />
          <p className="mt-3 font-bold text-navy">왼쪽에서 문의를 선택하세요</p>
          <p className="mt-1 text-sm text-ink-subtle">대화를 읽고 바로 답장할 수 있어요. 답장은 고객 마이페이지에 표시됩니다.</p>
        </div>
      </div>
    </div>
  );
}
