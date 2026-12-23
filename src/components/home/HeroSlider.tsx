"use client";

import { ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import { useCallback, useEffect, useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";

const INTERVAL = 7000;

type Labels = { prev: string; next: string; pause: string; play: string; slide: string; scroll: string };

/**
 * Full-bleed hero copy slider: stacked slides that cross-fade,
 * "01 / 03" counter with progress bar, prev / pause / next and side dots.
 * Autoplay is off for prefers-reduced-motion and pauses on focus.
 */
export function HeroSlider({ slides, labels, children }: { slides: ReactNode[]; labels: Labels; children?: ReactNode }) {
  const [i, setI] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [hold, setHold] = useState(false);
  const n = slides.length;
  const go = useCallback((k: number) => setI(((k % n) + n) % n), [n]);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) setPlaying(false);
  }, []);
  // Per-slide background images live outside the slider (full-bleed); tell them which slide is active.
  useEffect(() => {
    const el = document.getElementById("hero-backdrops");
    if (el) el.dataset.active = String(i);
  }, [i]);
  useEffect(() => {
    if (!playing || hold) return;
    const id = setTimeout(() => go(i + 1), INTERVAL);
    return () => clearTimeout(id);
  }, [i, playing, hold, go]);

  const pad = (k: number) => String(k).padStart(2, "0");
  const running = playing && !hold;

  return (
    <div
      className="relative"
      onFocusCapture={() => setHold(true)}
      onBlurCapture={() => setHold(false)}
      aria-roledescription="carousel"
    >
      <div className="grid">
        {slides.map((s, k) => (
          <div
            key={k}
            role="group"
            aria-roledescription="slide"
            aria-label={`${labels.slide} ${k + 1} / ${n}`}
            aria-hidden={k !== i}
            inert={k !== i}
            className={cn(
              "[grid-area:1/1] transition-all duration-700 ease-out motion-reduce:transition-none",
              k === i ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-3 opacity-0",
            )}
          >
            {s}
          </div>
        ))}
      </div>

      {children}

      {/* controls */}
      <div className="mt-10 flex items-center gap-4 text-white md:mt-14" data-testid="hero-controls">
        <span className="font-mono text-sm tabular-nums tracking-wider">
          <span className="font-bold text-gold">{pad(i + 1)}</span>
          <span className="text-white/50"> / {pad(n)}</span>
        </span>
        <span className="relative h-px w-24 overflow-hidden bg-white/20 sm:w-36">
          <span
            key={`${i}-${running}`}
            className={cn("absolute inset-y-0 left-0 bg-gold", running ? "hero-progress" : "")}
            style={running ? { animationDuration: `${INTERVAL}ms` } : { width: `${((i + 1) / n) * 100}%` }}
          />
        </span>
        <div className="flex items-center gap-1">
          <button type="button" onClick={() => go(i - 1)} aria-label={labels.prev} className="grid h-11 w-11 place-items-center rounded-full border border-white/20 text-white/85 transition-colors hover:border-gold hover:text-gold">
            <ChevronLeft className="h-4 w-4" aria-hidden />
          </button>
          <button type="button" onClick={() => setPlaying((p) => !p)} aria-label={playing ? labels.pause : labels.play} data-testid="hero-pause" className="grid h-11 w-11 place-items-center rounded-full border border-white/20 text-white/85 transition-colors hover:border-gold hover:text-gold">
            {playing ? <Pause className="h-4 w-4" aria-hidden /> : <Play className="h-4 w-4" aria-hidden />}
          </button>
          <button type="button" onClick={() => go(i + 1)} aria-label={labels.next} data-testid="hero-next" className="grid h-11 w-11 place-items-center rounded-full border border-white/20 text-white/85 transition-colors hover:border-gold hover:text-gold">
            <ChevronRight className="h-4 w-4" aria-hidden />
          </button>
        </div>
      </div>

      {/* side dots (desktop) */}
      <div className="absolute -right-2 top-1/2 hidden -translate-y-1/2 flex-col gap-3 xl:-right-10 xl:flex">
        {slides.map((_, k) => (
          <button
            key={k}
            type="button"
            onClick={() => go(k)}
            aria-label={`${labels.slide} ${k + 1}`}
            aria-current={k === i}
            className="grid h-6 w-6 place-items-center"
          >
            <span className={cn("block rounded-full transition-all", k === i ? "h-6 w-1.5 bg-gold" : "h-1.5 w-1.5 bg-white/40 hover:bg-white/80")} />
          </button>
        ))}
      </div>
    </div>
  );
}

export function ScrollCue({ label }: { label: string }) {
  return (
    <div aria-hidden className="absolute bottom-6 left-1/2 hidden -translate-x-1/2 flex-col items-center gap-2 text-[10px] font-semibold tracking-[0.3em] text-white/50 md:flex">
      {label}
      <span className="relative h-10 w-px overflow-hidden bg-white/15"><span className="scroll-cue absolute left-0 top-0 h-4 w-px bg-gold" /></span>
    </div>
  );
}
