import type { Expert, Faq, Plan, Post, ServicePrice } from "../types";

export const FAQS: Faq[] = [
  { id: "f1", group: "general", order: 1, q: { ko: "중국 거래처를 어떻게 찾나요?", zh: "如何寻找中国合作伙伴？" }, a: { ko: "기업 검색에서 업종·지역·품목으로 직접 찾아보실 수 있고, 원하는 조건을 상담으로 남겨주시면 NEXORA가 후보 기업을 조사해 비교 자료로 정리해 드립니다.", zh: "您可以在企业搜索中按行业、地区、产品直接查找；也可以通过咨询留下需求，NEXORA将调查候选企业并整理成对比资料。" } },
  { id: "f2", group: "oem", order: 2, q: { ko: "소량 OEM 생산도 가능한가요?", zh: "可以小批量OEM生产吗？" }, a: { ko: "품목과 공정에 따라 다릅니다. 금형이 필요 없는 품목은 수백 개 단위도 협의되는 경우가 있으며, 요청 수량에 맞는 제조업체를 우선 찾아 MOQ 협의를 지원합니다.", zh: "取决于产品和工艺。无需开模的产品有时可协商数百件起订，我们会优先寻找适合您数量的工厂并协助协商起订量。" } },
  { id: "f3", group: "verification", order: 3, q: { ko: "중국 기업의 신뢰도는 어떻게 확인하나요?", zh: "如何确认中国企业的可信度？" }, a: { ko: "공개된 등록 정보 확인, 서류 대조, 필요 시 현지 공장 실사로 확인합니다. NEXORA는 확인한 항목과 확인일, 출처를 함께 표시하고, 확인하지 않은 정보는 '확인 필요'로 표시합니다.", zh: "通过核对公开登记信息、比对资料，必要时进行实地验厂。NEXORA会同时标注已确认项目、确认日期和来源，未确认的信息标为“待确认”。" } },
  { id: "f4", group: "pricing", order: 4, q: { ko: "제품 소싱 비용은 얼마인가요?", zh: "产品采购服务费用是多少？" }, a: { ko: "공급업체 발굴은 199,000원부터, 3~5곳 비교는 299,000원부터 시작합니다. 샘플비·물류비 등 실비는 사전 견적과 승인 후 별도로 청구됩니다.", zh: "供应商开发199,000韩元起，3~5家对比299,000韩元起。样品费、物流费等实际费用需事先报价并经您确认后另行收取。" } },
  { id: "f5", group: "trade", order: 5, q: { ko: "중국 수입 및 통관 업무도 지원하나요?", zh: "是否支持中国进口及清关业务？" }, a: { ko: "구매·수입 대행과 업체 연락은 직접 지원하며, 통관·관세 업무처럼 자격이 필요한 업무는 자격을 갖춘 관세사 등 외부 전문업체와 연계해 드립니다.", zh: "采购、进口代理及企业联络由我们直接支持；报关、关税等需资质的业务，将对接具备资质的报关行等外部专业机构。" } },
  { id: "f6", group: "general", order: 6, q: { ko: "상담은 무료인가요?", zh: "咨询是免费的吗？" }, a: { ko: "초기 상담은 무료입니다. 요구사항을 확인한 뒤 업무 범위와 견적을 안내드리고, 승인하신 경우에만 유료 업무가 시작됩니다.", zh: "初次咨询免费。确认需求后我们会说明工作范围和报价，只有在您确认后才开始付费服务。" } },
  { id: "f7", group: "general", order: 7, q: { ko: "비회원도 상담을 신청할 수 있나요?", zh: "非会员可以申请咨询吗？" }, a: { ko: "네. 비회원도 상담 신청이 가능하며 접수번호가 발급됩니다. 진행 상황을 마이페이지에서 보시려면 같은 이메일로 회원가입해 주세요.", zh: "可以。非会员也能申请咨询并获得受理编号。若想在个人中心查看进度，请使用相同邮箱注册。" } },
  { id: "f8", group: "verification", order: 8, q: { ko: "기업의 '검증 상태'는 무엇을 의미하나요?", zh: "企业的“验证状态”代表什么？" }, a: { ko: "미검증, 기본 정보 확인, 상세 조사 완료, 현장 실사 완료의 네 단계로 표시합니다. NEXORA 담당자가 실제로 확인한 단계까지만 표시하며, 확인일은 기업 상세 페이지에서 볼 수 있습니다. 거래 결과를 보증하는 표시는 아닙니다.", zh: "分为未验证、基本信息已核实、详细调查完成、实地验厂完成四个阶段，仅显示NEXORA工作人员实际核实到的阶段，核实日期可在企业详情页查看。该标识不代表对交易结果的担保。" } },
  { id: "f9", group: "oem", order: 9, q: { ko: "OEM과 ODM은 어떻게 다른가요?", zh: "OEM和ODM有什么区别？" }, a: { ko: "OEM은 고객이 제공한 설계·사양대로 생산하는 방식이고, ODM은 제조업체가 보유한 설계나 개발 역량을 활용해 고객 브랜드로 생산하는 방식입니다.", zh: "OEM是按客户提供的设计和规格生产；ODM是利用工厂已有设计或研发能力，以客户品牌生产。" } },
  { id: "f10", group: "pricing", order: 10, q: { ko: "구독 서비스는 언제든 해지할 수 있나요?", zh: "订阅服务可以随时取消吗？" }, a: { ko: "마이페이지에서 언제든 해지 신청이 가능하며, 해지 시 다음 결제일부터 청구되지 않습니다. 세부 기준은 환불정책을 확인해 주세요.", zh: "可随时在个人中心申请取消，取消后自下一个扣费日起不再收费。具体标准请查看退款政策。" } },
  { id: "f11", group: "pricing", order: 11, q: { ko: "구독에 포함되지 않는 비용은 무엇인가요?", zh: "订阅不包含哪些费用？" }, a: { ko: "공장 방문비, 샘플비, 물류비, 외부 조사 기관 비용 등 실비는 구독에 포함되지 않으며 사전 견적과 고객 승인 후 청구됩니다.", zh: "验厂差旅费、样品费、物流费、外部调查机构费用等实际费用不含在订阅内，需事先报价并经您确认后收取。" } },
  { id: "f12", group: "sourcing", order: 12, q: { ko: "1688 제품도 소싱해 주나요?", zh: "可以代采1688的产品吗？" }, a: { ko: "네. 1688 등 중국 도매 플랫폼의 제품 링크를 주시면 판매자 확인, 가격 협의, 샘플 구매를 지원합니다.", zh: "可以。提供1688等中国批发平台的产品链接后，我们可协助核实卖家、议价和样品采购。" } },
  { id: "f13", group: "sourcing", order: 13, q: { ko: "결과는 어떤 형태로 받나요?", zh: "结果以什么形式提供？" }, a: { ko: "공급업체 후보, 가격, MOQ, 샘플 비용, 생산 기간, 확인 필요 사항을 정리한 비교표와 보고서(PDF)를 마이페이지에서 받으실 수 있습니다.", zh: "您可在个人中心获取整理了候选供应商、价格、起订量、样品费、生产周期及待确认事项的对比表和报告（PDF）。" } },
  { id: "f14", group: "general", order: 14, q: { ko: "중국 기업도 회원가입할 수 있나요?", zh: "中国企业也可以注册吗？" }, a: { ko: "네. 중국 기업 회원으로 가입해 기업 정보와 서류를 등록할 수 있으며, 관리자 확인 후 기업 정보가 공개됩니다.", zh: "可以。以中国企业会员注册后可登记企业信息和资料，经管理员审核后公开。" } },
  { id: "f15", group: "general", order: 15, q: { ko: "개인정보는 어떻게 보호되나요?", zh: "个人信息如何保护？" }, a: { ko: "필요한 최소 정보만 수집하며, 상담 첨부파일과 보고서는 비공개 저장소에 보관하고 권한이 확인된 사용자에게만 기간 제한 링크로 제공합니다.", zh: "我们仅收集必要的最少信息。咨询附件和报告存放于非公开存储，仅向经权限验证的用户提供限时下载链接。" } },
];

