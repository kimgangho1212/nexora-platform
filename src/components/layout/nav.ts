import type { NavItem } from "@/lib/types";

/** Default top menu. The live menu is stored in the data store and edited at /admin/structure. */
export const DEFAULT_NAV: NavItem[] = [
  { id: "factories", label: { ko: "생산공장", zh: "生产工厂" }, href: "/companies", order: 1, hidden: false, dropdown: true },
  { id: "wholesale", label: { ko: "도매업체", zh: "批发商" }, href: "/wholesale", order: 2, hidden: false, dropdown: true },
  { id: "logistics", label: { ko: "물류/유통업체", zh: "物流/分销企业" }, href: "/companies?category=logistics", order: 3, hidden: false },
  { id: "exhibitions", label: { ko: "전시회 정보", zh: "展会信息" }, href: "/exhibitions", order: 4, hidden: false },
  { id: "used-cars", label: { ko: "중고차", zh: "二手车" }, href: "/companies?category=used-cars", order: 5, hidden: false },
  { id: "education", label: { ko: "교육회사", zh: "教育企业" }, href: "/companies?category=education", order: 6, hidden: false },
  { id: "support", label: { ko: "고객센터", zh: "客服中心" }, href: "/support", order: 7, hidden: false },
];
