import { getTranslations, setRequestLocale } from "next-intl/server";
import { ArrowRight, Check } from "lucide-react";
import { Link } from "@/i18n/routing";
import { HeroSearch } from "@/components/home/HeroSearch";
import { HeroGlobe } from "@/components/home/HeroGlobe";
import { HeroSlider, ScrollCue } from "@/components/home/HeroSlider";
import { NewsCarousel } from "@/components/home/NewsCarousel";
import { FloatingActions } from "@/components/home/FloatingActions";
import { POST_CATEGORIES } from "@/lib/demo/content";
import { Icon } from "@/components/Icon";
import { AUDIENCES } from "@/lib/audience";
import { CompanyCard } from "@/components/CompanyCard";
import { FaqList } from "@/components/Faq";
import { categories, categoryBySlug, faqs, featuredCompanies, plans, publishedPosts, siteContent, slotImage } from "@/lib/repo";
import { AdBannerSlot, Highlight, SectionBackground, SiteButtonLink, sectionBgStyle } from "@/components/site/SiteBlocks";
import type { HeroSlide } from "@/lib/site/types";
import { getCurrentUser } from "@/lib/auth";
import { pageMeta } from "@/lib/seo";
import { cn, formatKRW, tr } from "@/lib/utils";
import { ready } from "@/lib/demo/store";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  await ready();
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "meta" });
  return pageMeta({ locale, path: "/", title: t("defaultTitle"), description: t("defaultDescription") });
}

const HOME_FAQ_IDS = ["f1", "f2", "f3", "f4", "f5"];
const INSIGHT_TABS = [
  { key: "trade", category: "trade-practice" },
  { key: "market", category: "market-trends" },
  { key: "exhibition", category: "exhibitions" },
  { key: "import", category: "import-guide" },
  { key: "oem", category: "oem-odm" },
] as const;
const INDUSTRY_HIGHLIGHTS = ["electronics", "machinery", "beauty", "apparel", "packaging"];
const NEWS_ART = ["port-aerial", "auto-factory", "container-ship", "engineer", "plant"];

// Literal class names so Tailwind keeps them: slide k's backdrop shows when #hero-backdrops has data-active=k.
const BACKDROP_ACTIVE = [
  "group-data-[active='0']/bd:opacity-100", "group-data-[active='1']/bd:opacity-100", "group-data-[active='2']/bd:opacity-100", "group-data-[active='3']/bd:opacity-100",
  "group-data-[active='4']/bd:opacity-100", "group-data-[active='5']/bd:opacity-100", "group-data-[active='6']/bd:opacity-100", "group-data-[active='7']/bd:opacity-100",
];

/** Reference-style heading: large English display word with the Korean/Chinese title under it. */
function HomeHeading({ en, title, desc, align = "center", light = false, className }: { en: string; title: string; desc?: string; align?: "left" | "center"; light?: boolean; className?: string }) {
  return (
    <div className={cn("mb-12", align === "center" && "mx-auto max-w-2xl text-center", className)}>
      <h2>
        <span className={cn("block text-[32px] font-extrabold leading-none tracking-tight md:text-[48px]", light ? "text-white" : "text-navy")}>{en}</span>
        <span className={cn("mt-3 block text-[17px] font-bold md:text-[19px]", light ? "text-gold" : "text-gold-dark")}>{title}</span>
      </h2>
      {desc && <p className={cn("mt-3 text-[15.5px] leading-7", light ? "text-white/70" : "text-ink-muted")}>{desc}</p>}
    </div>
  );
}

