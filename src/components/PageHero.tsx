/** Charcoal page header with a gold eyebrow, shared by the content pages. */
export function PageHero({ eyebrow, title, desc, children }: { eyebrow: string; title: string; desc?: string; children?: React.ReactNode }) {
  return (
    <div className="relative overflow-hidden bg-navy-900 text-white">
      <span aria-hidden className="absolute inset-0 bg-[radial-gradient(rgb(255_255_255/0.07)_1px,transparent_1px)] [background-size:18px_18px] [mask-image:linear-gradient(100deg,black_10%,transparent_70%)]" />
      <span aria-hidden className="absolute -right-24 -top-32 h-[380px] w-[380px] rounded-full bg-gold/10 blur-3xl" />
      <div className="container relative py-14">
        <p className="eyebrow mb-3 text-gold">{eyebrow}</p>
        <h1 className="break-keep text-[30px] font-extrabold leading-tight text-white md:text-[40px]">{title}</h1>
        {desc && <p className="mt-3 max-w-2xl break-keep leading-7 text-white/70">{desc}</p>}
        {children}
      </div>
    </div>
  );
}