export const PLANS: Plan[] = [
  { code: "FREE", price: 0, monthlyInvestigations: 0, isPublic: true, discountRate: 0, vatIncluded: false, features: [
    { ko: "기본 기업 검색", zh: "基础企业搜索" }, { ko: "공개 기업 정보 열람", zh: "查看公开企业信息" },
    { ko: "관심 기업 저장", zh: "收藏关注企业" }, { ko: "무료 초기 상담", zh: "免费初次咨询" } ] },
  { code: "STARTER", price: 99000, monthlyInvestigations: 2, isPublic: true, discountRate: 0, vatIncluded: false, features: [
    { ko: "월 2건 기본 기업 조사", zh: "每月2次企业基础调查" }, { ko: "무역 정보 제공", zh: "贸易资讯" }, { ko: "온라인 상담", zh: "在线咨询" } ] },
  { code: "BUSINESS", price: 299000, monthlyInvestigations: 5, isPublic: true, discountRate: 0, vatIncluded: false, features: [
    { ko: "월 5건 기본 기업 조사", zh: "每月5次企业基础调查" }, { ko: "제품 소싱 지원", zh: "产品采购支持" },
    { ko: "공급업체 견적 비교", zh: "供应商报价对比" }, { ko: "우선 상담", zh: "优先咨询" } ] },
  { code: "ENTERPRISE", price: 699000, monthlyInvestigations: 10, isPublic: true, discountRate: 0, vatIncluded: false, features: [
    { ko: "월 10건 기본 기업 조사", zh: "每月10次企业基础调查" }, { ko: "전담 매니저", zh: "专属经理" },
    { ko: "중국 업체 연락 지원", zh: "中国企业联络支持" }, { ko: "월간 업무 보고서", zh: "月度工作报告" } ] },
];

