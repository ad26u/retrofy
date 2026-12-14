// Tiny things floating in the light behind the shelf: dust, sparkles or bubbles, depending on the era.
const KINDS = {
  vinyls: { n: 220, r: [0.5, 1.8], vx: 0.012, vy: [-0.3, 0.01], spin: 1.3 },
  y2k: { n: 200, r: [0.5, 1.6], vx: 0.01, vy: [-0.4, 0.008], spin: 1.6 },
  aero: { n: 70, r: [0.6, 1.8], vx: 0.006, vy: [-1, 0.01], spin: 1.6 },
  tokyo: { n: 140, r: [0.5, 1.3], vx: 0.008, vy: [-0.45, 0.006], spin: 1.6 },
  ipod: { n: 120, r: [0.5, 1.3], vx: 0.008, vy: [-0.45, 0.006], spin: 1.6 },
};

// How much of the soft light from the top-left falls on a point.
export function inLight(X, Y, W, H) {
  const ox = -0.04 * W, oy = 0.02 * H;
  const ang = Math.atan2(Y - oy, X - ox) * 180 / Math.PI, dist = Math.hypot(X - ox, Y - oy) / Math.hypot(W, H);
  return Math.sqrt(Math.max(0, 1 - Math.abs(ang - 18) / 14)) * Math.max(0, 1 - dist * 0.9);
}

export function startMotes(cv, { visible = () => true } = {}) {
  const cx = cv.getContext?.('2d');
  if (!cx) return { stop() {} };
  let motes = [], theme = null, W = 0, H = 0, last = 0, raf = null;
  const reduce = () => { try { return !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches; } catch { return false; } };
  // Soft dust needs no sharp pixels: draw at most at 0.75x and 30 frames a second, and the glows from one sprite.
  const RES = 0.75, STEP = 1000 / 30;
  let lastDraw = 0;
  const sprite = (() => {
    const s = document.createElement('canvas'); s.width = s.height = 32;
    const g = s.getContext?.('2d');
    if (g) { const r = g.createRadialGradient(16, 16, 0, 16, 16, 16); r.addColorStop(0, 'rgba(255,226,170,1)'); r.addColorStop(1, 'rgba(255,200,120,0)'); g.fillStyle = r; g.fillRect(0, 0, 32, 32); }
    return s;
  })();
  function seed() {
    const d = RES;
    W = window.innerWidth; H = window.innerHeight;
    cv.width = W * d; cv.height = H * d; cx.setTransform(d, 0, 0, d, 0, 0);
    theme = document.body.dataset.theme;
    const k = KINDS[theme] || KINDS.vinyls;
    motes = Array.from({ length: k.n }, () => ({
      x: Math.random(), y: Math.random(), r: k.r[0] + Math.random() * (k.r[1] - k.r[0]),
      vx: (Math.random() - 0.5) * k.vx,
      vy: k.vy[0] === -1 ? -0.006 - Math.random() * 0.01 : (Math.random() + k.vy[0]) * k.vy[1],
      p: Math.random() * 6.3, c: Math.random() < 0.5,
    }));
  }
  function draw(m, X, Y, L) {
    if (theme === 'y2k') {
      const tw = Math.max(0, Math.sin(m.p)), a = tw * (0.25 + 0.75 * L) * 0.8;
      if (a < 0.03) return;
      cx.fillStyle = m.c ? `rgba(200,170,255,${a})` : `rgba(150,235,255,${a})`;
      cx.beginPath(); cx.arc(X, Y, m.r, 0, 6.3); cx.fill();
      if (m.r > 1.5 && tw > 0.85) { cx.fillRect(X - m.r * 3, Y - 0.4, m.r * 6, 0.8); cx.fillRect(X - 0.4, Y - m.r * 3, 0.8, m.r * 6); }
      return;
    }
    if (L < 0.02) return;
    if (theme === 'aero') {
      const a = (0.55 + 0.45 * Math.sin(m.p)) * L * 0.55, R = m.r * 4;
      cx.strokeStyle = `rgba(255,255,255,${a})`; cx.lineWidth = 1; cx.beginPath(); cx.arc(X, Y, R, 0, 6.3); cx.stroke();
      cx.fillStyle = `rgba(255,255,255,${a * 0.9})`; cx.beginPath(); cx.arc(X - R * 0.35, Y - R * 0.35, R * 0.28, 0, 6.3); cx.fill();
      return;
    }
    if (theme === 'vinyls') {
      const a = (0.45 + 0.4 * Math.sin(m.p)) * L, R = m.r * 3;
      cx.globalAlpha = Math.max(0, Math.min(1, a)); cx.drawImage(sprite, X - R, Y - R, R * 2, R * 2); cx.globalAlpha = 1;
      return;
    }
    const a = (0.55 + 0.45 * Math.sin(m.p)) * L * 0.55;
    cx.fillStyle = theme === 'tokyo' ? `rgba(255,244,220,${a})` : `rgba(255,255,255,${a * 0.7})`;
    cx.beginPath(); cx.arc(X, Y, m.r, 0, 6.3); cx.fill();
  }
  function frame(t) {
    raf = requestAnimationFrame(frame);
    if (!visible() || document.hidden) { last = 0; return; }
    if (t - lastDraw < STEP - 2) return;
    lastDraw = t;
    if (document.body.dataset.theme !== theme || window.innerWidth !== W || window.innerHeight !== H) seed();
    const dt = last ? Math.min(0.05, (t - last) / 1000) : 0;
    last = t;
    cx.clearRect(0, 0, W, H);
    if (reduce()) return;
    const k = KINDS[theme] || KINDS.vinyls;
    for (const m of motes) {
      m.x += m.vx * dt; m.y += m.vy * dt; m.p += dt * k.spin;
      if (m.x < -0.05) m.x = 1.05; if (m.x > 1.05) m.x = -0.05; if (m.y < 0) m.y = 1; if (m.y > 1) m.y = 0;
      const X = m.x * W, Y = m.y * H;
      draw(m, X, Y, inLight(X, Y, W, H));
    }
  }
  raf = requestAnimationFrame(frame);
  return { stop() { cancelAnimationFrame(raf); } };
}
