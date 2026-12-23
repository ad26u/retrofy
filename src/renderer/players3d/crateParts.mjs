// The crates the playlists live in, one look per era: a pine record crate, a jelly tape tub, a glass CD bin,
// a shop's cardboard MiniDisc box and a white gloss album box. The songs standing inside are the same ones
// that stand on the shelf (cases.mjs), the first one in front, leaning back so you can see it.
import * as K from './pro.mjs';
import { caseMaker } from './cases.mjs';
const { THREE, RoundedBoxGeometry, TAU, std, phy, rr, ext, slab, lathe, inn, put, grp, many, tex, line, F, rnd, contactTex } = K;

const cache = new Map(), once = (k, f) => { if (!cache.has(k)) cache.set(k, f()); return cache.get(k); };   // kept for the app's life
const makers = {}; const maker = t => makers[t] || (makers[t] = caseMaker(t));

const pine = () => once('pine', () => tex(1024, 512, (g, w, h) => {
  g.fillStyle = '#c98f52'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 520; i++) { const y = rnd(0, h), k = rnd() < .62, p = rnd(0, 6), a = rnd(1, 9); g.strokeStyle = k ? `rgba(110,62,24,${rnd(.05, .26)})` : `rgba(255,220,164,${rnd(.06, .24)})`; g.lineWidth = rnd(.6, 3.4); g.beginPath(); for (let x = 0; x <= w; x += 24) g.lineTo(x, y + Math.sin(x * .007 + p) * a); g.stroke(); }
  for (let i = 0; i < 4; i++) { const x = rnd(60, w - 60), y = rnd(30, h - 30); for (let r = 20; r > 2; r -= 2.4) { g.strokeStyle = `rgba(84,42,14,${.1 + (20 - r) * .02})`; g.lineWidth = 1.8; g.beginPath(); g.ellipse(x, y, r * 2, r * .7, .1, 0, 7); g.stroke(); } }
}, { rep: [1 / 34, 1 / 16] }));
const card = () => once('card', () => tex(512, 512, (g, w, h) => { g.fillStyle = '#cfa46b'; g.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 6) { g.fillStyle = `rgba(110,70,25,${x % 12 ? .03 : .08})`; g.fillRect(x, 0, 3, h); } for (let i = 0; i < 1600; i++) { g.fillStyle = `rgba(${rnd() < .5 ? '70,42,12' : '255,235,200'},${rnd(.03, .12)})`; g.fillRect(rnd(0, w), rnd(0, h), rnd(1, 5), 1.4); } }, { rep: [1 / 20, 1 / 20] }));