/** Default price list. The live one is stored and edited by the owner at /admin/pricing. */
export const DEFAULT_SERVICE_PRICES: ServicePrice[] = [
  { key: "basic_investigation", name: { ko: "기업 기본 정보 조사", zh: "企业基础信息调查" }, price: 49000, from: true, note: null, service: "company-investigation", buyable: true, order: 10 },
  { key: "detail_investigation", name: { ko: "기업 상세 조사", zh: "企业详细调查" }, price: 149000, from: true, note: null, service: "company-investigation", buyable: true, order: 20 },
  { key: "supplier_discovery", name: { ko: "공급업체 발굴", zh: "供应商开发" }, price: 199000, from: true, note: null, service: "china-sourcing", buyable: true, order: 30 },
  { key: "supplier_compare", name: { ko: "공급업체 3~5곳 비교", zh: "3~5家供应商对比" }, price: 299000, from: true, note: null, service: "china-sourcing", buyable: true, order: 40 },
  { key: "oem_discovery", name: { ko: "OEM·ODM 제조업체 발굴", zh: "OEM·ODM工厂开发" }, price: 399000, from: true, note: null, service: "china-oem", buyable: true, order: 50 },
  { key: "market_report", name: { ko: "중국 시장조사 보고서", zh: "中国市场调研报告" }, price: 499000, from: true, note: null, service: "general", buyable: true, order: 60 },
  { key: "half_day_interpreting", name: { ko: "반일 수행통역", zh: "半天陪同翻译" }, price: 250000, from: false, note: null, service: "business-communication", buyable: false, order: 70 },
  { key: "full_day_interpreting", name: { ko: "전일 수행통역", zh: "全天陪同翻译" }, price: 400000, from: false, note: null, service: "business-communication", buyable: false, order: 80 },
  { key: "doc_translation", name: { ko: "계약서 및 기업 문서 번역", zh: "合同及企业文件翻译" }, price: null, from: true, note: null, service: "business-communication", buyable: false, order: 90 },
  { key: "trip_escort", name: { ko: "중국 출장 동행", zh: "中国出差陪同" }, price: null, from: true, note: null, service: "business-trip", buyable: false, order: 100 },
  { key: "factory_audit", name: { ko: "공장 실사 및 검품", zh: "验厂与验货" }, price: null, from: true, note: null, service: "factory-inspection", buyable: false, order: 110 },
  { key: "trade_agency", name: { ko: "무역·수입 업무 지원", zh: "贸易及进口支持" }, price: null, from: true, note: null, service: "china-trade", buyable: false, order: 120 },
];

