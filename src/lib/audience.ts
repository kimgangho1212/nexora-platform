import type { L10n } from "./utils";

const P = (ko: string, zh: string): L10n => ({ ko, zh });

/** "어떤 서비스가 필요하신가요?" customer types → the services that fit them. */
export interface Audience {
  slug: string;
  icon: string;
  title: L10n;
  desc: L10n;
  lead: L10n;
  /** Service slug and why it fits. */
  services: { slug: string; why: L10n }[];
  steps: L10n[];
  /** Consultation service preset. */
  consult: string;
}

export const AUDIENCES: Audience[] = [
  {
    slug: "first-time", icon: "Sparkles", consult: "china-factory",
    title: P("중국 거래를 처음 시작하는 기업", "首次开展对华业务的企业"),
    desc: P("무엇부터 확인해야 할지 순서를 잡아 드립니다.", "为您理清从哪里开始、先确认什么。"),
    lead: P("처음이라면 업체를 많이 찾는 것보다 순서를 지키는 것이 중요합니다. 필요한 조건을 정리하고, 후보를 찾고, 상대 기업을 확인한 뒤에 거래를 시작하세요.", "首次开展业务时，比起寻找更多企业，更重要的是遵循步骤：整理需求、寻找候选、核实对方，再开始交易。"),
    services: [
      { slug: "china-factory", why: P("조건에 맞는 후보 기업을 찾아 같은 기준으로 비교합니다.", "寻找符合条件的候选企业并按统一标准对比。") },
      { slug: "company-investigation", why: P("송금 전에 실제 등록된 기업인지 확인합니다.", "付款前确认是否为真实注册企业。") },
      { slug: "china-trade", why: P("수입 절차와 물류·통관 전문가 연결을 돕습니다.", "协助进口流程并对接物流、清关专家。") },
    ],
    steps: [P("요구 조건 정리", "整理需求"), P("후보 기업 발굴", "开发候选企业"), P("기업 정보 확인", "核实企业信息"), P("샘플과 첫 거래", "打样与首次交易")],
  },
  {
    slug: "manage-partners", icon: "Handshake", consult: "business-communication",
    title: P("기존 중국 거래처 관리가 필요한 기업", "需要管理现有中国合作方的企业"),
    desc: P("연락, 일정, 품질 확인을 대신 챙깁니다.", "代为跟进联络、进度与品质确认。"),
    lead: P("이미 거래 중이라면 새 업체보다 지금 거래를 안정시키는 일이 먼저입니다. 연락과 생산 확인을 맡기고, 거래처 정보도 정기적으로 다시 확인하세요.", "已有合作方时，稳定现有交易比寻找新企业更重要。可将联络与生产确认交给我们，并定期复核合作方信息。"),
    services: [
      { slug: "business-communication", why: P("위챗·이메일 응대와 조건 협의를 대신 진행합니다.", "代理微信、邮件沟通与条件谈判。") },
      { slug: "factory-inspection", why: P("출고 전에 제품과 생산 상태를 확인합니다.", "出货前确认产品与生产状态。") },
      { slug: "company-investigation", why: P("거래처의 등록 정보와 위험 신호를 다시 확인합니다.", "复核合作方登记信息与风险信号。") },
    ],
    steps: [P("현재 거래 상황 공유", "说明当前交易情况"), P("응대 범위 정리", "确定沟通范围"), P("연락·확인 대행", "代为联络与确认"), P("정기 보고", "定期汇报")],
  },
  {
    slug: "own-brand", icon: "Award", consult: "china-oem",
    title: P("자체 브랜드를 개발하려는 기업", "计划开发自有品牌的企业"),
    desc: P("OEM·ODM 공장 선정부터 샘플, 양산까지 관리합니다.", "从选择OEM·ODM工厂到打样、量产全程管理。"),
    lead: P("브랜드 제품은 공장을 정하기 전에 사양, 수량, 권리 조건을 먼저 정해야 합니다. 넥소라는 여러 공장의 견적을 같은 사양으로 받아 비교합니다.", "开发品牌产品，应在选定工厂前先明确规格、数量与权利条件。NEXORA按相同规格向多家工厂询价并对比。"),
    services: [
      { slug: "china-oem", why: P("설계나 사양이 있다면 그대로 생산할 공장을 찾습니다.", "已有设计或规格时，寻找可按要求生产的工厂。") },
      { slug: "china-odm", why: P("설계가 없다면 기성 모델을 바탕으로 개발합니다.", "没有设计时，以现有型号为基础开发。") },
      { slug: "factory-inspection", why: P("샘플과 양산품의 품질 차이를 확인합니다.", "确认样品与量产品的品质差异。") },
    ],
    steps: [P("제품 사양 정리", "整理产品规格"), P("공장 후보 비교", "对比候选工厂"), P("샘플 확인", "确认样品"), P("양산과 검품", "量产与验货")],
  },
  {
    slug: "online-sellers", icon: "Store", consult: "china-sourcing",
    title: P("온라인 쇼핑몰 및 유통업체", "电商及流通企业"),
    desc: P("판매할 상품의 공급업체를 찾고 단가를 비교합니다.", "为您销售的商品寻找供应商并对比单价。"),
    lead: P("판매 마진은 공급 단가와 불량률에서 결정됩니다. 참고 링크나 이미지만 있어도 공급업체 후보를 찾아 단가, MOQ, 납기를 비교해 드립니다.", "利润取决于供货单价与不良率。只需参考链接或图片，我们即可寻找候选供应商并对比单价、起订量与交期。"),
    services: [
      { slug: "china-sourcing", why: P("상품 링크로 공급업체를 찾고 비교표를 만듭니다.", "根据商品链接寻找供应商并制作对比表。") },
      { slug: "import-agency", why: P("구매, 출고 전 검품, 배송 연계를 대행합니다.", "代理采购、出货前验货及运输对接。") },
      { slug: "subscription-service", why: P("상품을 자주 바꾼다면 월 구독이 편리합니다.", "若经常更换商品，月度订阅更方便。") },
    ],
    steps: [P("상품 링크 접수", "提交商品链接"), P("공급업체 비교", "对比供应商"), P("샘플 구매", "采购样品"), P("발주와 검품", "下单与验货")],
  },
  {
    slug: "verification", icon: "FileSearch", consult: "company-investigation",
    title: P("중국 기업 검증이 필요한 기업", "需要核实中国企业的企业"),
    desc: P("등록 정보부터 현장 실사까지 단계별로 확인합니다.", "从登记信息到实地验厂，分阶段核实。"),
    lead: P("거래 금액이 크지 않다면 기본 조사로 충분할 수 있고, 선금이 크거나 처음 거래하는 공장이라면 상세 조사나 현장 실사를 권합니다. 확인하지 못한 항목은 그대로 알려 드립니다.", "交易金额不大时，基础调查可能已足够；若预付款较高或首次合作，建议进行详细调查或实地验厂。未能核实的项目我们会如实告知。"),
    services: [
      { slug: "company-investigation", why: P("등록 정보, 사업 범위, 위험 신호를 보고서로 정리합니다.", "将登记信息、经营范围与风险信号整理成报告。") },
      { slug: "factory-inspection", why: P("공장이 실제로 운영되는지 현장에서 확인합니다.", "实地确认工厂是否真实运营。") },
      { slug: "business-communication", why: P("서류 요청과 추가 질문을 중국어로 대신합니다.", "用中文代为索取资料与追加询问。") },
    ],
    steps: [P("대상 기업 정보 접수", "提交目标企业信息"), P("조사 범위 결정", "确定调查范围"), P("조사 진행", "开展调查"), P("보고서 전달", "交付报告")],
  },
  {
    slug: "no-china-staff", icon: "Languages", consult: "subscription",
    title: P("중국 전담 직원이 없는 기업", "没有中国业务专员的企业"),
    desc: P("필요한 만큼만 중국 업무 담당자처럼 이용하세요.", "按需使用，如同拥有自己的中国业务专员。"),
    lead: P("중국어 담당자를 채용할 만큼 일이 많지 않아도 업무는 계속 생깁니다. 매달 쓰는 업무는 구독으로, 가끔 필요한 업무는 건별로 맡기세요.", "即使业务量不足以招聘专员，工作仍会不断出现。每月固定的业务可选择订阅，偶尔需要的业务可单项委托。"),
    services: [
      { slug: "subscription-service", why: P("월 단위로 기업 조사와 지원 업무를 이용합니다.", "按月使用企业调查与支持服务。") },
      { slug: "business-communication", why: P("중국어 응대와 회의 통역을 맡깁니다.", "委托中文沟通与会议翻译。") },
      { slug: "business-trip", why: P("출장 준비와 현지 동행을 지원합니다.", "协助准备出差并当地陪同。") },
    ],
    steps: [P("반복 업무 파악", "梳理重复业务"), P("구독·건별 선택", "选择订阅或单项"), P("업무 요청", "提出业务请求"), P("월간 정리", "每月汇总")],
  },
];

export const getAudience = (slug: string) => AUDIENCES.find((a) => a.slug === slug);
