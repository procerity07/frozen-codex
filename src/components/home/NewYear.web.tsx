/**
 * The fireworks over the Home banner on the web: one canvas, drawn once per frame, only while the banner is on
 * screen in a visible tab. Reduced motion or the scenery paused shows a single still frame instead.
 */
import { createElement, useEffect, useRef } from 'react';
import { useAppStore } from '@/store/useAppStore';
import { useNow } from '@/store/useNow';
import { motionWanted } from '@/lib/sceneMotion';
import { useStillsPreferred } from './useKingdomClock';
import { FIREWORK_EVENTS, FIREWORK_GOLD, FIREWORK_LOOP, FIREWORK_WHITE, fireworkFit, newYearShowing } from './newYearShared';

export { NEW_YEAR_GREETING, NEW_YEAR_WISH, newYearShowing } from './newYearShared';

type Star = [number, number, number, number, string];
/** The same sparks every time round (seeded), so a burst always has the same shape. */
function makeStars(): Star[][] {
  let seed = 45;
  const R = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  return FIREWORK_EVENTS.map((e) => Array.from({ length: 165 }, (_, i) => {
    const a = R() * 6.283, l = i < 68 ? 0.93 + 0.1 * R() : Math.sqrt(R()) * 0.88;
    return [Math.cos(a) * l * e.reach, Math.sin(a) * l * e.reach, 0.82 + R() * 0.94, R() * 7, i < 68 ? e.color : i < 105 ? FIREWORK_WHITE : e.color] as Star;
  }));
}

function glow(g: CanvasRenderingContext2D, x: number, y: number, r: number, col: string, k: number) {
  const p = g.createRadialGradient(x, y, 0, x, y, r);
  p.addColorStop(0, col); p.addColorStop(0.28, col + '66'); p.addColorStop(1, col + '00');
  g.globalAlpha = k; g.fillStyle = p; g.fillRect(x - r, y - r, r * 2, r * 2);
}

function draw(g: CanvasRenderingContext2D, t: number, all: Star[][]) {
  g.globalCompositeOperation = 'lighter';
  FIREWORK_EVENTS.forEach((e, n) => {
    const { start, x, y, color: col } = e;
    const u = ((t - start + FIREWORK_LOOP + 0.65) % FIREWORK_LOOP) - 0.65;
    if (u < 0) { // the rocket climbing
      for (let i = 0; i < 38; i++) {
        const q = -u / 0.65 + i * 0.009; if (q > 1) break;
        const X = x + (565 - x) * q * 0.42 + Math.sin(i * 18) * i * 0.042, Y = y + 137 * q ** 1.5;
        glow(g, X, Y, i ? 2 : 8, FIREWORK_GOLD, (1 - i / 38) * (1 - q));
        if (!i) glow(g, X, Y, 3, FIREWORK_WHITE, 1 - q);
      }
      return;
    }
    if (u > 1.8) return;
    glow(g, x, y, 135, col, 0.39 * Math.exp(-u * 3)); glow(g, x, y, 55, FIREWORK_WHITE, 0.95 * Math.exp(-u * 13));
    glow(g, 668 + (x - 570) * 0.25, 307, 46, col, 0.15 * Math.exp(-u * 3)); // a little light on the village below
    for (const [vx, vy, life, s, h] of all[n]!) {
      if (u >= life) continue;
      const k = Math.min(1, (life - u) * 2.2) * (0.76 + 0.24 * Math.sin(s + u * 28)), f = 1 - Math.exp(-3 * u), X = x + vx * f, Y = y + vy * f + 32 * u * u;
      g.strokeStyle = h; g.beginPath(); g.moveTo(X, Y);
      for (let j = 1; j <= 4; j++) {
        const v = Math.max(0, u - j * 0.043), b = 1 - Math.exp(-3 * v);
        g.lineTo(x + vx * b, y + vy * b + 32 * v * v); g.globalAlpha = k * (5 - j) * 0.13; g.lineWidth = 1.15 - j * 0.17; g.stroke(); g.beginPath(); g.moveTo(x + vx * b, y + vy * b + 32 * v * v);
      }
      glow(g, X, Y, 4, h, k * 0.65); g.globalAlpha = k; g.fillStyle = FIREWORK_WHITE; g.fillRect(X - 0.7, Y - 0.7, 1.4, 1.4);
      if (s > 5 && Math.sin(u * 19 + s * 12) > 0.8) { g.fillRect(X - 3, Y, 6, 0.5); g.fillRect(X, Y - 3, 0.5, 6); }
    }
  });
}

export function NewYearFireworks() {
  const now = useNow(60_000);
  const showing = newYearShowing(now.getTime());
  const pref = useAppStore((s) => s.kingdomMotion ?? 'auto');
  const { reduced, saveData } = useStillsPreferred();
  const play = motionWanted(pref, reduced || saveData);
  const canvas = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const el = canvas.current; if (!showing || !el) return;
    const g = el.getContext('2d'); if (!g) return;
    const stars = makeStars();
    let w = 0, h = 0, dpr = 1, raf = 0, visible = true, tabOn = document.visibilityState !== 'hidden';
    const size = () => {
      const r = el.getBoundingClientRect(); w = r.width; h = r.height; dpr = Math.min(2, window.devicePixelRatio || 1);
      el.width = Math.max(1, Math.round(w * dpr)); el.height = Math.max(1, Math.round(h * dpr));
    };
    const paint = (t: number) => {
      const { k, tx, ty } = fireworkFit(w, h);
      g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, el.width, el.height);
      g.setTransform(dpr * k, 0, 0, dpr * k, dpr * tx, dpr * ty);
      g.globalAlpha = 1; draw(g, t, stars);
    };
    const t0 = performance.now();
    const loop = () => { raf = 0; if (!visible || !tabOn) return; paint((performance.now() - t0) / 1000); raf = requestAnimationFrame(loop); };
    const kick = () => { if (!play) { paint(6.85); return; } if (!raf && visible && tabOn) raf = requestAnimationFrame(loop); };
    size(); kick();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => { size(); kick(); }) : null; ro?.observe(el);
    const io = typeof IntersectionObserver !== 'undefined' ? new IntersectionObserver(([e]) => { visible = !!e?.isIntersecting; kick(); }, { threshold: 0.05 }) : null; io?.observe(el);
    const onVis = () => { tabOn = document.visibilityState !== 'hidden'; kick(); };
    document.addEventListener('visibilitychange', onVis);
    return () => { if (raf) cancelAnimationFrame(raf); ro?.disconnect(); io?.disconnect(); document.removeEventListener('visibilitychange', onVis); };
  }, [showing, play]);

  if (!showing) return null;
  return createElement('canvas', { ref: canvas, 'aria-hidden': true, 'data-new-year-fireworks': true, style: { position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none', mixBlendMode: 'screen' } });
}