const POST_SEED: [string, string, string, string, Post["status"]][] = [
  ["how-to-find-china-factory", "sourcing", "중국 공장 찾는 방법", "如何寻找中国工厂", "published"],
  ["choose-china-oem-manufacturer", "oem-odm", "중국 OEM 제조업체 선정 기준", "中国OEM工厂的选择标准", "published"],
  ["oem-vs-odm", "oem-odm", "OEM과 ODM의 차이", "OEM与ODM的区别", "published"],
  ["sourcing-agent-checklist", "sourcing", "중국 소싱업체 선택 시 주의사항", "选择中国采购代理的注意事项", "published"],
  ["verify-china-company-registration", "company-info", "중국 기업 사업자 정보 확인 방법", "如何核实中国企业工商信息", "review"],
  ["sourcing-on-1688", "sourcing", "1688에서 제품 소싱하는 방법", "如何在1688上采购产品", "published"],
  ["why-factory-audit", "company-info", "중국 공장 실사가 필요한 이유", "为什么需要验厂", "published"],
  ["china-import-process", "import-guide", "중국 제품 수입 절차", "中国产品进口流程", "review"],
  ["compare-supplier-quotes", "trade-practice", "중국 거래처 견적 비교 방법", "如何对比中国供应商报价", "draft"],
  ["china-mold-checklist", "oem-odm", "중국 금형 제작 시 확인할 사항", "中国开模注意事项", "draft"],
  ["negotiate-moq", "trade-practice", "MOQ 협상 방법", "如何协商起订量", "draft"],
  ["sample-process", "oem-odm", "중국 제품 샘플 제작 절차", "中国产品打样流程", "draft"],
  ["choose-trade-agency", "trade-practice", "중국 무역대행 서비스 선택 기준", "选择中国贸易代理的标准", "draft"],
  ["manufacturer-vs-trading", "company-info", "중국 제조업체와 무역회사의 차이", "中国工厂与贸易公司的区别", "draft"],
  ["contract-checklist", "trade-practice", "중국 거래처 계약 시 확인할 사항", "与中国供应商签约时的注意事项", "review"],
  ["product-inspection", "trade-practice", "중국 제품 검품 방법", "中国产品验货方法", "draft"],
  ["cosmetics-oem-checklist", "oem-odm", "중국 OEM 화장품 생산 시 확인사항", "中国化妆品OEM生产注意事项", "review"],
  ["household-suppliers", "sourcing", "중국 생활용품 공급업체 찾는 방법", "如何寻找中国日用品供应商", "draft"],
  ["packaging-manufacturers", "sourcing", "중국 포장재 제조업체 발굴 방법", "如何开发中国包装材料厂家", "draft"],
  ["china-market-research", "market-trends", "중국 시장조사 진행 방법", "如何开展中国市场调研", "draft"],
];

