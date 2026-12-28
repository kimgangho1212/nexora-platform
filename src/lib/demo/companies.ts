import type { Company, CompanyType } from "../types";
import type { L10n } from "../utils";

/**
 * 30 FICTIONAL demo companies. Names are invented and suffixed with "(DEMO)".
 * Registration details (credit code, capital, legal rep, website) are left null
 * on purpose so the UI shows "확인 필요" — we never fabricate real-looking records.
 */
type Row = [
  string, string, string, string, L10n, string, CompanyType, [string, string][],
  boolean | null, boolean | null, number | null, L10n | null, string, boolean,
];

const pcs: L10n = { ko: "개", zh: "件" };
const sets: L10n = { ko: "세트", zh: "套" };
const kg: L10n = { ko: "kg", zh: "公斤" };
const m: L10n = { ko: "m", zh: "米" };
const units: L10n = { ko: "대", zh: "台" };

const ROWS: Row[] = [
  ["lumina-cosmetic", "露米娜化妆品", "루미나 코스메틱", "guangdong", { ko: "광저우", zh: "广州" }, "beauty", "manufacturer", [["스킨케어", "护肤品"], ["립 제품", "唇部产品"], ["마스크팩", "面膜"]], true, true, 3000, pcs, "verified", true],
  ["qinghe-beauty-pack", "清禾美妆包材", "청허 뷰티 패키징", "zhejiang", { ko: "이우", zh: "义乌" }, "packaging", "manufacturer", [["화장품 용기", "化妆品容器"], ["펌프 디스펜서", "按压泵头"]], true, false, 10000, pcs, "pending", false],
  ["hengyuan-household", "恒远日用品", "헝위안 생활용품", "zhejiang", { ko: "닝보", zh: "宁波" }, "household", "manufacturer", [["수납용품", "收纳用品"], ["욕실용품", "卫浴用品"]], true, true, 1000, pcs, "verified", true],
  ["jiale-kitchenware", "佳乐厨具", "자러 키친웨어", "guangdong", { ko: "양장", zh: "阳江" }, "kitchen", "manufacturer", [["스테인리스 칼", "不锈钢刀具"], ["조리도구", "厨房工具"]], true, true, 500, sets, "verified", true],
  ["fengtai-food-machine", "丰泰食品机械", "펑타이 식품기계", "shandong", { ko: "주청", zh: "诸城" }, "food", "manufacturer", [["포장기계", "包装机械"], ["건조설비", "干燥设备"]], true, false, 1, units, "pending", false],
  ["mingshan-tea", "茗山茶业", "밍산 차업", "fujian", { ko: "취안저우", zh: "泉州" }, "food", "trading", [["우롱차", "乌龙茶"], ["차 선물세트", "茶叶礼盒"]], false, false, 200, kg, "unverified", false],
  ["yunjin-textile", "云锦纺织", "윈진 텍스타일", "jiangsu", { ko: "쑤저우", zh: "苏州" }, "apparel", "manufacturer", [["실크 원단", "真丝面料"], ["스카프", "丝巾"]], true, true, 300, m, "verified", false],
  ["boya-garment", "博雅服饰", "보야 어패럴", "guangdong", { ko: "둥관", zh: "东莞" }, "apparel", "manufacturer", [["여성 의류", "女装"], ["니트웨어", "针织服装"]], true, true, 200, pcs, "pending", true],
  ["xinda-electronics", "信达电子", "신다 일렉트로닉스", "guangdong", { ko: "선전", zh: "深圳" }, "electronics", "manufacturer", [["블루투스 이어폰", "蓝牙耳机"], ["보조배터리", "移动电源"]], true, true, 1000, pcs, "verified", true],
  ["huaxin-smart", "华芯智能", "화신 스마트", "guangdong", { ko: "선전", zh: "深圳" }, "electronics", "trading", [["스마트 플러그", "智能插座"], ["IoT 센서", "物联网传感器"]], true, false, 500, pcs, "unverified", false],
  ["tengda-auto-parts", "腾达汽配", "텅다 오토파츠", "zhejiang", { ko: "타이저우", zh: "台州" }, "automotive", "manufacturer", [["차량용 거치대", "车载支架"], ["시트 커버", "座椅套"]], true, false, 500, pcs, "pending", false],
  ["chenguang-car-care", "晨光车品", "천광 카케어", "jiangsu", { ko: "창저우", zh: "常州" }, "automotive", "wholesale", [["세차용품", "洗车用品"], ["방향제", "车载香薰"]], false, false, 100, pcs, "unverified", false],
  ["zhongke-machinery", "中科机械", "중커 머시너리", "jiangsu", { ko: "우시", zh: "无锡" }, "machinery", "manufacturer", [["CNC 가공기", "数控加工机"], ["자동화 라인", "自动化生产线"]], true, true, 1, units, "verified", false],
  ["dongsheng-pump", "东盛泵业", "둥성 펌프", "zhejiang", { ko: "원링", zh: "温岭" }, "machinery", "manufacturer", [["산업용 펌프", "工业泵"], ["모터", "电机"]], true, false, 10, units, "pending", false],
  ["jingyi-mold", "精艺模具", "징이 몰드", "guangdong", { ko: "둥관", zh: "东莞" }, "mold-plastic", "manufacturer", [["사출 금형", "注塑模具"], ["플라스틱 사출품", "塑料注塑件"]], true, true, 1, sets, "verified", true],
  ["huamei-plastic", "华美塑胶", "화메이 플라스틱", "zhejiang", { ko: "위야오", zh: "余姚" }, "mold-plastic", "manufacturer", [["PP 용기", "PP容器"], ["블로우 성형품", "吹塑制品"]], true, false, 5000, pcs, "unverified", false],
  ["lvyuan-packaging", "绿源包装", "뤼위안 패키징", "guangdong", { ko: "포산", zh: "佛山" }, "packaging", "manufacturer", [["친환경 종이박스", "环保纸盒"], ["쇼핑백", "购物袋"]], true, true, 2000, pcs, "verified", false],
  ["anju-furniture", "安居家具", "안쥐 퍼니처", "guangdong", { ko: "포산", zh: "佛山" }, "furniture", "manufacturer", [["소파", "沙发"], ["원목 테이블", "实木餐桌"]], true, true, 20, pcs, "pending", true],
  ["muyun-lighting", "木韵灯饰", "무윈 라이팅", "guangdong", { ko: "중산", zh: "中山" }, "furniture", "manufacturer", [["인테리어 조명", "室内灯具"], ["LED 스탠드", "LED台灯"]], true, true, 100, pcs, "unverified", false],
  ["chongle-pet", "宠乐宠物用品", "충러 펫", "hebei", { ko: "난피", zh: "南皮" }, "pet", "manufacturer", [["반려동물 장난감", "宠物玩具"], ["리드줄", "牵引绳"]], true, true, 500, pcs, "verified", false],
  ["miaomiao-pet-food", "喵喵宠物食品", "먀오먀오 펫푸드", "shandong", { ko: "옌타이", zh: "烟台" }, "pet", "manufacturer", [["반려동물 간식", "宠物零食"]], true, false, 1000, kg, "pending", false],
  ["beibei-baby", "贝贝母婴", "베이베이 베이비", "zhejiang", { ko: "후저우", zh: "湖州" }, "baby", "manufacturer", [["유아복", "婴儿服装"], ["턱받이", "围兜"]], true, true, 300, pcs, "verified", false],
  ["leyou-toys", "乐游玩具", "러유 토이", "guangdong", { ko: "산터우", zh: "汕头" }, "baby", "manufacturer", [["교육용 완구", "益智玩具"], ["블록", "积木"]], true, true, 1000, pcs, "unverified", false],
  ["feiyue-sports", "飞跃体育", "페이웨 스포츠", "fujian", { ko: "진장", zh: "晋江" }, "sports", "manufacturer", [["운동화", "运动鞋"], ["트레이닝복", "运动服"]], true, true, 500, pcs, "pending", false],
  ["shanye-outdoor", "山野户外", "산예 아웃도어", "zhejiang", { ko: "융캉", zh: "永康" }, "sports", "manufacturer", [["캠핑용품", "露营用品"], ["접이식 의자", "折叠椅"]], true, true, 300, pcs, "verified", true],
  ["jianhua-building", "建华建材", "젠화 건자재", "hebei", { ko: "랑팡", zh: "廊坊" }, "building", "manufacturer", [["단열재", "保温材料"], ["석고보드", "石膏板"]], false, false, 1000, m, "unverified", false],
  ["taoyuan-ceramic", "陶源陶瓷", "타오위안 세라믹", "guangdong", { ko: "포산", zh: "佛山" }, "building", "manufacturer", [["타일", "瓷砖"], ["위생도기", "卫生陶瓷"]], true, false, 500, m, "pending", false],
  ["yiwu-general-trade", "义通商贸", "이퉁 무역", "zhejiang", { ko: "이우", zh: "义乌" }, "household", "trading", [["잡화", "小商品"], ["시즌 상품", "季节性商品"]], false, false, 50, pcs, "unverified", false],
  ["haixin-wholesale", "海信达批发", "하이신다 도매", "shanghai", { ko: "상하이", zh: "上海" }, "gifts-promo", "wholesale", [["판촉물", "促销品"], ["문구류", "文具"]], false, false, 100, pcs, "unverified", false],
  ["chuanwei-kitchen", "川味厨电", "촨웨이 주방가전", "sichuan", { ko: "청두", zh: "成都" }, "kitchen", "manufacturer", [["전기 훠궈냄비", "电火锅"], ["전기 그릴", "电烤盘"]], true, true, 300, units, "pending", false],
];

