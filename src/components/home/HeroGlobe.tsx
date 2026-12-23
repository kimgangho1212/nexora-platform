"use client";

import { useEffect, useRef } from "react";
import { KC, KC_BOX, LAND, LAND_H, LAND_W } from "./landMask";

/**
 * Detailed dotted Earth for the home hero, drawn on canvas.
 * Continents are a point mesh from Natural Earth data; Korea and China are
 * highlighted, trade routes arc above the surface with travelling light,
 * and a warm atmosphere glows around the rim. The globe swings gently around
 * East Asia. Pauses off screen / in hidden tabs; one still frame for reduced motion.
 */

const HUBS: Record<string, [number, number]> = {
  seoul: [37.5, 127], busan: [35.1, 129], beijing: [39.9, 116.4], shanghai: [31.2, 121.5],
  shenzhen: [22.5, 114.1], guangzhou: [23.1, 113.3], yiwu: [29.3, 120.1], qingdao: [36.1, 120.4],
  tokyo: [35.7, 139.7], singapore: [1.3, 103.8], losangeles: [34, -118.2], frankfurt: [50.1, 8.7],
  dubai: [25.2, 55.3], hochiminh: [10.8, 106.7], sydney: [-33.9, 151.2], mumbai: [19.1, 72.9],
};
const LABELS: Record<string, string> = { seoul: "SEOUL", beijing: "BEIJING", shanghai: "SHANGHAI", shenzhen: "SHENZHEN" };
const ROUTES: [string, string][] = [
  ["seoul", "shanghai"], ["seoul", "shenzhen"], ["seoul", "beijing"], ["busan", "qingdao"],
  ["busan", "guangzhou"], ["seoul", "yiwu"], ["shanghai", "losangeles"], ["shenzhen", "singapore"],
  ["shanghai", "frankfurt"], ["busan", "dubai"], ["seoul", "tokyo"], ["guangzhou", "hochiminh"],
  ["shanghai", "sydney"], ["shenzhen", "mumbai"],
];
/** AI skyline (Abocado AI, Muse Image 2): Seoul left, Shanghai right, sky cut out so the globe rises behind it. */
const CITY_RATIO = 2048 / 646;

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

function decode(rle: string, w: number, h: number) {
  const out = new Uint8Array(w * h);
  rle.split("|").forEach((row, y) => {
    let x = 0, v = 0;
    for (const r of row.split(".")) { const n = parseInt(r, 16); if (v) out.fill(1, y * w + x, y * w + x + n); x += n; v ^= 1; }
  });
  return out;
}

let MASKS: { land: Uint8Array; kc: Uint8Array } | null = null;
function masks() {
  if (!MASKS) {
    const [x0, y0, x1, y1] = KC_BOX;
    MASKS = { land: decode(LAND, LAND_W, LAND_H), kc: decode(KC, x1 - x0, y1 - y0) };
  }
  return MASKS;
}

/** Equal-area point mesh over land: xyz in a Float32Array plus a Korea/China flag. */
function buildMesh(step: number) {
  const { land, kc } = masks();
  const [x0, y0, x1] = KC_BOX;
  const kw = x1 - x0;
  const xyz: number[] = [];
  const flag: number[] = [];
  for (let lat = -84 + step / 2; lat < 84; lat += step) {
    const n = Math.max(1, Math.round((360 * Math.cos(rad(lat))) / step));
    const py = Math.min(LAND_H - 1, Math.floor(((90 - lat) / 180) * LAND_H));
    for (let j = 0; j < n; j++) {
      const lon = -180 + ((j + 0.5) * 360) / n;
      const px = Math.min(LAND_W - 1, Math.floor(((lon + 180) / 360) * LAND_W));
      if (!land[py * LAND_W + px]) continue;
      const v = toVec(lat, lon);
      xyz.push(v[0], v[1], v[2]);
      const kx = px - x0, ky = py - y0;
      flag.push(kx >= 0 && kx < kw && ky >= 0 && kc[ky * kw + kx] ? 1 : 0);
    }
  }
  return { xyz: new Float32Array(xyz), kc: Uint8Array.from(flag) };
}

