"use client";

import { useEffect, useRef } from "react";

/**
 * Glowing dotted globe for the home hero, drawn on canvas.
 * Korea–China trade routes arc above the surface with gold pulses.
 * The globe swings gently around East Asia so the routes stay in view.
 * Pauses off screen / in hidden tabs; one still frame for reduced motion.
 */

const HUBS: Record<string, [number, number]> = {
  seoul: [37.5, 127], busan: [35.1, 129], beijing: [39.9, 116.4], shanghai: [31.2, 121.5],
  shenzhen: [22.5, 114.1], guangzhou: [23.1, 113.3], yiwu: [29.3, 120.1], qingdao: [36.1, 120.4],
  tokyo: [35.7, 139.7], singapore: [1.3, 103.8], losangeles: [34, -118.2], frankfurt: [50.1, 8.7],
  dubai: [25.2, 55.3], hochiminh: [10.8, 106.7], sydney: [-33.9, 151.2],
};
const ROUTES: [string, string][] = [
  ["seoul", "shanghai"], ["seoul", "shenzhen"], ["seoul", "beijing"], ["busan", "qingdao"],
  ["busan", "guangzhou"], ["seoul", "yiwu"], ["shanghai", "losangeles"], ["shenzhen", "singapore"],
  ["shanghai", "frankfurt"], ["busan", "dubai"], ["seoul", "tokyo"], ["guangzhou", "hochiminh"],
  ["shanghai", "sydney"],
];
const KOREA_CHINA = new Set(["seoul", "busan", "beijing", "shanghai", "shenzhen", "guangzhou", "yiwu", "qingdao"]);

type V3 = [number, number, number];
const rad = (d: number) => (d * Math.PI) / 180;
const toVec = (lat: number, lon: number): V3 => [Math.cos(rad(lat)) * Math.sin(rad(lon)), Math.sin(rad(lat)), Math.cos(rad(lat)) * Math.cos(rad(lon))];

function slerp(a: V3, b: V3, t: number): V3 {
  const dot = Math.min(1, Math.max(-1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2]));
  const om = Math.acos(dot);
  if (om < 1e-4) return a;
  const s = Math.sin(om), k1 = Math.sin((1 - t) * om) / s, k2 = Math.sin(t * om) / s;
  return [a[0] * k1 + b[0] * k2, a[1] * k1 + b[1] * k2, a[2] * k1 + b[2] * k2];
}

