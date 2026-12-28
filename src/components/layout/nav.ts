import type { NavItem } from "@/lib/types";

const L = (ko: string, zh: string) => ({ ko, zh });

/** Default top menu. The live menu is stored in the data store and edited at /admin/structure. */
export const DEFAULT_NAV: NavItem[] = [
  {
    id: "about", label: L("회사소개", "公司介绍"), href: "/about", order: 1, hidden: false,
    children: [
      { id: "about-nexora", label: L("NEXORA 소개", "NEXORA介绍"), href: "/about" },
      { id: "about-ceo", label: L("대표자 소개", "负责人介绍"), href: "/about/ceo" },
      { id: "about-vision", label: L("사업 비전", "事业愿景"), href: "/about/vision" },
      { id: "about-strengths", label: L("회사 경쟁력", "公司优势"), href: "/about/strengths" },
      { id: "about-network", label: L("협력 네트워크", "合作网络"), href: "/about/network" },
    ],
  },
  {
    id: "companies", label: L("중국 기업 검색", "中国企业搜索"), href: "/companies", order: 2, hidden: false, dropdown: true,
    children: [
      { id: "co-factories", label: L("생산공장", "生产工厂"), href: "/companies" },
      { id: "co-wholesale", label: L("도매업체", "批发商"), href: "/wholesale" },
      { id: "co-logistics", label: L("물류·유통업체", "物流·分销企业"), href: "/companies?category=logistics" },
      { id: "co-industries", label: L("산업별 기업 검색", "按行业搜索"), href: "/industries" },
      { id: "co-used-cars", label: L("중고차", "二手车"), href: "/companies?category=used-cars" },
      { id: "co-education", label: L("교육회사", "教育企业"), href: "/companies?category=education" },
      { id: "co-other", label: L("기타 기업", "其他企业"), href: "/companies?category=other" },
    ],
  },
  {
    id: "services", label: L("비즈니스 서비스", "商务服务"), href: "/services", order: 3, hidden: false,
    children: [
      { id: "sv-factory", label: L("중국 기업 및 공장 발굴", "中国企业及工厂开发"), href: "/china-factory" },
      { id: "sv-sourcing", label: L("중국 제품 소싱", "中国产品采购"), href: "/china-sourcing" },
      { id: "sv-oem", label: L("OEM·ODM 제작", "OEM·ODM定制"), href: "/china-oem" },
      { id: "sv-investigation", label: L("중국 기업 조사", "中国企业调查"), href: "/company-investigation" },
      { id: "sv-communication", label: L("비즈니스 커뮤니케이션", "商务沟通代理"), href: "/business-communication" },
      { id: "sv-trade", label: L("무역·수입 지원", "贸易·进口支持"), href: "/china-trade" },
      { id: "sv-inspection", label: L("공장 실사 및 검품", "验厂与验货"), href: "/factory-inspection" },
      { id: "sv-trip", label: L("중국 출장 및 미팅 지원", "中国出差及会谈支持"), href: "/business-trip" },
    ],
  },
  {
    id: "pricing", label: L("이용요금", "服务费用"), href: "/pricing", order: 4, hidden: false,
    children: [
      { id: "pr-one-off", label: L("건별 이용요금", "单项服务费用"), href: "/pricing#one-off" },
      { id: "pr-monthly", label: L("월간 구독 서비스", "月度订阅服务"), href: "/pricing#monthly" },
      { id: "pr-yearly", label: L("연간 구독 서비스", "年度订阅服务"), href: "/pricing#yearly" },
      { id: "pr-custom", label: L("맞춤형 견적", "定制报价"), href: "/pricing#custom" },
    ],
  },
  {
    id: "info", label: L("전시회·산업정보", "展会·行业信息"), href: "/exhibitions", order: 5, hidden: false,
    children: [
      { id: "in-kr", label: L("한국 박람회 정보", "韩国展会信息"), href: "/exhibitions?country=KR" },
      { id: "in-cn", label: L("중국 박람회 정보", "中国展会信息"), href: "/exhibitions?country=CN" },
      { id: "in-trends", label: L("중국 산업동향", "中国行业动态"), href: "/insights?category=market-trends" },
      { id: "in-import", label: L("무역 및 수입 가이드", "贸易及进口指南"), href: "/insights?category=trade-guide" },
      { id: "in-oem", label: L("OEM·ODM 가이드", "OEM·ODM指南"), href: "/insights?category=oem-odm" },
    ],
  },
  {
    id: "support", label: L("고객센터", "客服中心"), href: "/support", order: 6, hidden: false,
    children: [
      { id: "su-notices", label: L("공지사항", "公告"), href: "/notices" },
      { id: "su-faq", label: L("자주 묻는 질문", "常见问题"), href: "/support" },
      { id: "su-consult", label: L("상담 신청", "申请咨询"), href: "/consultation" },
      { id: "su-partner", label: L("제휴 문의", "合作咨询"), href: "/consultation?service=partnership" },
    ],
  },
];

export const cloneNav = (): NavItem[] => DEFAULT_NAV.map((n) => ({ ...n, label: { ...n.label }, children: n.children?.map((c) => ({ ...c, label: { ...c.label } })) }));
