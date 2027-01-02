import { HOME_SERVICE_CARDS } from "@/lib/services";
import type { L10n } from "@/lib/utils";
import { SECTION_KEYS, type SectionSettings, type SiteButton, type SiteContent, type SectionKey } from "./types";

const P = (ko: string, zh: string): L10n => ({ ko, zh });
const btn = (id: string, label: L10n, href: string, style: SiteButton["style"]): SiteButton => ({ id, label, href, style, newTab: false, enabled: true });

export const DEFAULT_THEME = { gold: "#c2a15f", navy900: "#121214", surface: "#f7f6f2" };

/** Built-in photos that the admin can replace (Images tab). */
export const IMAGE_SLOTS: { key: string; group: string; label: string; src: string }[] = [
  ...["electronics", "machinery", "beauty", "apparel", "packaging"].map((s) => ({ key: `industry-${s}`, group: "산업 분야 카드", label: s, src: `/home/photos/industry-${s}.webp` })),
  ...["port-aerial", "auto-factory", "container-ship", "engineer", "plant"].map((s) => ({ key: `news-${s}`, group: "뉴스 카드", label: s, src: `/home/photos/news-${s}.webp` })),
];

/** 2 = new first banner and the 8 core services (2026-12-28). */
const CONTENT_VERSION = 2;
/** Titles of the version 1 default cards. A card that still has its old title was never edited. */
const V1_CARDS: Record<string, string> = {
  "svc-china-factory": "중국 공장 발굴", "svc-china-sourcing": "중국 제품 소싱", "svc-china-oem": "OEM·ODM 제작", "svc-company-investigation": "중국 기업 조사",
  "svc-china-trade": "중국 무역 대행", "svc-pricing": "기업 구독 서비스", "svc-factory-inspection": "공장 실사 및 검수", "svc-matching": "기업 및 전문가 매칭",
};

/** Moves content saved with the version 1 defaults to the new ones. Anything an admin edited stays as it is. */
function upgradeContent(c: SiteContent, d: SiteContent): SiteContent {
  if ((c.contentVersion ?? 1) >= CONTENT_VERSION) return c;
  const slides = c.hero.slides.map((s) => {
    const fresh = d.hero.slides.find((x) => x.id === s.id);
    return s.id === "slide-1" && s.title1.ko === "중국 비즈니스의 모든 것," && s.title2.ko === "**NEXORA**에서 시작하세요." && fresh
      ? { ...fresh, enabled: s.enabled, bgImage: s.bgImage } : s;
  });
  const untouched = (s: { id: string; title: L10n }) => V1_CARDS[s.id] === s.title.ko;
  const replaces: Record<string, string> = { "svc-pricing": "svc-subscription-service", "svc-matching": "svc-business-communication" };
  let services = c.services.map((s) => {
    const fresh = untouched(s) && d.services.find((x) => x.id === (replaces[s.id] ?? s.id));
    return fresh ? { ...fresh, enabled: s.enabled, image: s.image } : s;
  });
  // Every card is one of the new defaults: use the default order too.
  if (services.length === d.services.length && services.every((s) => d.services.some((x) => x.id === s.id && x.title.ko === s.title.ko))) {
    services = d.services.map((x) => services.find((s) => s.id === x.id)!);
  }
  return { ...c, hero: { ...c.hero, slides }, services, contentVersion: CONTENT_VERSION };
}

