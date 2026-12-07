import type { NavItem } from "@/lib/types";

/** Default top menu. The live menu is stored in the data store and edited at /admin/structure. */
export const DEFAULT_NAV: NavItem[] = [
  { id: "companies", label: { ko: "기업 검색", zh: "企业搜索" }, href: "/companies", order: 1, hidden: false },
  { id: "wholesale", label: { ko: "도매업체", zh: "批发商" }, href: "/wholesale", order: 2, hidden: false },
  { id: "investigation", label: { ko: "기업 조사", zh: "企业调查" }, href: "/company-investigation", order: 3, hidden: false },
  { id: "sourcing", label: { ko: "중국 소싱", zh: "中国采购" }, href: "/china-sourcing", order: 4, hidden: false },
  { id: "oem", label: { ko: "OEM·ODM", zh: "OEM·ODM" }, href: "/china-oem", order: 5, hidden: false },
  { id: "trade", label: { ko: "무역 대행", zh: "贸易代理" }, href: "/china-trade", order: 6, hidden: false },
  { id: "subscription", label: { ko: "기업 구독", zh: "企业订阅" }, href: "/pricing", order: 7, hidden: false },
  { id: "matching", label: { ko: "비즈니스 매칭", zh: "商务对接" }, href: "/matching", order: 8, hidden: false },
  { id: "exhibitions", label: { ko: "전시회 정보", zh: "展会信息" }, href: "/exhibitions", order: 9, hidden: false },
  { id: "insights", label: { ko: "비즈니스 정보", zh: "商务资讯" }, href: "/insights", order: 10, hidden: false },
  { id: "support", label: { ko: "고객센터", zh: "客服中心" }, href: "/support", order: 11, hidden: false },
];
