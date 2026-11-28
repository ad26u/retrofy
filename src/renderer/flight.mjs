import { springStep, isSettled } from './motion.mjs';

// Shared-element flight: a copy of the cover lifts out of the stack and lands on the device.
const MAX_MS = 1200;
const FADE_MS = 180;

const reduceMotion = () => { try { return !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches; } catch { return false; } };

// Where each device takes the cover: PSP loads it as a UMD disc above the handheld; others show it on screen.
const TARGETS = { handheld: ['.cart .slot', '.screen-art'] };
export function deckTargetRect(deckEl, style) {
  for (const sel of TARGETS[style] || ['.screen-art', '.slot', '.body']) {
    for (const el of deckEl.querySelectorAll(sel)) {
      const r = el.getBoundingClientRect();
      if (r.width > 0 && r.height > 0) return r;
    }
  }
  return deckEl.getBoundingClientRect(); // last resort: aim at the device itself
}

export function flyCover(from, to, url, { host = document.body, radius = 8, toRadius = null, onLand = () => {} } = {}) {
  if (!from || !to || reduceMotion()) return Promise.resolve();
  const g = document.createElement('div');
  g.className = 'flight';
  Object.assign(g.style, {
    position: 'fixed', left: '0px', top: '0px', width: from.width + 'px', height: from.height + 'px',
    borderRadius: typeof radius === 'number' ? radius + 'px' : radius, backgroundImage: url ? `url("${url}")` : '', backgroundSize: 'cover',
    backgroundPosition: 'center', pointerEvents: 'none', zIndex: '60', transformOrigin: '50% 50%',
    willChange: 'transform, opacity', transition: `opacity ${FADE_MS}ms ease, border-radius 500ms ease`,
  });
  const tx = to.left + to.width / 2 - from.width / 2;
  const ty = to.top + to.height / 2 - from.height / 2;
  const ts = from.width ? to.width / from.width : 1;
  let x = { x: from.left, v: 0 }, y = { x: from.top, v: 0 }, s = { x: 1, v: 1.2 }, lift = { x: 0, v: -900 };
  const paint = () => { g.style.transform = `translate3d(${x.x.toFixed(2)}px, ${(y.x + lift.x).toFixed(2)}px, 0) scale(${s.x.toFixed(4)})`; };
  paint();
  host.appendChild(g);

  return new Promise(resolve => {
    if (toRadius != null) setTimeout(() => { g.style.borderRadius = typeof toRadius === 'number' ? toRadius + 'px' : toRadius; }, 32);
    const start = performance.now();
    let last = start;
    const land = () => {
      x = { x: tx, v: 0 }; y = { x: ty, v: 0 }; s = { x: ts, v: 0 }; lift = { x: 0, v: 0 };
      paint();
      try { onLand(); } catch {}
      g.style.opacity = '0';
      setTimeout(() => { g.remove(); resolve(); }, FADE_MS);
    };
    const frame = () => {
      const t = performance.now();
      const dt = Math.max(1, t - last); last = t;
      x = springStep(x, tx, dt); y = springStep(y, ty, dt); s = springStep(s, ts, dt); lift = springStep(lift, 0, dt);
      paint();
      const settled = isSettled(x, tx, 0.5) && isSettled(y, ty, 0.5) && isSettled(s, ts, 0.005) && isSettled(lift, 0, 0.5);
      if (settled || t - start > MAX_MS) land(); else requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  });
}