const BODIES: Record<string, { ko: string[]; zh: string[] }> = {
  "how-to-find-china-factory": {
    ko: [
      "중국 공장을 찾을 때 가장 먼저 할 일은 '무엇을, 얼마나, 언제까지' 필요한지 문장으로 정리하는 것입니다. 품목 사양, 목표 수량, 목표 단가, 필요한 인증이 정리되어 있어야 후보를 좁힐 수 있습니다.",
      "다음으로 산업 클러스터를 확인합니다. 같은 품목이라도 특정 지역에 공장이 모여 있는 경우가 많아, 지역을 먼저 정하면 후보 비교가 쉬워집니다.",
      "후보가 정해지면 제조업체인지 무역회사인지 구분하고, 등록 정보·생산 설비·수출 경험을 확인합니다. 확인되지 않은 항목은 '미확인'으로 남겨두고 샘플과 실사로 검증하는 것이 안전합니다.",
      "마지막으로 최소 3곳 이상의 견적을 같은 조건으로 받아 비교합니다. 단가뿐 아니라 MOQ, 샘플 비용, 생산 기간, 품질 관리 방식을 함께 보세요.",
    ],
    zh: [
      "寻找中国工厂的第一步，是把“需要什么、需要多少、何时需要”写清楚。整理好产品规格、目标数量、目标单价和所需认证，才能缩小候选范围。",
      "其次了解产业集群。同类产品的工厂往往集中在特定地区，先确定地区会让对比更容易。",
      "确定候选后，区分工厂与贸易公司，并核实登记信息、生产设备和出口经验。未确认的项目应标为“未确认”，再通过样品和验厂核实。",
      "最后，在相同条件下至少获取3家报价进行对比。除单价外，还要看起订量、样品费、生产周期和品质管理方式。",
    ],
  },
  "oem-vs-odm": {
    ko: [
      "OEM(주문자 상표 부착 생산)은 고객이 설계와 사양을 제공하고 제조업체는 그대로 생산합니다. 디자인 통제력이 높지만 개발 부담도 고객에게 있습니다.",
      "ODM(제조업자 개발 생산)은 제조업체가 이미 보유한 설계나 개발 역량을 활용해 고객 브랜드로 생산합니다. 출시가 빠르지만 다른 브랜드와 유사한 제품이 될 수 있습니다.",
      "어느 쪽이든 지식재산권 귀속, 금형 소유권, 독점 여부를 계약서에 명확히 정리하는 것이 중요합니다. 구체적 법률 판단은 전문가 검토를 받으세요.",
    ],
    zh: [
      "OEM（代工生产）由客户提供设计和规格，工厂按要求生产。客户对设计掌控度高，但开发负担也在客户。",
      "ODM（原始设计制造）利用工厂已有的设计或研发能力，以客户品牌生产。上市快，但可能与其他品牌产品相似。",
      "无论哪种方式，都应在合同中明确知识产权归属、模具所有权及是否独家。具体法律问题请咨询专业人士。",
    ],
  },
};

export function buildPosts(): Post[] {
  return POST_SEED.map(([slug, category, ko, zh, status], i) => {
    const body = BODIES[slug] ?? {
      ko: [
        `이 글은 '${ko}'에 대한 콘텐츠 초안입니다. 운영 전 담당자 검토가 필요합니다.`,
        "핵심 내용: 준비해야 할 정보, 진행 단계, 자주 발생하는 실수, 확인 체크리스트 순서로 작성할 예정입니다.",
      ],
      zh: [
        `本文是关于“${zh}”的内容草稿，正式发布前需经负责人审核。`,
        "主要内容将按照：需准备的信息、执行步骤、常见错误、核对清单的顺序撰写。",
      ],
    };
    const d = new Date(Date.UTC(2026, 9, 1 + i * 2)).toISOString();
    return {
      slug,
      category,
      title: { ko, zh },
      excerpt: { ko: body.ko[0].slice(0, 90) + "…", zh: body.zh[0].slice(0, 60) + "…" },
      body,
      status,
      publishedAt: status === "published" ? d : null,
      updatedAt: d,
      // Articles without a written body are placeholders: hidden once the site runs in live mode.
      isDemo: !BODIES[slug],
    };
  });
}