export function defaultSiteContent(): SiteContent {
  const sections = Object.fromEntries(
    SECTION_KEYS.map((k) => [k, { visible: true, bgColor: null, bgImage: null, overlay: 60 } satisfies SectionSettings]),
  ) as Record<SectionKey, SectionSettings>;
  return {
    theme: { ...DEFAULT_THEME },
    hero: {
      mode: "globe",
      bgColor: null,
      bgImage: null,
      overlay: 55,
      showSearch: true,
      slides: [
        {
          id: "slide-1",
          enabled: true,
          eyebrow: P("Your Business Partner in China", "Your Business Partner in China"),
          title1: P("귀사의 중국 비즈니스,", "您的中国业务，"),
          title2: P("**넥소라**가 함께합니다.", "**NEXORA** 与您同行。"),
          desc: P("중국 기업 발굴부터 거래처 검증, 제품 소싱, OEM·ODM 제작, 비즈니스 커뮤니케이션 및 생산관리까지 지원합니다.", "从开发中国企业到合作方验证、产品采购、OEM·ODM定制、商务沟通及生产管理，全程为您提供支持。"),
          buttons: [btn("s1-b1", P("무료 상담 신청", "免费咨询"), "/consultation", "gold"), btn("s1-b2", P("중국 기업 찾기", "寻找中国企业"), "/companies", "ghost"), btn("s1-b3", P("서비스 알아보기", "了解服务"), "/services", "ghost")],
          bgImage: null,
        },
        {
          id: "slide-2",
          enabled: true,
          eyebrow: P("Sourcing · OEM · ODM", "Sourcing · OEM · ODM"),
          title1: P("중국 공장 발굴부터", "从寻找中国工厂"),
          title2: P("**OEM·ODM 생산**까지", "到**OEM·ODM生产**"),
          desc: P("품목, 수량, 목표 단가를 알려주시면 후보 제조업체를 찾아 같은 기준으로 비교해 드립니다.", "告诉我们品类、数量和目标单价，我们为您寻找候选工厂并按统一标准进行比较。"),
          buttons: [btn("s2-b1", P("OEM·ODM 알아보기", "了解OEM·ODM"), "/china-oem", "gold"), btn("s2-b2", P("소싱 신청하기", "申请采购"), "/china-sourcing", "ghost")],
          bgImage: null,
        },
        {
          id: "slide-3",
          enabled: true,
          eyebrow: P("Verify before you trade", "Verify before you trade"),
          title1: P("거래 전에 확인하는", "交易之前先核实"),
          title2: P("**중국 기업 조사**", "**中国企业调查**"),
          desc: P("등록 정보와 위험 요소 확인부터 공장 실사까지, 거래 전에 필요한 정보를 정리해 드립니다.", "从工商信息、风险因素核查到验厂，为您整理交易前所需的信息。"),
          buttons: [btn("s3-b1", P("기업 조사 신청", "申请企业调查"), "/company-investigation", "gold"), btn("s3-b2", P("서비스 가격 보기", "查看服务价格"), "/pricing", "ghost")],
          bgImage: null,
        },
      ],
    },
    sections,
    services: HOME_SERVICE_CARDS.map((s) => ({
      id: `svc-${s.href.replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}`,
      enabled: true,
      title: s.title,
      desc: s.desc,
      href: s.href,
      icon: s.icon,
      art: s.art,
      image: null,
    })),
    contactButtons: [btn("c-b1", P("무료 상담 신청", "免费咨询"), "/consultation", "gold"), btn("c-b2", P("고객센터", "客服中心"), "/support", "ghost")],
    floatingButtons: true,
    images: {},
    banners: [],
    updatedAt: null,
    contentVersion: CONTENT_VERSION,
  };
}

/** Fills fields added in later versions so older stored content keeps working. */
export function normalizeSiteContent(c: Partial<SiteContent> | undefined): SiteContent {
  const d = defaultSiteContent();
  if (!c) return d;
  return upgradeContent({
    ...d,
    ...c,
    contentVersion: c.contentVersion ?? 1,
    theme: { ...d.theme, ...c.theme },
    hero: { ...d.hero, ...c.hero },
    sections: Object.fromEntries(SECTION_KEYS.map((k) => [k, { ...d.sections[k], ...c.sections?.[k] }])) as SiteContent["sections"],
    // Service cards became photo-free icon cards; drop the old built-in photos stored by earlier versions.
    services: (c.services ?? d.services).map((s) => ({ ...s, art: s.art ?? d.services.find((x) => x.id === s.id)?.art ?? null, image: s.image && !s.image.startsWith("/home/photos/service-") ? s.image : null })),
    images: { ...c.images },
    banners: c.banners ?? [],
  }, d);
}
