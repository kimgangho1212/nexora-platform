import type { DealStage } from "./types";

/** Labels for quote and contract progress. Admin screens are Korean only. */
export const DEAL_LABEL: Record<DealStage, string> = {
  none: "해당 없음", quote_preparing: "견적 준비", quote_sent: "견적 발송", negotiating: "조건 협의", contract_review: "계약 검토", contracted: "계약 완료", lost: "종료",
};
