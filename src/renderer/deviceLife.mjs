// Makes the player feel like a real object on the table: it leans a little toward your mouse
// when you come near, and settles back with weight when you leave.
const K = (2 * Math.PI / 0.9) ** 2, C = 2 * 0.7 * Math.sqrt(K);
const REACH = 560;               // how far away the mouse still pulls on it (px)
const MAX_RY = 7, MAX_RX = 5;    // degrees

function step(s, t, dt) {
  let d = Math.min(dt, 0.05);
  while (d > 0) { const h = Math.min(d, 1 / 240); s.v += (-K * (s.x - t) - C * s.v) * h; s.x += s.v * h; d -= h; }
}
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const reduce = () => { try { return !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches; } catch { return false; } };

export function attachLife(el, host = document) {
  const rx = { x: 0, v: 0 }, ry = { x: 0, v: 0 };
  let tx = 0, ty = 0, raf = null, last = 0;
  function frame(now) {
    const dt = last ? (now - last) / 1000 : 1 / 60;
    last = now;
    step(rx, tx, dt); step(ry, ty, dt);
    el.style.setProperty('--rx', rx.x.toFixed(2));
    el.style.setProperty('--ry', ry.x.toFixed(2));
    if (Math.abs(rx.x - tx) + Math.abs(ry.x - ty) + Math.abs(rx.v) + Math.abs(ry.v) < 0.005) { raf = null; last = 0; return; }
    raf = requestAnimationFrame(frame);
  }
  const wake = () => { if (!raf) raf = requestAnimationFrame(frame); };
  host.addEventListener('pointermove', e => {
    if (reduce()) return;
    const r = el.getBoundingClientRect();
    if (!r.width) return;
    const dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
    const pull = Math.max(0, 1 - Math.hypot(dx, dy) / REACH);
    ty = clamp(dx / (r.width / 2), -1, 1) * MAX_RY * pull;
    tx = clamp(-dy / (r.height / 2), -1, 1) * MAX_RX * pull;
    wake();
  });
  host.addEventListener('pointerleave', () => { tx = 0; ty = 0; wake(); });
  return { rest() { tx = 0; ty = 0; wake(); } };
}
