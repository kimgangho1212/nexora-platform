import "server-only";
import { renderToBuffer } from "@react-pdf/renderer";
import { about, plans, servicePrices, settings } from "../repo";
import { CORE_SERVICE_SLUGS, SERVICES } from "../services";
import { PLAN_TERM_KEYS } from "../types";
import { formatKRW } from "../utils";
import { type Block, Doc, L, type Lang } from "./kit";

const today = () => new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Seoul" }).format(new Date());

/** Only registered contact details. Nothing is printed for the ones that are empty. */
function contact(lang: Lang) {
  const s = settings();
  const t = (ko: string, zh: string) => (lang === "zh" ? zh : ko);
  return ([[t("이메일", "邮箱"), s.email], [t("전화", "电话"), s.phone], [t("위챗", "微信"), s.wechatId], [t("주소", "地址"), s.address]] as const).filter(([, v]) => v).map(([k, v]) => `${k}  ${v}`);
}

export function brochure(lang: Lang) {
  const l = L(lang);
  const t = (ko: string, zh: string) => (lang === "zh" ? zh : ko);
  const a = about();
  const blocks: Block[] = [
    { h: t("회사 소개", "公司介绍") }, { p: l(settings().companyIntro) },
    { h: t("설립 목적", "成立目的") }, { p: l(a.purpose) },
    { h: t("에이전시 역할", "代理机构的角色") }, { p: l(a.role) },
    { h: t("핵심 가치", "核心价值") }, { kv: a.values.map((v) => [l(v.title), l(v.desc)]) },
    { h: t("회사 경쟁력", "公司优势") }, { kv: a.strengths.map((v) => [l(v.title), l(v.desc)]) },
    { h: t("핵심 서비스", "核心服务") },
    { kv: CORE_SERVICE_SLUGS.map((slug) => SERVICES.find((x) => x.slug === slug)!).map((x) => [l(x.cardTitle), l(x.cardDesc)]) },
    { h: t("사업 비전", "事业愿景") }, { p: l(a.vision) },
  ];
  if (a.ceo.name) {
    blocks.push({ h: t("대표자", "负责人") }, { p: [l(a.ceo.name), a.ceo.title && l(a.ceo.title)].filter(Boolean).join(" · ") });
    if (a.ceo.message) blocks.push({ p: l(a.ceo.message) });
    const career = a.ceo.career[lang].length ? a.ceo.career[lang] : a.ceo.career.ko;
    if (career.length) blocks.push({ list: career });
  }
  if (a.network.length) blocks.push({ h: t("협력 네트워크", "合作网络") }, { kv: a.network.map((n) => [l(n.region), [l(n.role), n.desc && l(n.desc)].filter(Boolean).join(" · ")]) });
  return <Doc lang={lang} tag={t("회사소개서", "公司介绍")} title={t("기업을 찾고, 거래를 연결하고,\n비즈니스를 관리합니다.", "寻找企业，连接交易，\n管理业务。")} subtitle={t("한·중 B2B 비즈니스 전문 에이전시 & 플랫폼\nYour Business Partner in China", "韩中B2B商务专业代理机构与平台\nYour Business Partner in China")} date={today()} contact={contact(lang)} blocks={blocks} />;
}

export function priceList(lang: Lang) {
  const l = L(lang);
  const t = (ko: string, zh: string) => (lang === "zh" ? zh : ko);
  const quote = t("별도 견적", "另行报价");
  const tbd = t("협의 후 확정", "协商后确定");
  const paid = plans().filter((p) => p.code !== "FREE");
  const term = { scope: t("업무 범위", "业务范围"), support: t("지원 시간", "支持时间"), extra: t("별도 비용", "额外费用"), overage: t("초과 업무", "超额业务") };
  const blocks: Block[] = [
    { h: t("건별 이용요금", "单次服务费用") },
    { table: { widths: [2.2, 1.4, 3], head: [t("서비스", "服务"), t("요금", "费用"), t("안내", "说明")], rows: servicePrices().map((p) => [l(p.name), p.price == null ? quote : `${formatKRW(p.price, lang)}${p.from ? t("부터", " 起") : ""}`, p.note ? l(p.note) : ""]) } },
    { h: t("월간 구독 서비스", "月度订阅服务") },
    { table: { head: ["", ...paid.map((p) => p.code)], widths: [1.2, ...paid.map(() => 1.6)], rows: [
      [t("월 요금", "月费"), ...paid.map((p) => formatKRW(p.price, lang))],
      [t("부가세", "增值税"), ...paid.map((p) => (p.vatIncluded ? t("포함", "已含") : t("별도", "另计")))],
      [t("기본 조사", "基础调查"), ...paid.map((p) => (lang === "zh" ? `每月${p.monthlyInvestigations}次` : `월 ${p.monthlyInvestigations}회`))],
      ...PLAN_TERM_KEYS.map((k) => [term[k], ...paid.map((p) => { const v = p.terms?.[k]; return v ? l(v) : tbd; })]),
    ] } },
    { note: t("모든 금액은 별도 표시가 없으면 부가세 별도입니다. ‘부터’로 표시한 금액은 시작 가격이며 품목, 지역, 일정에 따라 상담 후 최종 견적을 드립니다. 이 단가표는 발행일 기준이며 최신 요금은 홈페이지에서 확인해 주세요.", "除另有标注外，所有金额均不含增值税。标注“起”的金额为起始价格，最终报价将根据产品、地区与日程在咨询后确定。本价目表以发行日为准，最新价格请查看网站。") },
  ];
  return <Doc lang={lang} tag="Price List" title={t("서비스 단가표", "服务价目表")} subtitle={t("한·중 B2B 비즈니스 전문 에이전시 & 플랫폼", "韩中B2B商务专业代理机构与平台")} date={`${t("발행일", "发行日")} ${today()}`} contact={contact(lang)} blocks={blocks} />;
}

export const DOCS = { brochure, "price-list": priceList } as const;
export type DocKey = keyof typeof DOCS;
export const renderDoc = (key: DocKey, lang: Lang) => renderToBuffer(DOCS[key](lang));
