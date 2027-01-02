import type { Exhibition } from "../types";

/**
 * SAMPLE entries for well-known Chinese trade fairs. Names, cities and official
 * sites are public; exact dates change every year, so none are filled in and
 * each entry tells members to confirm the schedule on the official site.
 */
export function buildExhibitions(): Exhibition[] {
  const now = new Date().toISOString();
  const base = { country: "CN" as const, scheduleStatus: "unconfirmed" as const, startDate: null, endDate: null, isPublic: true, isDemo: true, createdAt: now, updatedAt: now };
  return [
    {
      ...base,
      id: "sample-canton-fair",
      name: { ko: "캔톤페어 (중국수출입상품교역회)", zh: "中国进出口商品交易会（广交会）" },
      scheduleNote: { ko: "매년 봄·가을 두 차례, 기간별로 나눠 개최. 정확한 일정은 공식 홈페이지에서 확인하세요.", zh: "每年春秋两届，分期举办。具体日期请以官网为准。" },
      city: { ko: "광저우 (광둥성)", zh: "广州（广东省）" },
      venue: { ko: "중국수출입상품교역회 전시관 (파저우)", zh: "中国进出口商品交易会展馆（琶洲）" },
      industries: ["electronics", "household", "kitchen", "apparel", "machinery", "building", "other"],
      organizer: "中华人民共和国商务部 · 广东省人民政府",
      website: "https://www.cantonfair.org.cn",
      guide: { ko: "중국 최대 종합 무역박람회입니다. 해외 바이어는 공식 홈페이지에서 사전 등록 후 바이어 배지를 발급받습니다. NEXORA는 참관 일정 수립, 공급업체 사전 선별, 현장 통역을 지원합니다.", zh: "中国规模最大的综合性贸易展会。海外采购商需在官网预先登记并领取采购商证件。NEXORA可协助制定参观计划、预先筛选供应商并提供现场翻译。" },
    },
    {
      ...base,
      id: "sample-ciie",
      name: { ko: "중국국제수입박람회 (CIIE)", zh: "中国国际进口博览会（进博会）" },
      scheduleNote: { ko: "매년 가을 개최. 정확한 일정은 공식 홈페이지에서 확인하세요.", zh: "每年秋季举办。具体日期请以官网为准。" },
      city: { ko: "상하이", zh: "上海" },
      venue: { ko: "국가회의전람센터 (상하이)", zh: "国家会展中心（上海）" },
      industries: ["food", "beauty", "electronics", "machinery", "other"],
      organizer: "中华人民共和国商务部 · 上海市人民政府",
      website: "https://www.ciie.org",
      guide: { ko: "해외 기업이 중국 시장에 제품을 소개하는 수입 전문 박람회입니다. 한국 제품을 중국에 수출하려는 기업에 적합합니다. 출품 신청은 공식 채널을 통해 진행됩니다.", zh: "面向海外企业向中国市场展示产品的进口专业博览会，适合希望向中国出口的韩国企业。参展申请需通过官方渠道办理。" },
    },
    {
      ...base,
      id: "sample-yiwu-fair",
      name: { ko: "이우 국제소상품박람회", zh: "中国义乌国际小商品（标准）博览会" },
      scheduleNote: { ko: "매년 개최. 정확한 일정은 공식 홈페이지에서 확인하세요.", zh: "每年举办。具体日期请以官网为准。" },
      city: { ko: "이우 (저장성)", zh: "义乌（浙江省）" },
      venue: { ko: "이우 국제박람센터", zh: "义乌国际博览中心" },
      industries: ["household", "kitchen", "baby", "sports", "packaging", "other"],
      organizer: null,
      website: "https://www.yiwufair.com",
      guide: { ko: "생활용품·잡화 도매 소싱에 강한 박람회입니다. 이우 국제상무성(도매시장) 방문과 함께 일정을 잡으면 효율적입니다.", zh: "以日用百货、小商品批发采购见长。建议与义乌国际商贸城考察一并安排。" },
    },
    {
      ...base,
      id: "sample-china-beauty-expo",
      name: { ko: "중국 미용박람회 (CBE, 상하이)", zh: "中国美容博览会（上海CBE）" },
      scheduleNote: { ko: "매년 개최. 정확한 일정과 장소는 공식 홈페이지에서 확인하세요.", zh: "每年举办。具体日期与场馆请以官网为准。" },
      city: { ko: "상하이", zh: "上海" },
      venue: null,
      industries: ["beauty", "packaging"],
      organizer: null,
      website: "https://www.chinabeautyexpo.com",
      guide: { ko: "화장품 완제품, OEM·ODM 제조사, 원료와 포장재 업체가 함께 참가하는 뷰티 전문 박람회입니다.", zh: "汇聚化妆品成品、OEM/ODM制造商、原料及包材企业的美容专业展会。" },
    },
  ];
}