export function HeroGlobe() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const GOLD = "194,161,95", GOLD_L = "227,201,143";

    // Fibonacci sphere: evenly spread dots
    const N = 1400;
    const dots: V3[] = [];
    const golden = Math.PI * (3 - Math.sqrt(5));
    for (let i = 0; i < N; i++) {
      const y = 1 - (i / (N - 1)) * 2, r = Math.sqrt(1 - y * y), th = golden * i;
      dots.push([Math.cos(th) * r, y, Math.sin(th) * r]);
    }
    const hubs = Object.fromEntries(Object.entries(HUBS).map(([k, [la, lo]]) => [k, toVec(la, lo)])) as Record<string, V3>;
    const routes = ROUTES.map(([a, b], i) => ({ a, b, offset: i / ROUTES.length, speed: 0.12 + (i % 4) * 0.03, kc: KOREA_CHINA.has(a) && KOREA_CHINA.has(b) }));
    const stars = Array.from({ length: 90 }, () => ({ x: Math.random(), y: Math.random(), r: Math.random() * 1.1 + 0.2, a: Math.random() * 0.35 + 0.05 }));

    let w = 0, h = 0, cx = 0, cy = 0, R = 0, raf = 0, running = false, t0 = 0;
    const TILT = rad(26);

    function resize() {
      const rect = canvas!.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = rect.width; h = rect.height;
      canvas!.width = Math.round(w * dpr); canvas!.height = Math.round(h * dpr);
      ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (w >= 1024) { R = Math.min(h * 0.4, w * 0.27); cx = w * 0.74; cy = h * 0.5; }
      else if (w >= 640) { R = Math.min(h * 0.36, w * 0.38); cx = w * 0.82; cy = h * 0.42; }
      else { R = w * 0.62; cx = w * 0.92; cy = h * 0.26; }
    }

    // rotate around Y by `rot`, then tilt around X
    function project(v: V3, rot: number, lift = 1) {
      const cr = Math.cos(rot), sr = Math.sin(rot);
      const x = v[0] * cr - v[2] * sr, z0 = v[0] * sr + v[2] * cr, y0 = v[1];
      const ct = Math.cos(TILT), st = Math.sin(TILT);
      const y = y0 * ct - z0 * st, z = y0 * st + z0 * ct;
      return { x: cx + x * R * lift, y: cy - y * R * lift, z };
    }

    function draw(time: number) {
      const sec = time / 1000;
      // centre on ~122°E and swing ±55°
      const rot = rad(122) + (reduce ? 0 : Math.sin(sec * 0.06) * rad(55));
      ctx!.clearRect(0, 0, w, h);

      for (const s of stars) {
        ctx!.fillStyle = `rgba(255,255,255,${s.a})`;
        ctx!.fillRect(s.x * w, s.y * h, s.r, s.r);
      }

      // halo + body
      const halo = ctx!.createRadialGradient(cx, cy, R * 0.6, cx, cy, R * 1.55);
      halo.addColorStop(0, `rgba(${GOLD},0.22)`); halo.addColorStop(0.45, `rgba(${GOLD},0.07)`); halo.addColorStop(1, `rgba(${GOLD},0)`);
      ctx!.fillStyle = halo; ctx!.beginPath(); ctx!.arc(cx, cy, R * 1.55, 0, Math.PI * 2); ctx!.fill();
      const body = ctx!.createRadialGradient(cx - R * 0.35, cy - R * 0.4, R * 0.1, cx, cy, R);
      body.addColorStop(0, "rgba(60,56,48,0.55)"); body.addColorStop(1, "rgba(14,14,16,0.85)");
      ctx!.fillStyle = body; ctx!.beginPath(); ctx!.arc(cx, cy, R, 0, Math.PI * 2); ctx!.fill();
      ctx!.strokeStyle = `rgba(${GOLD_L},0.45)`; ctx!.lineWidth = 1.2;
      ctx!.beginPath(); ctx!.arc(cx, cy, R, 0, Math.PI * 2); ctx!.stroke();

      // graticule (front half only)
      ctx!.lineWidth = 0.7;
      const line = (pts: V3[]) => {
        ctx!.beginPath();
        let pen = false;
        for (const p of pts) {
          const q = project(p, rot);
          if (q.z > 0) { if (pen) ctx!.lineTo(q.x, q.y); else ctx!.moveTo(q.x, q.y); pen = true; } else pen = false;
        }
        ctx!.stroke();
      };
      ctx!.strokeStyle = "rgba(255,255,255,0.07)";
      for (let la = -60; la <= 60; la += 30) line(Array.from({ length: 73 }, (_, i) => toVec(la, i * 5)));
      for (let lo = 0; lo < 360; lo += 30) line(Array.from({ length: 37 }, (_, i) => toVec(-90 + i * 5, lo)));

      // dots
      for (let i = 0; i < N; i++) {
        const q = project(dots[i], rot);
        if (q.z < -0.15) continue;
        const a = q.z < 0 ? 0.05 : 0.12 + q.z * 0.6;
        ctx!.fillStyle = i % 5 === 0 ? `rgba(${GOLD_L},${a})` : `rgba(255,255,255,${a * 0.75})`;
        const s = 0.6 + q.z * 1.1;
        ctx!.fillRect(q.x - s / 2, q.y - s / 2, s, s);
      }

      // routes
      for (const r of routes) {
        const A = hubs[r.a], B = hubs[r.b];
        const steps = 48;
        const pts = Array.from({ length: steps + 1 }, (_, i) => {
          const t = i / steps;
          const lift = 1 + (r.kc ? 0.12 : 0.28) * Math.sin(Math.PI * t);
          return project(slerp(A, B, t), rot, lift);
        });
        const vis = (p: { x: number; y: number; z: number }) => p.z > 0 || Math.hypot(p.x - cx, p.y - cy) > R;
        ctx!.lineWidth = r.kc ? 1.6 : 1.1;
        ctx!.strokeStyle = `rgba(${GOLD},${r.kc ? 0.85 : 0.5})`;
        ctx!.beginPath();
        let pen = false;
        for (const p of pts) { if (vis(p)) { if (pen) ctx!.lineTo(p.x, p.y); else ctx!.moveTo(p.x, p.y); pen = true; } else pen = false; }
        ctx!.stroke();
        if (!reduce) {
          const tt = (sec * r.speed + r.offset) % 1;
          const p = pts[Math.round(tt * steps)];
          if (vis(p)) {
            const g = ctx!.createRadialGradient(p.x, p.y, 0, p.x, p.y, 10);
            g.addColorStop(0, `rgba(${GOLD_L},0.95)`); g.addColorStop(1, `rgba(${GOLD},0)`);
            ctx!.fillStyle = g; ctx!.beginPath(); ctx!.arc(p.x, p.y, 10, 0, Math.PI * 2); ctx!.fill();
          }
        }
      }

      // hubs
      for (const [k, v] of Object.entries(hubs)) {
        const q = project(v, rot);
        if (q.z <= 0) continue;
        const kc = KOREA_CHINA.has(k);
        const pulse = reduce ? 0.5 : (Math.sin(sec * 2 + q.x) + 1) / 2;
        const rr = (kc ? 7 : 5) + pulse * 4;
        const g = ctx!.createRadialGradient(q.x, q.y, 0, q.x, q.y, rr);
        g.addColorStop(0, `rgba(${GOLD_L},${0.5 + q.z * 0.4})`); g.addColorStop(1, `rgba(${GOLD},0)`);
        ctx!.fillStyle = g; ctx!.beginPath(); ctx!.arc(q.x, q.y, rr, 0, Math.PI * 2); ctx!.fill();
        ctx!.fillStyle = "#fff"; ctx!.beginPath(); ctx!.arc(q.x, q.y, kc ? 2 : 1.5, 0, Math.PI * 2); ctx!.fill();
      }
    }

    function frame(now: number) {
      if (!t0) t0 = now;
      draw(now - t0 + 4000);
      if (running) raf = requestAnimationFrame(frame);
    }
    function start() { if (running || reduce) return; running = true; raf = requestAnimationFrame(frame); }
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
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_75%_45%,#2a2620_0%,rgb(var(--c-navy-900))_60%)]" />
      <canvas ref={ref} className="absolute inset-0 h-full w-full" />
      {/* keep the copy side readable */}
      <div className="absolute inset-0 bg-[linear-gradient(90deg,rgb(var(--c-navy-900)/0.9)_0%,rgb(var(--c-navy-900)/0.55)_38%,transparent_62%)] max-lg:bg-[linear-gradient(180deg,rgb(var(--c-navy-900)/0.2)_0%,rgb(var(--c-navy-900)/0.75)_45%,rgb(var(--c-navy-900)/0.92)_100%)]" />
      <div className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-navy-900 to-transparent" />
    </div>
  );
}
