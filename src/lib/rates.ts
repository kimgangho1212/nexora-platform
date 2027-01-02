import type { L10n } from "./utils";

/**
 * Public rate card shown at /rates. Prices are "from" amounts in KRW, VAT excluded.
 * This list is informational: items are ordered through a consultation, not checkout.
 * An item whose key is also in the stored price list (/admin/pricing) always shows that price instead of the one here.
 */
export interface RateItem {
  key: string;
  name: L10n;
  desc: L10n;
  /** Starting price in KRW (VAT excluded). null = quoted case by case. */
  price: number | null;
  /** false = fixed price. Default: a "from" price. */
  from?: boolean;
  unit: L10n;
  /** Consultation service preset for the CTA link. */
  service: string;
  /** Travel costs (flights, hotels, local transport) are billed separately at cost. */
  travelExtra?: boolean;
}

export interface RateGroup {
  id: string;
  title: L10n;
  lead: L10n;
  items: RateItem[];
}

const PER_CASE: L10n = { ko: "건당", zh: "每项" };

export const RATE_GROUPS: RateGroup[] = [
  {
    id: "investigation",
    title: { ko: "기업 조사·소싱", zh: "企业调查·采购" },
    lead: { ko: "중국 거래처를 찾고, 믿을 수 있는 곳인지 확인합니다.", zh: "寻找中国供应商，并核实其是否可靠。" },
    items: [
      { key: "basic_investigation", name: { ko: "기업 기본 정보 조사", zh: "企业基础信息调查" }, desc: { ko: "사업자 등록, 업종, 설립일, 자본금 확인", zh: "核实工商注册、行业、成立日期、注册资本" }, price: 49000, unit: PER_CASE, service: "company-investigation" },
      { key: "detail_investigation", name: { ko: "기업 상세 조사", zh: "企业详细调查" }, desc: { ko: "생산 설비, 수출 실적, 분쟁·리스크 확인", zh: "核实生产设备、出口业绩、纠纷与风险" }, price: 149000, unit: PER_CASE, service: "company-investigation" },
      { key: "supplier_compare", name: { ko: "공급업체 3~5곳 비교", zh: "3~5家供应商对比" }, desc: { ko: "중국어로 단가·MOQ·납기 문의 후 비교표 제공", zh: "用中文询问单价、起订量、交期并提供对比表" }, price: 299000, unit: PER_CASE, service: "china-sourcing" },
      { key: "oem_discovery", name: { ko: "OEM·ODM 제조업체 발굴", zh: "OEM·ODM工厂开发" }, desc: { ko: "소량 생산 가능 여부까지 확인한 제조업체 후보", zh: "提供已确认可小批量生产的工厂候选" }, price: 399000, unit: PER_CASE, service: "china-oem" },
      { key: "sourcing_management", name: { ko: "소싱 관리 대행", zh: "采购管理代办" }, desc: { ko: "샘플, 생산 일정, 출고 전 검수까지 관리 (발주액의 5~8%)", zh: "管理样品、生产进度及出货前验货（订单金额的5~8%）" }, price: 300000, unit: PER_CASE, service: "china-trade" },
    ],
  },
  {
    id: "trip",
    title: { ko: "실사·출장", zh: "验厂·出差" },
    lead: { ko: "현지 파트너가 직접 가서 확인하거나, 고객의 중국 출장을 함께 준비하고 동행합니다.", zh: "由当地合作伙伴实地核实，或协助客户筹备并陪同中国出差。" },
    items: [
      { key: "factory_audit", name: { ko: "공장 현장 실사", zh: "工厂实地验厂" }, desc: { ko: "현지 파트너 방문, 사진·영상·체크리스트 보고서", zh: "当地伙伴到访，提供照片、视频及检查清单报告" }, price: null, unit: { ko: "1곳", zh: "每家" }, service: "factory-inspection", travelExtra: true },
      { key: "trip_planning", name: { ko: "중국 출장 일정 기획", zh: "中国出差行程规划" }, desc: { ko: "방문할 공장·전시회 선정, 동선과 미팅 일정 정리", zh: "筛选拟访工厂与展会，整理路线与会谈日程" }, price: 300000, unit: PER_CASE, service: "general" },
      { key: "trip_escort", name: { ko: "중국 출장 동행 통역", zh: "中国出差陪同翻译" }, desc: { ko: "공장 방문·상담 통역, 현지 이동과 일정 조율", zh: "工厂参观与商谈翻译，当地出行与日程协调" }, price: null, unit: { ko: "1일", zh: "每天" }, service: "general", travelExtra: true },
      { key: "exhibition_escort", name: { ko: "중국 전시회 동행", zh: "中国展会陪同" }, desc: { ko: "캔톤페어 등 전시회 부스 상담 통역과 업체 정리", zh: "广交会等展会摊位洽谈翻译及供应商整理" }, price: 500000, unit: { ko: "1일", zh: "每天" }, service: "general", travelExtra: true },
    ],
  },
  {
    id: "meeting",
    title: { ko: "미팅·통역", zh: "会谈·翻译" },
    lead: { ko: "중국 거래처와의 미팅을 준비하고 통역합니다. 미팅 후 회의록을 한국어로 정리해 드립니다.", zh: "协助准备并翻译与合作方的会谈，会后提供中韩文会议纪要。" },
    items: [
      { key: "video_meeting", name: { ko: "화상 미팅 통역", zh: "视频会议翻译" }, desc: { ko: "위챗·줌 미팅 통역, 회의록 포함", zh: "微信·Zoom会议翻译，含会议纪要" }, price: 100000, unit: { ko: "1시간", zh: "每小时" }, service: "general" },
      { key: "half_day_interpreting", name: { ko: "반일 수행통역", zh: "半天陪同翻译" }, desc: { ko: "중국 거래처와의 미팅 통역과 동행", zh: "与中国合作方会谈的翻译与陪同" }, price: 250000, from: false, unit: { ko: "반일", zh: "半天" }, service: "business-communication" },
      { key: "full_day_interpreting", name: { ko: "전일 수행통역", zh: "全天陪同翻译" }, desc: { ko: "하루 일정의 미팅·현장 통역과 동행", zh: "全天会谈与现场翻译及陪同" }, price: 400000, from: false, unit: { ko: "전일", zh: "全天" }, service: "business-communication" },
      { key: "doc_translation", name: { ko: "계약서 및 기업 문서 번역", zh: "合同及企业文件翻译" }, desc: { ko: "계약서, 제안서, 회사 소개 자료 번역", zh: "合同、提案书、公司介绍资料翻译" }, price: null, unit: PER_CASE, service: "business-communication" },
      { key: "china_meeting", name: { ko: "중국 현지 미팅 대행", zh: "中国当地会谈代办" }, desc: { ko: "고객 대신 현지 파트너가 참석해 협의하고 회의록 전달", zh: "由当地伙伴代表客户出席洽谈并提供会议纪要" }, price: 300000, unit: { ko: "1회", zh: "每次" }, service: "general", travelExtra: true },
      { key: "meeting_prep", name: { ko: "미팅 준비 패키지", zh: "会谈准备套餐" }, desc: { ko: "상대 기업 사전 조사, 질문 목록, 중국어 제안서", zh: "对方企业事先调查、问题清单、中文提案书" }, price: 200000, unit: PER_CASE, service: "general" },
    ],
  },
  {
    id: "market",
    title: { ko: "시장조사·판로", zh: "市场调研·渠道" },
    lead: { ko: "한국 제품이 중국에서 팔릴지 확인하고, 바이어를 찾습니다.", zh: "评估韩国产品在中国的市场机会，并寻找买家。" },
    items: [
      { key: "xhs_report", name: { ko: "샤오홍슈 키워드·경쟁 리포트", zh: "小红书关键词与竞品报告" }, desc: { ko: "검색 반응, 경쟁 브랜드, 가격대, 후기 분석", zh: "分析搜索热度、竞品品牌、价格带与用户评价" }, price: 300000, unit: PER_CASE, service: "general" },
      { key: "market_report", name: { ko: "중국 시장조사 보고서", zh: "中国市场调研报告" }, desc: { ko: "채널별 진입 방법, 가격 전략, 인증·라벨 확인 항목", zh: "各渠道进入方式、价格策略、认证与标签核对事项" }, price: 499000, unit: PER_CASE, service: "general" },
      { key: "buyer_outreach", name: { ko: "중국 바이어 발굴·제안", zh: "中国买家开发与提案" }, desc: { ko: "바이어 30곳 리스트, 중국어 제안서와 1차 연락", zh: "30家买家名单、中文提案书及首次联络" }, price: 1500000, unit: PER_CASE, service: "general" },
    ],
  },
  {
    id: "korea",
    title: { ko: "중국 기업 한국 진출", zh: "中国企业进入韩国" },
    lead: { ko: "한국 시장에 들어오려는 중국 기업의 한국 측 창구가 되어 드립니다. 중국어로 상담합니다.", zh: "为希望进入韩国市场的中国企业担任韩国窗口，全程中文沟通。" },
    items: [
      { key: "korea_market_report", name: { ko: "한국 시장 미니 리포트", zh: "韩国市场简报" }, desc: { ko: "경쟁사, 가격대, 유통 채널 요약 (중국어 작성)", zh: "竞争对手、价格带、流通渠道概要（中文撰写）" }, price: 500000, unit: PER_CASE, service: "general" },
      { key: "korea_partner_meeting", name: { ko: "한국 거래처 발굴·미팅 주선", zh: "韩国合作方开发与会谈安排" }, desc: { ko: "유통사·대리점 후보 발굴, 미팅 주선과 통역", zh: "开发经销商与代理商候选，安排会谈并翻译" }, price: 1000000, unit: PER_CASE, service: "general" },
      { key: "korea_desk", name: { ko: "월 구독 \"한국 사업부\"", zh: "月度订阅「韩国业务部」" }, desc: { ko: "한국 측 연락 창구, 문서 번역, 월간 보고", zh: "韩国联络窗口、文件翻译、月度报告" }, price: 1000000, unit: { ko: "월", zh: "每月" }, service: "general" },
    ],
  },
];