export default async function HomePage({ params }: { params: Promise<{ locale: string }> }) {
  await ready();
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("home");
  const tp = await getTranslations("pricing");
  const tc = await getTranslations("common");
  const user = await getCurrentUser();
  const featured = featuredCompanies();
  const posts = publishedPosts().slice(0, 8);
  const homeFaqs = faqs().filter((f) => HOME_FAQ_IDS.includes(f.id));
  const paidPlans = plans().filter((p) => p.code !== "FREE");

  const site = siteContent();
  const sec = site.sections;
  const enabledSlides = site.hero.slides.filter((x) => x.enabled);
  const slides = enabledSlides.length ? enabledSlides : site.hero.slides.slice(0, 1);
  const L = (v: { ko: string; zh: string }) => tr(v, locale) || v.ko;

  const slideCopy = (sl: HeroSlide, n: number) => {
    const Heading = n === 0 ? "h1" : "p";
    const buttons = sl.buttons.filter((b) => b.enabled);
    return (
      <div data-testid="hero-slide">
        {L(sl.eyebrow) && <p className="eyebrow mb-5 text-gold">{L(sl.eyebrow)}</p>}
        <Heading className="max-w-3xl text-[34px] font-extrabold leading-[1.18] tracking-tight text-white md:text-[56px]">
          {L(sl.title1)}{L(sl.title1) && L(sl.title2) && <br />}<Highlight text={L(sl.title2)} />
        </Heading>
        {L(sl.desc) && <p className="mt-6 max-w-xl text-[16.5px] leading-8 text-white/75 md:text-lg">{L(sl.desc)}</p>}
        {buttons.length > 0 && (
          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
            {buttons.map((b) => <SiteButtonLink key={b.id} b={b} locale={locale} arrow />)}
          </div>
        )}
      </div>
    );
  };

  return (
    <>
      {/* HERO */}
      <section className="relative isolate overflow-hidden bg-navy-900 text-white" data-testid="home-hero" data-hero-mode={site.hero.mode} style={site.hero.mode === "color" && site.hero.bgColor ? { backgroundColor: site.hero.bgColor } : undefined}>
        {site.hero.mode === "globe" && <HeroGlobe />}
        {site.hero.mode === "image" && site.hero.bgImage && (
          <div aria-hidden className="absolute inset-0 -z-10">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={site.hero.bgImage} alt="" className="h-full w-full object-cover" />
            <div className="absolute inset-0 bg-navy-900" style={{ opacity: site.hero.overlay / 100 }} />
          </div>
        )}
        {slides.some((x) => x.bgImage) && (
          <div id="hero-backdrops" data-active="0" aria-hidden className="group/bd absolute inset-0 -z-[5]">
            {slides.map((x, k) => x.bgImage && (
              <div key={x.id} className={cn("absolute inset-0 opacity-0 transition-opacity duration-700", BACKDROP_ACTIVE[k])}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={x.bgImage} alt="" className="h-full w-full object-cover" />
                <div className="absolute inset-0 bg-navy-900" style={{ opacity: site.hero.overlay / 100 }} />
              </div>
            ))}
          </div>
        )}
        <div className="container relative flex min-h-[640px] flex-col justify-center py-16 md:min-h-[760px] md:py-24">
          <HeroSlider
            slides={slides.map(slideCopy)}
            labels={{ prev: t("heroPrev"), next: t("heroNext"), pause: t("heroPause"), play: t("heroPlay"), slide: t("heroSlide"), scroll: t("scroll") }}
          >
            {site.hero.showSearch && <div className="mt-10 max-w-3xl"><HeroSearch /></div>}
          </HeroSlider>
        </div>
        <ScrollCue label={t("scroll")} />
      </section>

      <AdBannerSlot placement="home_top" locale={locale} className="container pt-10" />

      {/* SERVICES */}
      {sec.services.visible && (
      <section className="section relative isolate bg-white" style={sectionBgStyle(sec.services)} data-section="services">
        <SectionBackground bg={sec.services} tone="light" />
        <div className="container">
          <HomeHeading en="SERVICE" title={t("servicesTitle")} desc={t("servicesDesc")} />
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {site.services.filter((s) => s.enabled).map((s, n) => (
              <Link key={s.id} href={s.href} data-testid="service-card" className="group relative flex min-h-[380px] flex-col overflow-hidden rounded-2xl border border-white/5 bg-navy-900 p-7 transition-all duration-500 hover:-translate-y-1 hover:border-gold/40 hover:shadow-lift">
                {/* Optional admin photo; by default the cards show a 3D object, or the icon when there is none. */}
                {s.image && (
                  <>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={s.image} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover opacity-60 transition-transform duration-700 ease-out group-hover:scale-105 motion-reduce:transition-none" />
                    <span aria-hidden className="absolute inset-0 bg-gradient-to-t from-navy-900 via-navy-900/70 to-navy-900/30" />
                  </>
                )}
                {/* fine dot grid + soft gold glow behind the object */}
                <span aria-hidden className="svc-grid absolute inset-0 bg-[radial-gradient(rgb(255_255_255/0.08)_1px,transparent_1px)] [background-size:16px_16px] [mask-image:linear-gradient(160deg,black,transparent_75%)]" />
                <span aria-hidden className="svc-glow absolute -right-20 -top-20 h-56 w-56 rounded-full bg-gold/15 blur-3xl transition-colors duration-500 group-hover:bg-gold/25" style={{ animationDelay: `${-n * 2.3}s` }} />
                <span aria-hidden className="svc-sweep absolute inset-0 bg-[linear-gradient(115deg,transparent_40%,rgb(var(--c-gold)/0.08)_50%,transparent_60%)] bg-[length:250%_100%]" style={{ animationDelay: `${-n * 1.1}s` }} />
                <span aria-hidden className="absolute inset-x-7 top-0 h-px origin-left scale-x-[0.25] bg-gradient-to-r from-gold to-transparent transition-transform duration-500 group-hover:scale-x-100" />
                <span className="relative font-mono text-sm tracking-widest text-white/40">{String(n + 1).padStart(2, "0")}</span>
                {s.image || !s.art ? (
                  <span className="relative mt-5 grid h-14 w-14 place-items-center rounded-full border border-gold/40 text-gold transition-colors duration-300 group-hover:bg-gold group-hover:text-navy-900"><Icon name={s.icon} className="h-6 w-6 [stroke-width:1.5]" /></span>
                ) : (
                  <span aria-hidden className="relative mx-auto mt-1 block h-48 w-48 transition-transform duration-700 ease-out group-hover:-translate-y-1 group-hover:scale-110 motion-reduce:transform-none">
                    <span className="svc-shadow absolute inset-x-8 -bottom-1 h-5 rounded-[50%] bg-gold/25 blur-lg" style={{ animationDelay: `${-n * 0.9}s` }} />
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={`/home/3d/${s.art}.webp`} alt="" width={640} height={640} loading="lazy" decoding="async" draggable={false} className="svc-float relative h-full w-full select-none object-contain" style={{ animationDelay: `${-n * 0.9}s` }} />
                  </span>
                )}
                <span className="relative mt-auto pt-6">
                  <span className="block text-[19px] font-bold text-white">{L(s.title)}</span>
                  <span className="mt-2 block text-sm leading-6 text-white/60">{L(s.desc)}</span>
                  <span className="mt-5 inline-flex items-center gap-1 text-sm font-semibold text-gold">{tc("viewDetail")}<ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" aria-hidden /></span>
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>
      )}

      {/* AUDIENCE: customer type → fitting services */}
      {sec.audience.visible && (
      <section className="section relative isolate bg-navy text-white" style={sectionBgStyle(sec.audience)} data-section="audience">
        <SectionBackground bg={sec.audience} tone="dark" />
        <div className="container">
          <HomeHeading en="FOR YOU" title={t("audienceTitle")} desc={t("audienceDesc")} light />
          <ul className="grid gap-px overflow-hidden rounded-2xl bg-white/10 sm:grid-cols-2 lg:grid-cols-3">
            {AUDIENCES.map((a) => (
              <li key={a.slug} className="bg-navy">
                <Link href={`/solutions/${a.slug}`} data-testid="audience-card" className="group flex h-full items-start gap-5 p-7 transition-colors hover:bg-white/[0.04]">
                  <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full border border-gold/40 text-gold transition-colors group-hover:bg-gold group-hover:text-navy-900"><Icon name={a.icon} className="h-5 w-5 [stroke-width:1.5]" /></span>
                  <span className="min-w-0 flex-1">
                    <span className="block break-keep text-[17px] font-bold leading-snug text-white">{tr(a.title, locale)}</span>
                    <span className="mt-2 block break-keep text-sm leading-6 text-white/60">{tr(a.desc, locale)}</span>
                    <span className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-gold">{t("audienceCta")}<ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" aria-hidden /></span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>
      )}

      {/* INDUSTRIES */}
      {sec.industries.visible && (
      <section className="section relative isolate bg-surface" style={sectionBgStyle(sec.industries)} data-section="industries">
        <SectionBackground bg={sec.industries} tone="light" />
        <div className="container">
          <HomeHeading en="INDUSTRIES" title={t("industriesTitle")} desc={t("industriesDesc")} />
          <ul className="-mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-2 [scrollbar-width:none] md:mx-0 md:h-[480px] md:overflow-visible md:px-0 md:pb-0 [&::-webkit-scrollbar]:hidden" data-testid="industry-showcase">
            {INDUSTRY_HIGHLIGHTS.filter((slug) => categoryBySlug(slug) && !categoryBySlug(slug)!.hidden).map((slug) => {
              const c = categoryBySlug(slug)!;
              return (
                <li key={slug} className="w-[72%] shrink-0 snap-start sm:w-[44%] md:w-auto md:flex-1 md:transition-[flex-grow] md:duration-500 md:ease-out md:hover:flex-[2.2]">
                  <Link href={`/companies?category=${slug}`} className="group relative block h-[380px] overflow-hidden rounded-2xl bg-navy-900 md:h-full">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={slotImage(`industry-${slug}`, `/home/photos/industry-${slug}.webp`)} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-105" />
                    <span className="absolute inset-0 bg-gradient-to-t from-navy-900/95 via-navy-900/20 to-transparent" />
                    <span className="absolute inset-x-0 bottom-0 p-6">
                      <span className="mb-3 grid h-10 w-10 place-items-center rounded-full border border-gold/50 text-gold"><Icon name={c.icon} className="h-5 w-5" /></span>
                      <span className="block text-[19px] font-bold text-white">{tr(c.name, locale)}</span>
                      <span className="mt-2 inline-flex items-center gap-1 text-sm font-semibold text-gold">{t("industryCta")}<ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" aria-hidden /></span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
          <div className="mt-10">
            <p className="mb-4 text-center text-sm font-semibold text-ink-muted">{t("industriesAll")}</p>
            <ul className="flex flex-wrap justify-center gap-2">
              {categories().map((c) => (
                <li key={c.slug}>
                  <Link href={`/companies?category=${c.slug}`} className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-line bg-white px-4 text-[13.5px] font-semibold text-navy transition-colors hover:border-gold hover:text-primary">
                    <Icon name={c.icon} className="h-4 w-4 text-gold-dark" />{tr(c.name, locale)}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>
      )}

      <AdBannerSlot placement="home_middle" locale={locale} className="container py-10" />

      {/* FEATURED */}
      {sec.featured.visible && (
      <section className="section relative isolate bg-white" style={sectionBgStyle(sec.featured)} data-section="featured">
        <SectionBackground bg={sec.featured} tone="light" />
        <div className="container">
          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <HomeHeading en="FEATURED" title={t("featuredTitle")} desc={t("featuredDesc")} align="left" className="mb-0" />
            <Link href="/companies" className="btn-outline btn-sm self-start md:self-auto">{tc("more")}<ArrowRight className="h-4 w-4" aria-hidden /></Link>
          </div>
          {featured.length ? (
            <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {featured.map((c) => <CompanyCard key={c.slug} c={c} favorited={!!user?.favorites.includes(c.slug)} />)}
            </div>
          ) : (
            <p className="mt-10 text-ink-muted">{t("featuredEmpty")}</p>
          )}
        </div>
      </section>
      )}

      {/* PROCESS */}
      {sec.process.visible && (
      <section className="section relative isolate bg-navy text-white" style={sectionBgStyle(sec.process)} data-section="process">
        <SectionBackground bg={sec.process} tone="dark" />
        <div className="container">
          <HomeHeading en="PROCESS" title={t("processTitle")} light />
          <ol className="grid gap-px overflow-hidden rounded-xl bg-white/10 sm:grid-cols-2 lg:grid-cols-6">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <li key={n} className="bg-navy p-6">
                <span className="font-mono text-sm font-bold text-gold">0{n}</span>
                <h3 className="mt-3 text-[16px] font-bold text-white">{t(`process.s${n}`)}</h3>
                <p className="mt-2 text-sm leading-6 text-white/65">{t(`process.s${n}d`)}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>
      )}

      {/* PLANS */}
      {sec.plans.visible && (
      <section className="section relative isolate bg-surface" style={sectionBgStyle(sec.plans)} data-section="plans">
        <SectionBackground bg={sec.plans} tone="light" />
        <div className="container">
          <HomeHeading en="SUBSCRIPTION" title={t("plansTitle")} desc={t("plansDesc")} />
          <div className="grid gap-5 md:grid-cols-3">
            {paidPlans.map((p) => {
              const hi = p.code === "BUSINESS";
              return (
                <div key={p.code} className={`card relative flex flex-col p-7 ${hi ? "border-navy ring-1 ring-navy" : ""}`}>
                  {hi && <span className="absolute -top-3 left-7 rounded-full bg-gold px-3 py-0.5 text-xs font-bold text-navy-900">RECOMMENDED</span>}
                  <h3 className="text-sm font-bold tracking-[0.18em] text-gold-dark">{p.code}</h3>
                  <p className="mt-3 text-3xl font-extrabold text-navy">{formatKRW(p.price, locale)}<span className="text-base font-medium text-ink-subtle">{tp("perMonth")}</span></p>
                  <ul className="mt-6 grid flex-1 gap-2.5 text-[15px]">
                    {p.features.map((f, i) => <li key={i} className="flex gap-2"><Check className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden />{tr(f, locale)}</li>)}
                  </ul>
                  <Link href="/pricing" className={`${hi ? "btn-navy" : "btn-outline"} mt-7`}>{tp("subscribe")}</Link>
                </div>
              );
            })}
          </div>
          <p className="mt-6 text-center text-sm text-ink-subtle">{tp("vatNote")} {tp("extraNote")}</p>
        </div>
      </section>
      )}

      {/* NEWS */}
      {sec.news.visible && (
      <section className="section relative isolate overflow-hidden bg-white" style={sectionBgStyle(sec.news)} data-section="news">
        <SectionBackground bg={sec.news} tone="light" />
        <div className="container">
          <HomeHeading en="NEWS & INSIGHTS" title={t("insightsTitle")} desc={t("insightsDesc")} />
          <div className="mb-8 flex flex-wrap justify-center gap-2">
            {INSIGHT_TABS.map((tab) => (
              <Link key={tab.key} href={tab.key === "exhibition" ? "/exhibitions" : `/insights?category=${tab.category}`} className="min-h-[40px] rounded-full border border-line px-4 py-2 text-sm font-semibold text-navy hover:border-gold hover:text-primary">
                {t(`insightsTabs.${tab.key}`)}
              </Link>
            ))}
          </div>
          <NewsCarousel prev={t("newsPrev")} next={t("newsNext")}>
            {posts.map((p, idx) => {
              const cat = POST_CATEGORIES.find((c) => c.slug === p.category);
              return (
                <Link key={p.slug} href={`/insights/${p.slug}`} data-card className="group flex w-[82%] shrink-0 snap-start flex-col overflow-hidden rounded-2xl border border-line bg-white transition-shadow hover:shadow-lift sm:w-[46%] lg:w-[calc((100%-40px)/3)]">
                  <span className="relative block aspect-[16/10] overflow-hidden bg-navy-900">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={slotImage(`news-${NEWS_ART[idx % NEWS_ART.length]}`, `/home/photos/news-${NEWS_ART[idx % NEWS_ART.length]}.webp`)} alt="" loading="lazy" className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105" />
                    <span className="absolute left-4 top-4 rounded-full bg-navy-900/80 px-3 py-1 text-xs font-semibold text-gold backdrop-blur">{cat ? tr(cat.name, locale) : p.category}</span>
                  </span>
                  <span className="flex flex-1 flex-col p-6">
                    <span className="text-[17px] font-bold leading-snug text-navy group-hover:text-primary">{tr(p.title, locale)}</span>
                    <span className="mt-3 line-clamp-2 text-sm leading-6 text-ink-muted">{tr(p.excerpt, locale)}</span>
                    {p.publishedAt && <span className="mt-auto pt-4 font-mono text-xs text-ink-subtle">{p.publishedAt.slice(0, 10).replaceAll("-", ".")}</span>}
                  </span>
                </Link>
              );
            })}
          </NewsCarousel>
          <div className="mt-4 text-center">
            <Link href="/insights" className="inline-flex min-h-[44px] items-center gap-1 text-sm font-semibold text-primary hover:text-gold-dark">{t("newsMore")}<ArrowRight className="h-4 w-4" aria-hidden /></Link>
          </div>
        </div>
      </section>
      )}

      {/* FAQ */}
      {sec.faq.visible && (
      <section className="section relative isolate bg-surface" style={sectionBgStyle(sec.faq)} data-section="faq">
        <SectionBackground bg={sec.faq} tone="light" />
        <div className="container max-w-3xl">
          <HomeHeading en="FAQ" title={t("faqTitle")} />
          <FaqList items={homeFaqs.map((f) => ({ q: tr(f.q, locale), a: tr(f.a, locale) }))} />
        </div>
      </section>
      )}

      <AdBannerSlot placement="home_bottom" locale={locale} className="container pb-10" />

      {/* CONTACT BAND */}
      {sec.contact.visible && (
      <section className="relative isolate overflow-hidden bg-navy-900" style={sectionBgStyle(sec.contact)} data-section="contact">
        <SectionBackground bg={sec.contact} tone="dark" />
        <div aria-hidden className="absolute inset-0 bg-[radial-gradient(rgb(var(--c-gold)/0.18)_1px,transparent_1px)] [background-size:18px_18px] [mask-image:radial-gradient(ellipse_at_85%_50%,black_10%,transparent_65%)]" />
        <div aria-hidden className="absolute -right-24 top-1/2 h-[420px] w-[420px] -translate-y-1/2 rounded-full border border-gold/25" />
        <div aria-hidden className="absolute -right-6 top-1/2 h-[260px] w-[260px] -translate-y-1/2 rounded-full border border-gold/15" />
        <div className="container relative flex flex-col items-start justify-between gap-8 py-20 md:flex-row md:items-center">
          <div>
            <p className="eyebrow mb-4 text-gold">{t("contactEyebrow")}</p>
            <h2 className="text-[26px] font-extrabold leading-snug text-white md:text-[34px]">{t("ctaTitle1")}<br /><span className="text-gold">{t("ctaTitle2")}</span></h2>
            <p className="mt-4 text-white/75">{t("contactSub")}</p>
            <p className="mt-1 text-sm text-white/55">{t("ctaDesc")}</p>
          </div>
          <div className="flex shrink-0 flex-col gap-3 sm:flex-row" data-testid="contact-buttons">
            {site.contactButtons.filter((b) => b.enabled).map((b) => <SiteButtonLink key={b.id} b={b} locale={locale} className="px-8" arrow />)}
          </div>
        </div>
      </section>
      )}
      {site.floatingButtons && <FloatingActions consult={t("floatConsult")} top={t("floatTop")} />}
    </>
  );
}