export const POST_CATEGORIES = [
  { slug: "market-trends", name: { ko: "중국 시장동향", zh: "中国市场动态" } },
  { slug: "company-info", name: { ko: "중국 기업 정보", zh: "中国企业信息" } },
  { slug: "sourcing", name: { ko: "제품 소싱", zh: "产品采购" } },
  { slug: "oem-odm", name: { ko: "OEM·ODM", zh: "OEM·ODM" } },
  { slug: "import-guide", name: { ko: "중국 수입 가이드", zh: "中国进口指南" } },
  { slug: "trade-practice", name: { ko: "무역 실무", zh: "贸易实务" } },
  { slug: "exhibitions", name: { ko: "중국 전시회", zh: "中国展会" } },
  { slug: "cases", name: { ko: "기업 성공 사례", zh: "企业成功案例" } },
];

const EXPERT_SEED: [string, string[], number, string[], string, string, boolean, number | null, boolean][] = [
  ["DEMO 전문가 A", ["trade", "sourcing"], 12, ["ko", "zh"], "광둥·저장", "广东·浙江", true, 150000, true],
  ["DEMO 전문가 B", ["oem-odm", "inspection"], 9, ["ko", "zh", "en"], "광둥", "广东", true, 200000, false],
  ["DEMO 전문가 C", ["translation"], 7, ["ko", "zh"], "전국(원격)", "全国（远程）", true, 50000, false],
  ["DEMO 전문가 D", ["market-research", "marketing"], 11, ["ko", "zh", "en"], "상하이", "上海", false, 300000, false],
  ["DEMO 전문가 E", ["logistics"], 15, ["ko", "zh"], "산둥·톈진", "山东·天津", true, null, false],
  ["DEMO 전문가 F", ["customs"], 8, ["ko"], "한국", "韩国", true, null, false],
  ["DEMO 전문가 G", ["legal"], 10, ["ko", "zh"], "베이징", "北京", true, null, false],
  ["DEMO 전문가 H", ["tax"], 6, ["ko", "zh"], "장쑤", "江苏", false, null, false],
  ["DEMO 전문가 I", ["inspection", "sourcing"], 5, ["zh", "en"], "저장", "浙江", true, 120000, false],
  ["DEMO 전문가 J", ["marketing", "trade"], 4, ["ko", "zh"], "광둥", "广东", true, 100000, false],
];

export function buildExperts(): Expert[] {
  return EXPERT_SEED.map(([name, fields, years, langs, rko, rzh, avail, price, verified], i) => ({
    id: `demo-ex-${i + 1}`,
    slug: `demo-expert-${String.fromCharCode(97 + i)}`,
    displayName: name,
    fields,
    careerYears: years,
    qualifications: null,
    languages: langs,
    regions: { ko: rko, zh: rzh },
    intro: {
      ko: "테스트용 가상 전문가 프로필입니다. 실제 인물이 아니며 경력·자격 정보는 검증되지 않았습니다.",
      zh: "测试用虚拟专家资料，并非真实人物，经历与资质信息未经验证。",
    },
    available: avail,
    priceFrom: price,
    verification: verified ? "verified" : "unverified",
    approved: true,
    isDemo: true,
  }));
}

export const EXPERT_FIELDS: Record<string, { ko: string; zh: string }> = {
  trade: { ko: "중국 무역", zh: "中国贸易" },
  sourcing: { ko: "제품 소싱", zh: "产品采购" },
  "oem-odm": { ko: "OEM·ODM", zh: "OEM·ODM" },
  inspection: { ko: "공장 검수", zh: "验厂验货" },
  translation: { ko: "중국어 통번역", zh: "中文翻译" },
  "market-research": { ko: "중국 시장조사", zh: "中国市场调研" },
  logistics: { ko: "국제물류", zh: "国际物流" },
  customs: { ko: "관세 및 통관", zh: "关税与清关" },
  legal: { ko: "중국 법률", zh: "中国法律" },
  tax: { ko: "중국 세무", zh: "中国税务" },
  marketing: { ko: "중국 마케팅", zh: "中国营销" },
};