// The label on the front: the playlist's name and how many songs it holds.
function labelTex(theme, name, count, w, h) {
  const L = {
    vinyls: { bg: '#f1e6cb', fg: '#2e1d0e', sub: '#7a5a35', font: '"DM Serif Display", Georgia, serif', wt: 400 }, y2k: { bg: '#ffffff', fg: '#3d1f80', sub: '#8a6ac0', font: 'Syne, Arial, sans-serif', wt: 800 },
    aero: { bg: '#1c86ea', fg: '#fff', sub: '#d3ecff', font: '"Nunito Sans", Arial, sans-serif', wt: 800 }, tokyo: { bg: '#fbf6ec', fg: '#26231d', sub: '#8a7f6d', font: '"Zen Maru Gothic", sans-serif', wt: 700 }, ipod: { bg: '#15171a', fg: '#fff', sub: '#a4a9b0', font: F, wt: 700 },
  }[theme];
  return tex(1024, Math.round(1024 * h / w), (g, W, H) => {
    const cut = { vinyls: 14, y2k: H / 2, aero: H * .36, tokyo: 10, ipod: H * .2 }[theme]; g.beginPath(); g.roundRect(0, 0, W, H, cut); g.clip(); g.fillStyle = L.bg; g.fillRect(0, 0, W, H);
    if (theme === 'aero') { const k = g.createLinearGradient(0, 0, 0, H); k.addColorStop(0, '#6cc3ff'); k.addColorStop(.5, '#1f8bee'); k.addColorStop(1, '#0d63c8'); g.fillStyle = k; g.fillRect(0, 0, W, H); }
    if (theme === 'vinyls') { g.strokeStyle = 'rgba(80,50,20,.5)'; g.lineWidth = 5; g.strokeRect(22, 22, W - 44, H - 44); }
    let x = W / 2, room = W - 110; if (theme === 'tokyo') { g.fillStyle = '#d2321f'; g.fillRect(0, 0, 40, H); g.beginPath(); g.roundRect(W - 152, H / 2 - 62, 112, 124, 14); g.fill(); g.fillStyle = '#fff'; g.font = '700 80px serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('選', W - 96, H / 2 + 6); x = (W - 130) / 2 + 14; room = W - 260; }
    g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.fillStyle = L.fg; const sub = Number.isFinite(count) ? `${count} ${count === 1 ? 'song' : 'songs'}` : '';
    line(g, name, x, sub ? H * .54 : H * .64, room, H * .42, L.wt, L.font, .5); if (sub) { g.fillStyle = L.sub; line(g, sub, x, H * .83, room, H * .22, 600); }
  });
}

const TINTS = ['#ff6fcf', '#5fd4ff', '#9fe86a', '#ffc25c', '#ae90ff'], STANDINS = ['#8a6ac0', '#c8323a', '#2f8fe8', '#3a9a5a'];

// Every crate is 34 wide outside. w, d: inside room for the cases; the cases are scaled to fit it.
function box(theme, tint) {
  const g = new THREE.Group(), W = 34;
  if (theme === 'vinyls') {
    const D = 30, H = 15, wood = once('pineM', () => phy({ map: pine(), roughness: .55, clearcoat: .18, clearcoatRoughness: .4 })), end = once('pineE', () => std({ color: 0xa86f38, roughness: .7 })), iron = once('iron', () => std({ color: 0x33302d, metalness: .9, roughness: .38 }));
    const slat = (w, x, y, z, ry, h = 4.2) => { const q = grp(g, [x, y, z]); q.rotation.y = ry; put(q, ext(rr(w, h, .5), 1.1, .28, 4, 6).translate(0, 0, -.55), wood); };
    [2.5, 7.4, 12.3].forEach(y => { slat(W, 0, y, D / 2, 0); slat(W, 0, y, -D / 2, 0); slat(D - 1.2, W / 2 - .55, y, 0, Math.PI / 2); slat(D - 1.2, -W / 2 + .55, y, 0, Math.PI / 2); });
    for (const x of [-1, 1]) for (const z of [-1, 1]) put(g, new RoundedBoxGeometry(2, H - .4, 2, 3, .3), end, [x * (W / 2 - 2), H / 2, z * (D / 2 - 1.6)]);
    put(g, new THREE.BoxGeometry(W - 2, .8, D - 1.4), end, [0, .6, 0]);
    for (const x of [-1, 1]) { put(g, new RoundedBoxGeometry(3, 3.4, .22, 2, .1), iron, [x * (W / 2 - 1.5), 12.3, D / 2 + .62], null, false); put(g, new RoundedBoxGeometry(3, 3.4, .22, 2, .1), iron, [x * (W / 2 - 1.5), 2.5, D / 2 + .62], null, false); }
    many(g, once('nail', () => lathe([[0, 0], [.32, 0], [.28, .12], [0, .18]], 16).rotateX(Math.PI / 2)), once('nailM', () => std({ color: 0xc9c4bc, metalness: 1, roughness: .3 })), 8, (o, i) => o.position.set((i % 2 ? 1 : -1) * (W / 2 - 1.5), [11.5, 13.1, 1.7, 3.3][i >> 1], D / 2 + .74));
    return { g, D, H, s: 1.12, base: 1.2, lab: [23, 9, 7.4, D / 2 + .57], first: D / 2 - 5.4, gap: 3.7, lean: .24 };
  }
  if (theme === 'y2k') {
    const D = 25, H = 11, c = new THREE.Color(tint), sh = new THREE.Shape(); { const a = rr(W, D, 4), b = rr(W - 2, D - 2, 3.2); sh.copy(a); sh.holes.push(b); }
    const jelly = phy({ color: c, roughness: .08, transparent: true, opacity: .5, clearcoat: 1, clearcoatRoughness: .02, iridescence: .6, iridescenceIOR: 1.4, side: THREE.DoubleSide, depthWrite: false }), solid = phy({ color: c, roughness: .1, clearcoat: 1, clearcoatRoughness: .02 });
    put(g, ext(sh, H, .3, 4, 14).rotateX(-Math.PI / 2), jelly).renderOrder = 5; put(g, slab(W - 1, D - 1, 3.6, .9, .3), solid, [0, 0, 0]);
    const lip = new THREE.Shape(); lip.copy(rr(W + 1.8, D + 1.8, 4.8)); lip.holes.push(rr(W - 1.6, D - 1.6, 3.4)); put(g, ext(lip, 1.5, .6, 6, 16).rotateX(-Math.PI / 2), solid, [0, H - .9, 0]);
    for (const x of [-1, 1]) put(g, new THREE.TorusGeometry(2.8, .55, 14, 40, Math.PI), solid, [x * (W / 2 + .9), H + .1, 0], [0, Math.PI / 2, 0]);
    return { g, D, H, s: 1.02, base: 1.4, lab: [23.4, 7.8, 5.2, D / 2 + .12], first: D / 2 - 5.2, gap: 5, lean: .2, pair: 9 };
  }
  if (theme === 'aero') {
    const D = 24, H = 11, glass = once('glass', () => phy({ color: 0xe4f5ff, roughness: .02, transparent: true, opacity: .2, clearcoat: 1, clearcoatRoughness: .01, side: THREE.DoubleSide, depthWrite: false })), aqua = once('aqua', () => phy({ color: 0x0a86e0, roughness: .1, clearcoat: 1, clearcoatRoughness: .02 })), chrome = once('chrome', () => std({ color: 0xffffff, metalness: 1, roughness: .06 }));
    const sh = new THREE.Shape(); sh.copy(rr(W, D, 2.6)); sh.holes.push(rr(W - 1.2, D - 1.2, 2.1)); put(g, ext(sh, H, .16, 3, 12).rotateX(-Math.PI / 2), glass, [0, 1.6, 0], null, false).renderOrder = 5;
    put(g, slab(W + 1.6, D + 1.6, 3.2, 2.2, .9, 7), aqua); const lip = new THREE.Shape(); lip.copy(rr(W + .5, D + .5, 2.8)); lip.holes.push(rr(W - 1.5, D - 1.5, 2)); put(g, ext(lip, .8, .34, 5, 14).rotateX(-Math.PI / 2), chrome, [0, H + 1.4, 0]);
    return { g, D, H, s: 1.2, base: 2.4, lab: [23, 7.6, 7, D / 2 + .1], first: D / 2 - 4.2, gap: 4, lean: .2 };
  }
  if (theme === 'tokyo') {
    const D = 25, H = 11, m = once('cardM', () => std({ map: card(), roughness: .86 })), t = .7;
    const wall = (w, x, z, ry) => put(g, new RoundedBoxGeometry(w, H, t, 2, .15), m, [x, H / 2, z], [0, ry, 0]); wall(W, 0, D / 2, 0); wall(W, 0, -D / 2, 0); wall(D, W / 2, 0, Math.PI / 2); wall(D, -W / 2, 0, Math.PI / 2); put(g, new THREE.BoxGeometry(W, .6, D), m, [0, .3, 0]);
    const flap = (w, x, z, ry, a, l = 6) => { const p = grp(g, [x, H, z]); p.rotation.y = ry; const q = grp(p); q.rotation.x = a; const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(w / 2 - 1.2, l); s.lineTo(-w / 2 + 1.2, l); put(q, ext(s, .5, .08, 2, 4).rotateX(Math.PI / 2), m); };
    flap(W, 0, -D / 2, Math.PI, -.9); flap(D, W / 2, 0, Math.PI / 2, .5, 4.5); flap(D, -W / 2, 0, -Math.PI / 2, .5, 4.5); flap(W, 0, D / 2, 0, 1.25, 3.4);
    put(g, new THREE.BoxGeometry(4.4, H + .1, .08), once('packtape', () => phy({ color: 0xe9d6a8, roughness: .25, transparent: true, opacity: .55, clearcoat: .6 })), [0, H / 2, D / 2 + t / 2 + .01], null, false);
    return { g, D, H, s: 1.42, base: 1, lab: [26, 8, 4.9, D / 2 + t / 2 + .09], first: D / 2 - 5, gap: 4.4, lean: .2 };
  }
  const D = 26, H = 11, white = once('whiteG', () => phy({ color: 0xffffff, roughness: .1, clearcoat: 1, clearcoatRoughness: .02 })), sh = new THREE.Shape(); sh.copy(rr(W, D, 3.6)); sh.holes.push(rr(W - 2.4, D - 2.4, 2.6));
  put(g, ext(sh, H, .5, 6, 14).rotateX(-Math.PI / 2), white); put(g, slab(W - 2, D - 2, 2.8, .8, .1), once('greyIn', () => std({ color: 0xc9cdd2, roughness: .6 })));
  return { g, D, H, s: 1.26, base: .9, lab: [24, 8, 5.4, D / 2 + .02], first: D / 2 - 5, gap: 3.6, lean: .22 };
}

// list: { name, count, tracks (up to 4, for the covers), on (its songs are on the shelf, so it stands empty) }
export function buildCrate(theme, list, i, onTex = () => {}) {
  const root = new THREE.Group(), c = box(theme, TINTS[i % TINTS.length]), M = maker(theme), made = []; root.add(c.g);
  const [lw, lh, ly, lz] = c.lab, q = grp(root, [0, ly, lz]), slabM = { vinyls: 0xe5d8b8, y2k: 0xffffff, aero: 0x0f6fd2, tokyo: 0xf4eddd, ipod: 0x0c0d0f }[theme];
  put(q, ext(rr(lw + .5, lh + .5, theme === 'y2k' ? 3.4 : theme === 'aero' ? 2.2 : theme === 'ipod' ? 1.2 : .25), .34, .12, 4), phy({ color: slabM, roughness: .35, clearcoat: theme === 'vinyls' || theme === 'tokyo' ? 0 : 1 }));
  put(q, new THREE.PlaneGeometry(lw, lh), std({ map: labelTex(theme, String(list.name || ''), list.count, lw, lh), transparent: true, roughness: .45, envMapIntensity: .6 }), [0, 0, .352], null, false).renderOrder = 6;
  const songs = grp(root), poses = [];
  if (!list.on) (list.tracks || []).slice(0, 4).forEach((t, k) => {
    const m = M.make(t, STANDINS[(i + k) % 4], onTex); m.near(k < 2); m.pull(0); made.push(m); const h = grp(songs); h.scale.setScalar(c.s); h.add(m.root);
    const side = c.pair ? (k % 2 ? 1 : -1) * c.pair / 1.02 * .98 : (k % 2 ? .5 : -.5) * (k ? 1 : 0), row = c.pair ? k >> 1 : k;
    h.position.set(side, c.base + row * .5, c.first - row * c.gap); h.rotation.set(-c.lean + row * .05, 0, k ? (k % 2 ? 1 : -1) * .025 : 0);
    const p0 = poses[0]?.at || h.position; poses.push({ at: h.position.clone(), dx: (h.position.x - p0.x) / c.s, dy: (h.position.y - p0.y) / c.s, dz: (h.position.z - p0.z) / c.s, rx: h.rotation.x, rz: h.rotation.z });
  });
  const sh = put(root, new THREE.PlaneGeometry(34 * 1.3, c.D * 1.36), new THREE.MeshBasicMaterial({ map: once('soft', contactTex), transparent: true, depthWrite: false }), [0, .04, 0], [-Math.PI / 2, 0, 0], false); sh.receiveShadow = false; sh.renderOrder = -1;
  root.userData = { W: 34, H: c.H, D: c.D, songs, poses, tall: M.H * c.s, clear: c.H + 3 - c.base,   // clear: how far up the songs are out of the crate
    free() { made.forEach(m => m.dispose()); } };
  return root;
}