const CAPACITY: L10n = { ko: "월 생산능력 정보는 데모 예시입니다", zh: "月产能信息为演示示例" };

export function buildDemoCompanies(): Company[] {
  const base = Date.UTC(2026, 8, 1);
  return ROWS.map((r, i) => {
    const [slug, zh, ko, region, city, cat, type, products, oem, odm, moq, unit, ver, featured] = r;
    const created = new Date(base + i * 86400000 * 2).toISOString();
    const updated = new Date(base + (i % 7) * 86400000 * 9 + 86400000 * 20).toISOString();
    const en = slug
      .split("-")
      .map((w) => w[0].toUpperCase() + w.slice(1))
      .join(" ");
    return {
      id: `demo-co-${String(i + 1).padStart(2, "0")}`,
      slug: `demo-${slug}`,
      nameKo: `${ko} (DEMO)`,
      nameZh: `${zh}（演示）`,
      nameEn: `${en} (DEMO)`,
      regionCode: region,
      city,
      categorySlug: cat,
      type,
      products: products.map(([k, z]) => ({ ko: k, zh: z })),
      intro: {
        ko: `${ko}는 테스트용 가상 기업입니다. 실제 존재하는 기업이 아니며, 화면 기능 확인을 위한 데모 데이터입니다. 주요 품목은 ${products.map((p) => p[0]).join(", ")}입니다.`,
        zh: `${zh}为测试用虚拟企业，并非真实存在的公司，仅用于演示页面功能。主要产品：${products.map((p) => p[1]).join("、")}。`,
      },
      oem,
      odm,
      moq,
      moqUnit: unit,
      exportable: type === "wholesale" ? null : true,
      // Fictional companies can never carry a verification mark, whatever the row says.
      verification: "unverified",
      featured,
      isPublic: true,
      isDemo: true,
      creditCode: null,
      establishedAt: null,
      registeredCapital: null,
      legalRepresentative: null,
      capacity: type === "manufacturer" ? CAPACITY : null,
      certifications: [],
      website: null,
      photos: [],
      source: "DEMO 데이터 (가상)",
      collectedAt: created,
      verifiedAt: null,
      verifiedBy: null,
      lastCheckedAt: null,
      createdAt: created,
      updatedAt: updated,
    };
  });
}
