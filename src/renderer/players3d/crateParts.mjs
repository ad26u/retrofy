// The crates the playlists live in, one look per era: wooden record crates, jelly tape tubs, glass CD bins,
// cardboard MiniDisc boxes and white album boxes, each with a label and its covers standing up inside,
// the first one in front and leaning back so you can see it.
import { THREE, RoundedBoxGeometry, canvasTex, mesh, coverCanvas } from './kit.mjs';

export const mat = (o) => new THREE.MeshStandardMaterial(o);
export const phys = (o) => new THREE.MeshPhysicalMaterial(o);
const rbox = (w, h, d, r = .3) => new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2 - .01, h / 2 - .01, d / 2 - .01));

// ---------- surfaces ----------
const texCache = new Map();
const cached = (key, make) => { if (!texCache.has(key)) texCache.set(key, make()); return texCache.get(key); };

export function woodTex(base = '#a8703a', dark = '#5e3a1a') {
  return cached(`wood${base}${dark}`, () => canvasTex(1024, 256, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, base); gr.addColorStop(.5, shade(base, 10)); gr.addColorStop(1, shade(base, -12));
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    let seed = 7; const rnd = () => ((seed = (seed * 9301 + 49297) % 233280) / 233280);
    for (let i = 0; i < 140; i++) {                 // long grain
      const y = rnd() * h, a = .05 + rnd() * .16, dk = rnd() < .62;
      g.strokeStyle = dk ? `rgba(70,38,14,${a})` : `rgba(235,190,130,${a * .8})`;
      g.lineWidth = .6 + rnd() * 2.2;
      g.beginPath(); g.moveTo(0, y);
      for (let x = 0; x <= w; x += 24) g.lineTo(x, y + Math.sin(x / (90 + rnd() * 40) + i) * (2 + rnd() * 3));
      g.stroke();
    }
    for (let k = 0; k < 3; k++) {                   // a knot or two
      const x = rnd() * w, y = rnd() * h;
      for (let r = 14; r > 2; r -= 3) { g.strokeStyle = `rgba(60,30,10,${.12 + (14 - r) * .02})`; g.lineWidth = 1.5; g.beginPath(); g.ellipse(x, y, r * 2.4, r * .7, 0, 0, 7); g.stroke(); }
    }
    g.fillStyle = dark; g.globalAlpha = .35; g.fillRect(0, 0, w, 4); g.fillRect(0, h - 4, w, 4);
  }));
}
function shade(hex, pct) {
  const n = parseInt(hex.slice(1), 16), f = v => Math.max(0, Math.min(255, Math.round(v + 255 * pct / 100)));
  return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`;
}
function cardboardTex() {
  return cached('card', () => canvasTex(512, 512, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#d7b07a'); gr.addColorStop(1, '#c39a62');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 7) { g.fillStyle = `rgba(110,70,25,${x % 14 ? .03 : .07})`; g.fillRect(x, 0, 3, h); }
    for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(80,50,15,${Math.random() * .1})`; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); }
  }));
}
// A soft dark patch under each crate, so it sits on something instead of floating.
function contactTex() {
  return cached('contact', () => canvasTex(256, 256, (g, w, h) => {
    const r = g.createRadialGradient(w / 2, h / 2, 10, w / 2, h / 2, w / 2);
    r.addColorStop(0, 'rgba(0,0,0,.55)'); r.addColorStop(.55, 'rgba(0,0,0,.22)'); r.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = r; g.fillRect(0, 0, w, h);
  }, { srgb: false }));
}

