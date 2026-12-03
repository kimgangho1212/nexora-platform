"use client";

import { useEffect, useRef } from "react";

/**
 * Slow "trade network" behind the home hero: drifting nodes, thin links and
 * a few gold pulses travelling along them. Canvas only, ~70 nodes max.
 * Pauses when off screen or the tab is hidden; draws one still frame for
 * prefers-reduced-motion.
 */
export function HeroBackground() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const GOLD = "194,161,95";
    const LINK = 150;

    type Node = { x: number; y: number; vx: number; vy: number; r: number; gold: boolean };
    type Pulse = { a: number; b: number; t: number; speed: number };
    let nodes: Node[] = [];
    let pulses: Pulse[] = [];
    let w = 0, h = 0, raf = 0, running = false, last = 0;

    function resize() {
      const rect = canvas!.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = rect.width; h = rect.height;
      canvas!.width = Math.round(w * dpr); canvas!.height = Math.round(h * dpr);
      ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = Math.max(22, Math.min(72, Math.round((w * h) / 15000)));
      nodes = Array.from({ length: count }, () => ({
        x: Math.random() * w, y: Math.random() * h,
        vx: (Math.random() - 0.5) * 0.18, vy: (Math.random() - 0.5) * 0.18,
        r: Math.random() < 0.18 ? 2.2 : 1.3, gold: Math.random() < 0.35,
      }));
      pulses = [];
    }

    function spawnPulse() {
      for (let tries = 0; tries < 8; tries++) {
        const a = Math.floor(Math.random() * nodes.length), b = Math.floor(Math.random() * nodes.length);
        if (a === b) continue;
        const d = Math.hypot(nodes[a].x - nodes[b].x, nodes[a].y - nodes[b].y);
        if (d < LINK && d > 40) { pulses.push({ a, b, t: 0, speed: 0.4 + Math.random() * 0.3 }); return; }
      }
    }

    function draw(dt: number) {
      ctx!.clearRect(0, 0, w, h);
      for (const n of nodes) {
        n.x += n.vx * dt; n.y += n.vy * dt;
        if (n.x < -20) n.x = w + 20; else if (n.x > w + 20) n.x = -20;
        if (n.y < -20) n.y = h + 20; else if (n.y > h + 20) n.y = -20;
      }
      ctx!.lineWidth = 1;
      for (let i = 0; i < nodes.length; i++) {
        for (let j = i + 1; j < nodes.length; j++) {
          const a = nodes[i], b = nodes[j];
          const d = Math.hypot(a.x - b.x, a.y - b.y);
          if (d > LINK) continue;
          const alpha = (1 - d / LINK) * 0.34;
          ctx!.strokeStyle = a.gold && b.gold ? `rgba(${GOLD},${alpha * 1.4})` : `rgba(255,255,255,${alpha * 0.6})`;
          ctx!.beginPath(); ctx!.moveTo(a.x, a.y); ctx!.lineTo(b.x, b.y); ctx!.stroke();
        }
      }
      for (const n of nodes) {
        ctx!.fillStyle = n.gold ? `rgba(${GOLD},0.85)` : "rgba(255,255,255,0.5)";
        ctx!.beginPath(); ctx!.arc(n.x, n.y, n.r, 0, Math.PI * 2); ctx!.fill();
      }
      pulses = pulses.filter((p) => p.t <= 1);
      for (const p of pulses) {
        p.t += (p.speed * dt) / 60;
        const a = nodes[p.a], b = nodes[p.b];
        const x = a.x + (b.x - a.x) * p.t, y = a.y + (b.y - a.y) * p.t;
        const g = ctx!.createRadialGradient(x, y, 0, x, y, 9);
        g.addColorStop(0, `rgba(${GOLD},0.9)`); g.addColorStop(1, `rgba(${GOLD},0)`);
        ctx!.fillStyle = g; ctx!.beginPath(); ctx!.arc(x, y, 9, 0, Math.PI * 2); ctx!.fill();
      }
    }

    function frame(now: number) {
      const dt = Math.min(3, last ? (now - last) / 16.67 : 1);
      last = now;
      if (pulses.length < 6 && Math.random() < 0.03) spawnPulse();
      draw(dt);
      if (running) raf = requestAnimationFrame(frame);
    }
    function start() { if (running || reduce) return; running = true; last = 0; raf = requestAnimationFrame(frame); }
    function stop() { running = false; cancelAnimationFrame(raf); }

    resize();
    if (reduce) draw(0); else start();

    const ro = new ResizeObserver(() => { resize(); if (reduce) draw(0); });
    ro.observe(canvas);
    const io = new IntersectionObserver(([e]) => (e.isIntersecting && !document.hidden ? start() : stop()));
    io.observe(canvas);
    const onVis = () => (document.hidden ? stop() : start());
    document.addEventListener("visibilitychange", onVis);
    return () => { stop(); ro.disconnect(); io.disconnect(); document.removeEventListener("visibilitychange", onVis); };
  }, []);

  return (
    <div aria-hidden className="pointer-events-none absolute inset-0">
      <canvas ref={ref} className="h-full w-full" />
      {/* Keep the headline side calm and readable. */}
      <div className="absolute inset-0 bg-[linear-gradient(90deg,rgb(var(--c-navy-900)/0.92)_0%,rgb(var(--c-navy-900)/0.6)_35%,rgb(var(--c-navy-900)/0.1)_70%,transparent_100%)]" />
      <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-navy-900 to-transparent" />
      <div className="hero-glow absolute -right-32 -top-40 h-[560px] w-[560px] rounded-full bg-gold/15 blur-3xl" />
    </div>
  );
}
