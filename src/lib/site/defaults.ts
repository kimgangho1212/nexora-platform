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
          title1: P("중국 비즈니스의 모든 것,", "中国业务的一切，"),
          title2: P("**NEXORA**에서 시작하세요.", "从 **NEXORA** 开始。"),
          desc: P("중국 기업 발굴부터 제품 소싱, OEM·ODM 생산, 기업 조사 및 무역 업무까지 한 곳에서 해결하세요.", "从开发中国企业到产品采购、OEM·ODM生产、企业调查及贸易业务，一站式解决。"),
          buttons: [btn("s1-b1", P("중국 기업 찾기", "寻找中国企业"), "/companies", "gold"), btn("s1-b2", P("무료 상담 신청", "免费咨询"), "/consultation", "ghost")],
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
  };
}

/** Fills fields added in later versions so older stored content keeps working. */
export function normalizeSiteContent(c: Partial<SiteContent> | undefined): SiteContent {
  const d = defaultSiteContent();
  if (!c) return d;
  return {
    ...d,
    ...c,
    theme: { ...d.theme, ...c.theme },
    hero: { ...d.hero, ...c.hero },
    sections: Object.fromEntries(SECTION_KEYS.map((k) => [k, { ...d.sections[k], ...c.sections?.[k] }])) as SiteContent["sections"],
    // Service cards became photo-free icon cards; drop the old built-in photos stored by earlier versions.
    services: (c.services ?? d.services).map((s) => ({ ...s, art: s.art ?? d.services.find((x) => x.id === s.id)?.art ?? null, image: s.image && !s.image.startsWith("/home/photos/service-") ? s.image : null })),
    images: { ...c.images },
    banners: c.banners ?? [],
  };
}