// The label on the front of a crate: the playlist's name and how many songs it holds.
function labelTex(theme, name, count) {
  const L = {
    vinyls: { bg: '#efe3c6', fg: '#2e1d0e', font: 'Georgia, "DM Serif Display", serif', sub: '#6b5034' },
    y2k: { bg: '#ffffff', fg: '#3d1f80', font: '"Trebuchet MS", Syne, sans-serif', sub: '#8a6ac0' },
    aero: { bg: '#2f8fe8', fg: '#ffffff', font: 'Inter, "Segoe UI", sans-serif', sub: '#e4f2ff' },
    tokyo: { bg: '#fbf6ec', fg: '#2b2420', font: '"Zen Maru Gothic", sans-serif', sub: '#7a6a5a' },
    ipod: { bg: '#111111', fg: '#ffffff', font: 'Inter, "Helvetica Neue", sans-serif', sub: '#a6a6a6' },
  }[theme];
  return canvasTex(768, 288, (g, w, h) => {
    const round = (x, y, ww, hh, r) => { g.beginPath(); g.roundRect ? g.roundRect(x, y, ww, hh, r) : g.rect(x, y, ww, hh); };
    g.clearRect(0, 0, w, h);
    if (theme === 'aero') { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#73c6ff'); gr.addColorStop(1, '#1563d0'); g.fillStyle = gr; round(0, 0, w, h, 60); g.fill(); g.fillStyle = 'rgba(255,255,255,.3)'; round(10, 8, w - 20, h * .42, 50); g.fill(); }
    else if (theme === 'y2k') { const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#ffffff'); gr.addColorStop(.5, '#e3eeff'); gr.addColorStop(1, '#ffe3fa'); g.fillStyle = gr; round(0, 0, w, h, 70); g.fill(); g.strokeStyle = '#c9a8ff'; g.lineWidth = 8; round(6, 6, w - 12, h - 12, 64); g.stroke(); }
    else if (theme === 'ipod') { g.fillStyle = L.bg; round(0, 0, w, h, 40); g.fill(); }
    else { g.fillStyle = L.bg; g.fillRect(0, 0, w, h); }
    if (theme === 'vinyls') {
      g.strokeStyle = 'rgba(80,50,20,.45)'; g.lineWidth = 4; g.strokeRect(14, 14, w - 28, h - 28);
      for (const [x, y] of [[30, 30], [w - 30, 30], [30, h - 30], [w - 30, h - 30]]) { g.fillStyle = '#8a8a86'; g.beginPath(); g.arc(x, y, 9, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,.6)'; g.beginPath(); g.arc(x - 3, y - 3, 3, 0, 7); g.fill(); }
    }
    if (theme === 'tokyo') {
      g.fillStyle = '#d23a2a'; g.fillRect(0, 0, 34, h);
      g.strokeStyle = '#d23a2a'; g.lineWidth = 8; g.strokeRect(w - 116, h / 2 - 48, 84, 96);
      g.fillStyle = '#d23a2a'; g.font = 'bold 50px serif'; g.textAlign = 'center'; g.fillText('選', w - 74, h / 2 + 18);
    }
    g.fillStyle = L.fg; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
    const room = w - (theme === 'tokyo' ? 200 : 90);
    let size = 96; g.font = `bold ${size}px ${L.font}`;
    while (g.measureText(name).width > room && size > 44) { size -= 3; g.font = `bold ${size}px ${L.font}`; }
    let txt = name;
    if (g.measureText(txt).width > room) { while (txt.length > 1 && g.measureText(txt + '…').width > room) txt = txt.slice(0, -1); txt += '…'; }
    const cx = theme === 'tokyo' ? (w - 116) / 2 + 20 : w / 2;
    const sub = Number.isFinite(count) ? `${count} ${count === 1 ? 'song' : 'songs'}` : '';
    g.fillText(txt, cx, sub ? h / 2 + 6 : h / 2 + size * .35);
    if (sub) { g.fillStyle = L.sub; g.font = `600 56px ${L.font}`; g.fillText(sub, cx, h / 2 + 86); }
  });
}

// ---------- what stands inside ----------
const SIDES = {};
function sideMat(theme) {
  return SIDES[theme] || (SIDES[theme] = {
    vinyls: mat({ color: 0xe9e1d2, roughness: .85 }),
    y2k: phys({ color: 0xffffff, transparent: true, opacity: .6, roughness: .08, clearcoat: 1 }),
    aero: phys({ color: 0xeef7ff, transparent: true, opacity: .7, roughness: .06, clearcoat: 1 }),
    tokyo: mat({ color: 0x2c2f36, roughness: .35, metalness: .4 }),
    ipod: mat({ color: 0xf4f4f4, roughness: .45 }),
  }[theme]);
}
const SIZE = { vinyls: [31, 31, .7], y2k: [11, 7, 1.7], aero: [14.2, 12.5, 1.05], tokyo: [7.2, 6.8, .55], ipod: [12, 12, .4] };

function item(theme, track, color, onTex, front1 = false) {
  let cover = null;
  const c = coverCanvas(track, color, () => { if (cover) { cover.needsUpdate = true; onTex(); } });
  cover = new THREE.CanvasTexture(c); cover.colorSpace = THREE.SRGBColorSpace; cover.anisotropy = 8;
  const [w, h, d] = SIZE[theme], side = sideMat(theme);
  const front = new THREE.MeshStandardMaterial({ map: cover, roughness: theme === 'vinyls' ? .62 : .32, envMapIntensity: .45 });
  const m = mesh(new THREE.BoxGeometry(w, h, d), [side, side, side, side, front, side]);
  if (theme === 'vinyls' && front1) {                         // the record peeking out of the front sleeve
    const rec = new THREE.Group(); rec.position.set(1.2, 3.2, -.05); m.add(rec);
    const disc = mesh(new THREE.CylinderGeometry(14.6, 14.6, .22, 72), mat({ color: 0x0c0c0e, roughness: .28, metalness: .25 }), { cast: false });
    disc.rotation.x = Math.PI / 2; rec.add(disc);
    m.renderOrder = 1;
  }
  if (theme === 'y2k') {                                      // the cassette's dark shell along the top of the case
    const shell = mesh(new THREE.BoxGeometry(w * .92, h * .18, d * .6), mat({ color: 0x1d1a24, roughness: .4 }), { cast: false });
    shell.position.set(0, h / 2 - h * .14, 0); m.add(shell);
  }
  return { m, w, h, d };
}

// ---------- the crates ----------
function box(theme, tint) {
  const g = new THREE.Group();
  if (theme === 'vinyls') {
    const W = 36, D = 36, H = 14, t = 1.3;
    const woods = ['#b07840', '#a46c36', '#b98247'].map(c => mat({ map: woodTex(c), roughness: .7 }));
    const slat = (w, x, y, z, ry, k) => { const s = mesh(rbox(w, 3.9, t, .35), woods[k % 3]); s.position.set(x, y, z); s.rotation.y = ry; g.add(s); return s; };
    [2.2, 6.9, 11.6].forEach((y, k) => { slat(W, 0, y, D / 2, 0, k); slat(W, 0, y, -D / 2, 0, k + 1); slat(D, W / 2, y, 0, Math.PI / 2, k + 2); slat(D, -W / 2, y, 0, Math.PI / 2, k); });
    const post = mat({ map: woodTex('#7a4c24', '#3a2410'), roughness: .75 });
    for (const [x, z] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { const p = mesh(rbox(2.6, H, 2.6, .4), post); p.position.set(x * (W / 2 - 1.1), H / 2, z * (D / 2 - 1.1)); g.add(p); }
    const floor = mesh(new THREE.BoxGeometry(W - 1, 1, D - 1), mat({ map: woodTex('#6b4423'), roughness: .8 }), { recv: true }); floor.position.y = .5; g.add(floor);
    const iron = mat({ color: 0x2a2826, metalness: .8, roughness: .45 });
    for (const x of [-1, 1]) {                                  // iron corner brackets
      const a = mesh(new THREE.BoxGeometry(3.2, 3.2, .25), iron, { cast: false }); a.position.set(x * (W / 2 - 1.4), H - 1.9, D / 2 + .78); g.add(a);
      const b = mesh(new THREE.BoxGeometry(.25, 3.2, 3.2), iron, { cast: false }); b.position.set(x * (W / 2 + .78), H - 1.9, D / 2 - 1.4); g.add(b);
    }
    for (const x of [-1, 1]) {                                  // hand holes on the sides
      const hole = mesh(rbox(.4, 2.2, 8, .9), mat({ color: 0x1a0f07, roughness: 1 }), { cast: false }); hole.position.set(x * (W / 2 + .5), 11.6, 0); g.add(hole);
    }
    return { g, W, D, H, lab: { w: 23, h: 8.6, y: 6.9, z: D / 2 + t / 2 + .06 }, first: D / 2 - 5.5, gap: 3.4, lean: .3, base: 1 };
  }
  if (theme === 'y2k') {
    const W = 17, D = 14, H = 5, col = new THREE.Color(tint);
    const jelly = phys({ color: col, transparent: true, opacity: .55, roughness: .12, clearcoat: 1, clearcoatRoughness: .05, iridescence: .8, iridescenceIOR: 1.35, side: THREE.DoubleSide });
    const wall = (w, x, z, ry) => { const s = mesh(rbox(w, H, 1.1, .5), jelly, { cast: false }); s.position.set(x, H / 2, z); s.rotation.y = ry; g.add(s); };
    wall(W, 0, D / 2, 0); wall(W, 0, -D / 2, 0); wall(D, W / 2, 0, Math.PI / 2); wall(D, -W / 2, 0, Math.PI / 2);
    const floor = mesh(rbox(W, 1, D, .5), jelly, { cast: false, recv: true }); floor.position.y = .5; g.add(floor);
    const rimM = phys({ color: col.clone().offsetHSL(0, .1, .08), roughness: .1, clearcoat: 1, iridescence: .5 });
    for (const [w, x, z, ry] of [[W + 1.4, 0, D / 2, 0], [W + 1.4, 0, -D / 2, 0], [D + 1.4, W / 2, 0, Math.PI / 2], [D + 1.4, -W / 2, 0, Math.PI / 2]]) { const r = mesh(rbox(w, 1.1, 2.2, .5), rimM, { cast: false }); r.rotation.y = ry; r.position.set(x, H, z); g.add(r); }
    return { g, W, D, H, lab: { w: 13, h: 4.9, y: 2.6, z: D / 2 + .6 }, first: D / 2 - 2.6, gap: 2.4, lean: .2, base: 3.6 };
  }
  if (theme === 'aero') {
    const W = 20, D = 18, H = 7;
    const glass = phys({ color: 0xe6f4ff, transparent: true, opacity: .26, roughness: .03, clearcoat: 1, side: THREE.DoubleSide });
    const wall = (w, x, z, ry) => { const s = mesh(new THREE.BoxGeometry(w, H, .5), glass, { cast: false }); s.position.set(x, H / 2 + 1, z); s.rotation.y = ry; g.add(s); };
    wall(W, 0, D / 2, 0); wall(W, 0, -D / 2, 0); wall(D, W / 2, 0, Math.PI / 2); wall(D, -W / 2, 0, Math.PI / 2);
    const base = mesh(rbox(W + 1.4, 1.4, D + 1.4, .6), phys({ color: 0x2f8fe8, roughness: .1, clearcoat: 1, clearcoatRoughness: .04 }), { recv: true }); base.position.y = .7; g.add(base);
    const rimM = phys({ color: 0xffffff, roughness: .08, clearcoat: 1 });
    for (const [w, x, z, ry] of [[W, 0, D / 2, 0], [W, 0, -D / 2, 0], [D, W / 2, 0, Math.PI / 2], [D, -W / 2, 0, Math.PI / 2]]) { const r = mesh(new THREE.CylinderGeometry(.38, .38, w, 12), rimM, { cast: false }); r.rotation.z = Math.PI / 2; r.rotation.y = ry; r.position.set(x, H + 1, z); g.add(r); }
    for (const [x, z] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { const p = mesh(new THREE.CylinderGeometry(.38, .38, H, 12), rimM, { cast: false }); p.position.set(x * W / 2, H / 2 + 1, z * D / 2); g.add(p); }
    return { g, W, D, H, lab: { w: 13, h: 4.9, y: 4.3, z: D / 2 + .3 }, first: D / 2 - 2.6, gap: 2.3, lean: .24, base: 1.4 };
  }
  if (theme === 'tokyo') {
    const W = 13, D = 12, H = 5, card = mat({ map: cardboardTex(), roughness: .9 });
    const wall = (w, x, z, ry) => { const s = mesh(new THREE.BoxGeometry(w, H, .3), card); s.position.set(x, H / 2, z); s.rotation.y = ry; g.add(s); };
    wall(W, 0, D / 2, 0); wall(W, 0, -D / 2, 0); wall(D, W / 2, 0, Math.PI / 2); wall(D, -W / 2, 0, Math.PI / 2);
    const floor = mesh(new THREE.BoxGeometry(W, .3, D), card, { recv: true }); floor.position.y = .15; g.add(floor);
    const flap = (w, x, z, ry, out) => { const p = new THREE.Group(); p.position.set(x, H, z); p.rotation.y = ry; const f = mesh(new THREE.BoxGeometry(w, .22, 2.2), card); f.position.z = 1.1; p.add(f); p.rotation.x = out; g.add(p); };
    flap(W, 0, D / 2, 0, .5); flap(W, 0, -D / 2, Math.PI, .7); flap(D * .96, W / 2, 0, Math.PI / 2, .6); flap(D * .96, -W / 2, 0, -Math.PI / 2, .55);
    const tape = mesh(new THREE.BoxGeometry(W + .1, .7, .32), mat({ color: 0xe0cc9e, roughness: .35, transparent: true, opacity: .75 })); tape.position.set(0, H - .7, D / 2 + .02); g.add(tape);
    const riser = mesh(new THREE.BoxGeometry(W - .8, 2.2, D - .8), card); riser.position.y = 1.1; g.add(riser);   // a block inside, so the discs stand up high
    return { g, W, D, H, lab: { w: 9.4, h: 3.5, y: 2.5, z: D / 2 + .17 }, first: D / 2 - 2.2, gap: 1.6, lean: .22, base: 2.2 };
  }
  // ipod: a white glossy box, like the packaging
  const W = 16, D = 16, H = 6;
  const white = phys({ color: 0xffffff, roughness: .16, clearcoat: 1, clearcoatRoughness: .04 });
  const wall = (w, x, z, ry) => { const s = mesh(rbox(w, H, .7, .3), white); s.position.set(x, H / 2, z); s.rotation.y = ry; g.add(s); };
  wall(W, 0, D / 2, 0); wall(W, 0, -D / 2, 0); wall(D, W / 2, 0, Math.PI / 2); wall(D, -W / 2, 0, Math.PI / 2);
  const floor = mesh(rbox(W, .7, D, .3), white, { recv: true }); floor.position.y = .35; g.add(floor);
  const inner = mesh(new THREE.BoxGeometry(W - 1.2, .2, D - 1.2), mat({ color: 0xcfd2d6, roughness: .6 })); inner.position.y = .8; g.add(inner);
  return { g, W, D, H, lab: { w: 12.4, h: 4.6, y: 3, z: D / 2 + .37 }, first: D / 2 - 2.4, gap: 2.4, lean: .24, base: .8 };
}

const TINTS = ['#ff7ad9', '#6fdcff', '#a8f07a', '#ffc96b', '#b79bff'];
const STANDINS = ['#8a6ac0', '#c8323a', '#2f8fe8', '#3a9a5a'];

// list: { name, count, tracks (up to 4, for the covers), on (its songs are on the shelf, so it stands empty) }
export function buildCrate(theme, list, i, onTex = () => {}) {
  const c = box(theme, TINTS[i % TINTS.length]);
  const root = new THREE.Group(); root.add(c.g);
  const lab = new THREE.Mesh(new THREE.PlaneGeometry(c.lab.w, c.lab.h), new THREE.MeshStandardMaterial({ map: labelTex(theme, String(list.name || ''), list.count), roughness: .55, transparent: true, envMapIntensity: .4 }));
  lab.position.set(0, c.lab.y, c.lab.z); root.add(lab);
  if (!list.on) {
    // the first song stands in front, leaning back toward you; the rest behind it, a little more upright
    const tracks = (list.tracks || []).slice(0, 4);
    tracks.forEach((t, k) => {
      const it = item(theme, t, STANDINS[(i + k) % 4], onTex, k === 0);
      const z = c.first - k * c.gap;
      it.m.position.set((k % 2 ? .5 : -.5) * (k ? 1 : 0), c.base + it.h / 2 + k * .25, z);
      it.m.rotation.set(-c.lean + k * .06, 0, k ? (k % 2 ? 1 : -1) * .035 : 0);
      root.add(it.m);
    });
  }
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(c.W * 1.35, c.D * 1.3), new THREE.MeshBasicMaterial({ map: contactTex(), transparent: true, depthWrite: false }));
  shadow.rotation.x = -Math.PI / 2; shadow.position.y = .04; shadow.renderOrder = -1; root.add(shadow);
  const s = 34 / c.W; root.scale.setScalar(s);
  root.userData = { W: c.W * s, H: c.H * s, D: c.D * s };
  return root;
}
