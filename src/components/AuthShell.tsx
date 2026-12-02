export function AuthShell({ title, desc, children, wide = false }: { title: string; desc: string; children: React.ReactNode; wide?: boolean }) {
  return (
    <div className="bg-surface py-12 md:py-20">
      <div className={`container ${wide ? "max-w-2xl" : "max-w-md"}`}>
        <div className="card p-6 md:p-8">
          <p className="eyebrow mb-2">NEXORA</p>
          <h1 className="text-2xl font-extrabold">{title}</h1>
          <p className="mb-6 mt-1 text-ink-muted">{desc}</p>
          {children}
        </div>
      </div>
    </div>
  );
}