export function HeroGlobe() {
  const ref = useRef<HTMLCanvasElement>(null);
  const city = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const GOLD = "194,161,95", GOLD_L = "236,214,166";
    const BUCKETS = 10;

    const hubs = Object.fromEntries(Object.entries(HUBS).map(([k, [la, lo]]) => [k, toVec(la, lo)])) as Record<string, V3>;
    const routes = ROUTES.map(([a, b], i) => ({ a, b, offset: i / ROUTES.length, speed: 0.1 + (i % 4) * 0.025, kc: KOREA_CHINA.has(a) && KOREA_CHINA.has(b) }));
    const stars = Array.from({ length: 120 }, () => ({ x: Math.random(), y: Math.random(), r: Math.random() * 1.1 + 0.2, a: Math.random() * 0.35 + 0.05, tw: Math.random() * 6 }));
    // light from upper-left-front (view space)
    const L = (() => { const v = [-0.55, 0.5, 0.67]; const m = Math.hypot(...v); return v.map((x) => x / m); })();

    let mesh = buildMesh(1.2);
    let meshStep = 1.2;
    let w = 0, h = 0, cx = 0, cy = 0, R = 0, dot = 1.4, raf = 0, running = false, t0 = 0;
    const TILT = rad(28);

    function resize() {
      const rect = canvas!.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = rect.width; h = rect.height;
      canvas!.width = Math.round(w * dpr); canvas!.height = Math.round(h * dpr);
      ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);
      // the globe rises behind the skyline, which is anchored to the hero's bottom (to the globe on phones)
      let cw = 0, bottom = 0, left = 0;
      if (w >= 1024) { R = Math.min(h * 0.4, w * 0.27); cx = w * 0.72; cy = h * 0.44; cw = Math.max(w * 1.06, h * 1.7); left = (w - cw) / 2; }
      else if (w >= 640) { R = Math.min(h * 0.34, w * 0.38); cx = w * 0.76; cy = h * 0.38; cw = w * 1.5; left = w - cw * 0.99; }
      else { R = w * 0.56; cx = w * 0.72; cy = h * 0.24; cw = w * 2.3; left = w - cw * 0.98; bottom = h - (cy + R * 0.55 + (cw / CITY_RATIO) * 0.6); }
      if (city.current) {
        const st = city.current.style;
        st.width = `${cw}px`; st.height = `${cw / CITY_RATIO}px`; st.left = `${left}px`; st.bottom = `${bottom}px`;
        st.opacity = "1";
      }
      // finer mesh for bigger globes, lighter for phones
      const step = R > 260 ? 0.9 : R > 180 ? 1.15 : 1.6;
      dot = Math.max(1.1, Math.min(2.1, (R * rad(step)) * 0.62));
      const want = degraded ? step * 1.45 : step;
      if (want !== meshStep) { meshStep = want; mesh = buildMesh(want); }
      if (degraded) dot *= 1.2;
    }

    function draw(time: number) {
      const sec = time / 1000;
      const rot = rad(122) + (reduce ? 0 : Math.sin(sec * 0.05) * rad(45));
      const cr = Math.cos(rot), sr = Math.sin(rot), ct = Math.cos(TILT), st = Math.sin(TILT);
      const proj = (x0: number, y0: number, z0: number, lift = 1) => {
        const x = x0 * cr - z0 * sr, zz = x0 * sr + z0 * cr;
        const y = y0 * ct - zz * st, z = y0 * st + zz * ct;
        return { x: cx + x * R * lift, y: cy - y * R * lift, z, nx: x, ny: y };
      };
      ctx!.clearRect(0, 0, w, h);

      for (const s of stars) {
        const a = reduce ? s.a : s.a * (0.6 + 0.4 * Math.sin(sec * 0.8 + s.tw));
        ctx!.fillStyle = `rgba(255,255,255,${a})`;
        ctx!.fillRect(s.x * w, s.y * h, s.r, s.r);
      }

      // atmosphere glow outside the rim
      const atm = ctx!.createRadialGradient(cx, cy, R * 0.92, cx, cy, R * 1.35);
      atm.addColorStop(0, `rgba(${GOLD},0.42)`); atm.addColorStop(0.18, `rgba(${GOLD},0.16)`); atm.addColorStop(1, `rgba(${GOLD},0)`);
      ctx!.fillStyle = atm; ctx!.beginPath(); ctx!.arc(cx, cy, R * 1.35, 0, Math.PI * 2); ctx!.fill();

      // ocean body with day/night shading
      const body = ctx!.createRadialGradient(cx - R * 0.45, cy - R * 0.45, R * 0.05, cx, cy, R * 1.02);
      body.addColorStop(0, "#3a3328"); body.addColorStop(0.45, "#1c1a17"); body.addColorStop(1, "#0b0b0c");
      ctx!.fillStyle = body; ctx!.beginPath(); ctx!.arc(cx, cy, R, 0, Math.PI * 2); ctx!.fill();

      ctx!.save();
      ctx!.beginPath(); ctx!.arc(cx, cy, R, 0, Math.PI * 2); ctx!.clip();

      // graticule
      ctx!.lineWidth = 0.6;
      ctx!.strokeStyle = "rgba(255,255,255,0.06)";
      const line = (pts: V3[]) => {
        ctx!.beginPath();
        let pen = false;
        for (const p of pts) {
          const q = proj(p[0], p[1], p[2]);
          if (q.z > 0) { if (pen) ctx!.lineTo(q.x, q.y); else ctx!.moveTo(q.x, q.y); pen = true; } else pen = false;
        }
        ctx!.stroke();
      };
      for (let la = -75; la <= 75; la += 15) line(Array.from({ length: 121 }, (_, i) => toVec(la, i * 3)));
      for (let lo = 0; lo < 360; lo += 15) line(Array.from({ length: 61 }, (_, i) => toVec(-90 + i * 3, lo)));

      // land mesh, batched by brightness
      const land: Path2D[] = Array.from({ length: BUCKETS }, () => new Path2D());
      const kcPath = new Path2D();
      const { xyz, kc } = mesh;
      for (let i = 0, k = 0; i < xyz.length; i += 3, k++) {
        const q = proj(xyz[i], xyz[i + 1], xyz[i + 2]);
        if (q.z <= 0.02) continue;
        const lit = Math.max(0, q.nx * L[0] + q.ny * L[1] + q.z * L[2]);
        const b = Math.min(BUCKETS - 1, Math.floor((0.18 + 0.82 * lit) * Math.min(1, q.z * 2.2) * BUCKETS));
        const s = dot * (0.55 + 0.45 * q.z);
        if (kc[k]) kcPath.rect(q.x - s * 0.6, q.y - s * 0.6, s * 1.2, s * 1.2);
        else land[b].rect(q.x - s / 2, q.y - s / 2, s, s);
      }
      for (let b = 0; b < BUCKETS; b++) {
        ctx!.fillStyle = `rgba(${GOLD_L},${0.08 + (b / (BUCKETS - 1)) * 0.82})`;
        ctx!.fill(land[b]);
      }
      ctx!.fillStyle = "rgba(255,228,170,0.97)";
      ctx!.fill(kcPath);

      // limb light inside the rim + night side
      const limb = ctx!.createRadialGradient(cx, cy, R * 0.7, cx, cy, R);
      limb.addColorStop(0, "rgba(0,0,0,0)"); limb.addColorStop(0.85, `rgba(${GOLD},0.05)`); limb.addColorStop(1, `rgba(${GOLD},0.28)`);
      ctx!.fillStyle = limb; ctx!.fillRect(cx - R, cy - R, R * 2, R * 2);
      const night = ctx!.createLinearGradient(cx - R * 0.6, cy - R * 0.6, cx + R, cy + R);
      night.addColorStop(0, "rgba(0,0,0,0)"); night.addColorStop(0.6, "rgba(0,0,0,0.15)"); night.addColorStop(1, "rgba(0,0,0,0.55)");
      ctx!.fillStyle = night; ctx!.fillRect(cx - R, cy - R, R * 2, R * 2);
      ctx!.restore();

      ctx!.strokeStyle = `rgba(${GOLD_L},0.35)`; ctx!.lineWidth = 1;
      ctx!.beginPath(); ctx!.arc(cx, cy, R, 0, Math.PI * 2); ctx!.stroke();

      // trade routes
      const vis = (p: { x: number; y: number; z: number }) => p.z > 0 || Math.hypot(p.x - cx, p.y - cy) > R;
      for (const r of routes) {
        const A = hubs[r.a], B = hubs[r.b];
        const steps = 60;
        const pts = Array.from({ length: steps + 1 }, (_, i) => {
          const t = i / steps;
          const v = slerp(A, B, t);
          return proj(v[0], v[1], v[2], 1 + (r.kc ? 0.1 : 0.22) * Math.sin(Math.PI * t));
        });
        ctx!.lineWidth = r.kc ? 1.4 : 1;
        ctx!.strokeStyle = `rgba(${GOLD},${r.kc ? 0.7 : 0.4})`;
        ctx!.beginPath();
        let pen = false;
        for (const p of pts) { if (vis(p)) { if (pen) ctx!.lineTo(p.x, p.y); else ctx!.moveTo(p.x, p.y); pen = true; } else pen = false; }
        ctx!.stroke();
        if (!reduce) {
          // comet: bright head with a fading tail
          const head = ((sec * r.speed + r.offset) % 1) * steps;
          const tail = 12;
          for (let k = 0; k < tail; k++) {
            const idx = Math.floor(head) - k;
            if (idx < 1) break;
            const p = pts[idx], q = pts[idx - 1];
            if (!vis(p) || !vis(q)) continue;
            ctx!.strokeStyle = `rgba(${GOLD_L},${(1 - k / tail) * 0.95})`;
            ctx!.lineWidth = (r.kc ? 2.4 : 1.8) * (1 - k / tail) + 0.4;
            ctx!.beginPath(); ctx!.moveTo(p.x, p.y); ctx!.lineTo(q.x, q.y); ctx!.stroke();
          }
          const p = pts[Math.min(steps, Math.floor(head))];
          if (vis(p)) {
            const g = ctx!.createRadialGradient(p.x, p.y, 0, p.x, p.y, 9);
            g.addColorStop(0, "rgba(255,240,205,1)"); g.addColorStop(1, `rgba(${GOLD},0)`);
            ctx!.fillStyle = g; ctx!.beginPath(); ctx!.arc(p.x, p.y, 9, 0, Math.PI * 2); ctx!.fill();
          }
        }
      }

      // city lights + labels
      ctx!.font = "600 10px Inter, system-ui, sans-serif";
      ctx!.letterSpacing = "1px";
      for (const [k, v] of Object.entries(hubs)) {
        const q = proj(v[0], v[1], v[2]);
        if (q.z <= 0.05) continue;
        const kc = KOREA_CHINA.has(k);
        const pulse = reduce ? 0.5 : (Math.sin(sec * 2.2 + q.x * 0.05) + 1) / 2;
        const rr = (kc ? 8 : 5) + pulse * 5;
        const g = ctx!.createRadialGradient(q.x, q.y, 0, q.x, q.y, rr);
        g.addColorStop(0, `rgba(${GOLD_L},${0.55 + q.z * 0.4})`); g.addColorStop(1, `rgba(${GOLD},0)`);
        ctx!.fillStyle = g; ctx!.beginPath(); ctx!.arc(q.x, q.y, rr, 0, Math.PI * 2); ctx!.fill();
        ctx!.fillStyle = "#fff"; ctx!.beginPath(); ctx!.arc(q.x, q.y, kc ? 2.1 : 1.5, 0, Math.PI * 2); ctx!.fill();
        if (LABELS[k] && R > 200 && q.z > 0.35) {
          ctx!.fillStyle = `rgba(255,255,255,${Math.min(0.75, (q.z - 0.35) * 2)})`;
          const right = k === "seoul";
          ctx!.textAlign = right ? "left" : "right";
          ctx!.fillText(LABELS[k], q.x + (right ? 9 : -9), q.y - 7);
        }
      }
    }

    // adaptive quality: if frames are slow on this device, thin the mesh once
    let samples = 0, spent = 0, degraded = false;
    function frame(now: number) {
      if (!t0) t0 = now;
      const t1 = performance.now();
      draw(now - t0 + 3000);
      if (!degraded && samples < 40) {
        spent += performance.now() - t1; samples++;
        if (samples === 40 && spent / samples > 12) { degraded = true; meshStep *= 1.45; mesh = buildMesh(meshStep); dot *= 1.2; }
      }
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
      <div ref={city} className="hero-city absolute opacity-0 max-sm:[mask-image:linear-gradient(180deg,#000_55%,transparent)] transition-opacity duration-1000">
        <img src="/home/hero/city-2048.webp" srcSet="/home/hero/city-1280.webp 1280w, /home/hero/city-2048.webp 2048w" sizes="(min-width: 1024px) 106vw, 230vw" alt="" decoding="async" fetchPriority="high" className="h-full w-full max-w-none select-none" draggable={false} />
        <img src="/home/hero/city-1280.webp" alt="" decoding="async" className="hero-city-glow absolute inset-0 h-full w-full max-w-none mix-blend-screen" draggable={false} />
      </div>
      {/* keep the copy side readable */}
      <div className="absolute inset-0 bg-[linear-gradient(90deg,rgb(var(--c-navy-900)/0.9)_0%,rgb(var(--c-navy-900)/0.55)_38%,transparent_62%)] max-lg:bg-[linear-gradient(180deg,rgb(var(--c-navy-900)/0.2)_0%,rgb(var(--c-navy-900)/0.75)_45%,rgb(var(--c-navy-900)/0.92)_100%)]" />
      <div className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-navy-900 to-transparent" />
    </div>
  );
}
