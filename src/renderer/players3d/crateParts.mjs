// The crates the playlists live in, one look per era: wooden record crates, jelly tape tubs, glass CD bins,
// cardboard MiniDisc boxes and white album boxes, each with a label and a few covers standing inside.
import { THREE, RoundedBoxGeometry, canvasTex, mesh, coverCanvas } from './kit.mjs';
import { RoomEnvironment } from '../vendor/three/environments/RoomEnvironment.js';

export const mat = (o) => new THREE.MeshStandardMaterial(o);
export const phys = (o) => new THREE.MeshPhysicalMaterial(o);

export function woodTex(base = '#9a6535', dark = '#5e3a1a') {
  return canvasTex(512, 128, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 70; i++) {
      g.strokeStyle = `rgba(${Math.random() < .5 ? '60,35,15' : '210,160,110'},${.08 + Math.random() * .14})`;
      g.lineWidth = 1 + Math.random() * 2; const y = Math.random() * h;
      g.beginPath(); g.moveTo(0, y); for (let x = 0; x <= w; x += 32) g.lineTo(x, y + Math.sin(x / 60 + i) * 3); g.stroke();
    }
    g.fillStyle = dark; g.globalAlpha = .25; g.fillRect(0, 0, w, 3); g.fillRect(0, h - 3, w, 3);
  });
}
function cardboardTex() {
  return canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#c9a26b'; g.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 6) { g.fillStyle = `rgba(120,80,30,${.05 + (x % 12 ? 0 : .05)})`; g.fillRect(x, 0, 3, h); }
    for (let i = 0; i < 300; i++) { g.fillStyle = `rgba(90,60,20,${Math.random() * .12})`; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); }
  });
}

// The label on the front of a crate: the playlist's name and how many songs it holds.
function labelTex(theme, name, count) {
  const L = {
    vinyls: { bg: '#ecdfc3', fg: '#3a2614', font: 'Georgia, serif', sub: '#6b5034' },
    y2k: { bg: '#ffffff', fg: '#4a2a8a', font: '"Trebuchet MS", sans-serif', sub: '#8a6ac0' },
    aero: { bg: '#2f8fe8', fg: '#ffffff', font: 'Inter, "Segoe UI", sans-serif', sub: '#d8ecff' },
    tokyo: { bg: '#fbf6ec', fg: '#2b2420', font: '"Zen Maru Gothic", sans-serif', sub: '#7a6a5a' },
    ipod: { bg: '#111111', fg: '#ffffff', font: 'Inter, "Helvetica Neue", sans-serif', sub: '#9a9a9a' },
  }[theme];
  return canvasTex(512, 200, (g, w, h) => {
    g.fillStyle = L.bg; g.fillRect(0, 0, w, h);
    if (theme === 'aero') { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#6cc2ff'); gr.addColorStop(1, '#1366d4'); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(255,255,255,.28)'; g.fillRect(0, 0, w, h * .45); }
    if (theme === 'y2k') { const gr = g.createLinearGradient(0, 0, w, 0); gr.addColorStop(0, '#fff'); gr.addColorStop(.5, '#e6f0ff'); gr.addColorStop(1, '#ffe6fb'); g.fillStyle = gr; g.fillRect(0, 0, w, h); }
    if (theme === 'tokyo') { g.fillStyle = '#d23a2a'; g.fillRect(0, 0, 26, h); g.strokeStyle = '#d23a2a'; g.lineWidth = 6; g.strokeRect(w - 74, h / 2 - 32, 56, 64); g.fillStyle = '#d23a2a'; g.font = 'bold 30px serif'; g.fillText('選', w - 61, h / 2 + 11); }
    if (theme === 'vinyls') { g.strokeStyle = 'rgba(80,50,20,.4)'; g.lineWidth = 3; g.strokeRect(10, 10, w - 20, h - 20); }
    g.fillStyle = L.fg; g.textAlign = 'center';
    let size = 62; g.font = `bold ${size}px ${L.font}`;
    while (g.measureText(name).width > w - (theme === 'tokyo' ? 140 : 60) && size > 30) { size -= 2; g.font = `bold ${size}px ${L.font}`; }
    const cx = theme === 'tokyo' ? (w - 60) / 2 + 10 : w / 2;
    const sub = Number.isFinite(count) ? `${count} ${count === 1 ? 'song' : 'songs'}` : '';
    g.fillText(name, cx, sub ? h / 2 + 6 : h / 2 + 22);
    if (sub) { g.fillStyle = L.sub; g.font = `30px ${L.font}`; g.fillText(sub, cx, h / 2 + 52); }
  });
}

// One piece of music standing in a crate: a record sleeve, a tape, a CD, a MiniDisc or an album card.
function item(theme, track, color, onTex) {
  let cover = null;
  const c = coverCanvas(track, color, () => { if (cover) { cover.needsUpdate = true; onTex(); } });
  cover = new THREE.CanvasTexture(c); cover.colorSpace = THREE.SRGBColorSpace; cover.anisotropy = 8;
  const S = {
    vinyls: { w: 31, h: 31, d: .5, side: mat({ color: 0xe8e0d0, roughness: .8 }) },
    y2k: { w: 11, h: 7, d: 1.7, side: phys({ color: 0xffffff, transparent: true, opacity: .35, roughness: .05, clearcoat: 1 }) },
    aero: { w: 14.2, h: 12.5, d: 1.0, side: phys({ color: 0xe8f4ff, transparent: true, opacity: .45, roughness: .05, clearcoat: 1 }) },
    tokyo: { w: 7.2, h: 6.8, d: .55, side: mat({ color: 0x2c2f36, roughness: .4, metalness: .3 }) },
    ipod: { w: 12, h: 12, d: .35, side: mat({ color: 0xf2f2f2, roughness: .5 }) },
  }[theme];
  const front = new THREE.MeshPhysicalMaterial({ map: cover, roughness: theme === 'vinyls' ? .7 : .25, clearcoat: theme === 'vinyls' ? 0 : .8 });
  const m = mesh(new THREE.BoxGeometry(S.w, S.h, S.d), [S.side, S.side, S.side, S.side, front, S.side]);
  return { m, ...S };
}

// The crate itself for each era; returns the group, its inner size and where the label goes.
function box(theme, tint) {
  const g = new THREE.Group();
  if (theme === 'vinyls') {
    const W = 34, D = 34, H = 17, t = 1.2, wood = mat({ map: woodTex(), roughness: .75 });
    const slat = (w, x, y, z, ry) => { const s = mesh(new THREE.BoxGeometry(w, 4.6, t), wood); s.position.set(x, y, z); s.rotation.y = ry; g.add(s); };
    for (const y of [2.6, 8.4, 14.2]) { slat(W, 0, y, D / 2, 0); slat(W, 0, y, -D / 2, 0); slat(D, W / 2, y, 0, Math.PI / 2); slat(D, -W / 2, y, 0, Math.PI / 2); }
    const post = mat({ map: woodTex('#7a4c24'), roughness: .8 });
    for (const [x, z] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { const p = mesh(new THREE.BoxGeometry(2.2, H, 2.2), post); p.position.set(x * (W / 2 - 1), H / 2, z * (D / 2 - 1)); g.add(p); }
    const floor = mesh(new THREE.BoxGeometry(W, 1, D), wood, { recv: true }); floor.position.y = .5; g.add(floor);
    return { g, W, D, H, lab: { w: 24, h: 9.4, y: 8.4, z: D / 2 + t / 2 + .05 }, lean: .14, gap: 1.6 };
  }
  if (theme === 'y2k') {
    const W = 26, D = 22, H = 10, col = new THREE.Color(tint);
    const plastic = phys({ color: col, transparent: true, opacity: .55, roughness: .08, clearcoat: 1, clearcoatRoughness: .05, side: THREE.DoubleSide });
    const wall = (w, h, x, z, ry) => { const s = mesh(new RoundedBoxGeometry(w, h, .9, 3, .4), plastic, { cast: false }); s.position.set(x, h / 2, z); s.rotation.y = ry; g.add(s); };
    wall(W, H, 0, D / 2, 0); wall(W, H, 0, -D / 2, 0); wall(D, H, W / 2, 0, Math.PI / 2); wall(D, H, -W / 2, 0, Math.PI / 2);
    const floor = mesh(new RoundedBoxGeometry(W, .9, D, 3, .4), plastic, { cast: false }); floor.position.y = .45; g.add(floor);
    const rimM = phys({ color: col, roughness: .1, clearcoat: 1 });
    for (const [w, x, z, ry] of [[W + .9, 0, D / 2, 0], [W + .9, 0, -D / 2, 0], [D + .9, W / 2, 0, Math.PI / 2], [D + .9, -W / 2, 0, Math.PI / 2]]) { const r = mesh(new RoundedBoxGeometry(w, .9, 1.8, 3, .4), rimM, { cast: false }); r.rotation.y = ry; r.position.set(x, H, z); g.add(r); }
    return { g, W, D, H, lab: { w: 19, h: 7.4, y: 5, z: D / 2 + .5 }, lean: .1, gap: 2.0, upright: true };
  }
  if (theme === 'aero') {
    const W = 18, D = 20, H = 10;
    const glass = phys({ color: 0xdff1ff, transparent: true, opacity: .32, roughness: .02, clearcoat: 1, metalness: 0, side: THREE.DoubleSide });
    const wall = (w, h, x, z, ry) => { const s = mesh(new THREE.BoxGeometry(w, h, .5), glass, { cast: false }); s.position.set(x, h / 2, z); s.rotation.y = ry; g.add(s); };
    wall(W, H, 0, D / 2, 0); wall(W, H, 0, -D / 2, 0); wall(D, H, W / 2, 0, Math.PI / 2); wall(D, H, -W / 2, 0, Math.PI / 2);
    const base = mesh(new RoundedBoxGeometry(W + 1, 1.2, D + 1, 3, .5), phys({ color: 0x2f8fe8, roughness: .12, clearcoat: 1 }), { recv: true }); base.position.y = .6; g.add(base);
    const rimM = phys({ color: 0xffffff, roughness: .1, clearcoat: 1 });
    for (const [w, x, z, ry] of [[W, 0, D / 2, 0], [W, 0, -D / 2, 0], [D, W / 2, 0, Math.PI / 2], [D, -W / 2, 0, Math.PI / 2]]) { const r = mesh(new THREE.CylinderGeometry(.35, .35, w, 10), rimM); r.rotation.z = Math.PI / 2; r.rotation.y = ry; r.position.set(x, H, z); g.add(r); }
    return { g, W, D, H, lab: { w: 14, h: 5.5, y: 4.6, z: D / 2 + .3 }, lean: .12, gap: 1.6 };
  }
  if (theme === 'tokyo') {
    const W = 12, D = 12, H = 6.5, card = mat({ map: cardboardTex(), roughness: .9 });
    const wall = (w, h, x, z, ry) => { const s = mesh(new THREE.BoxGeometry(w, h, .3), card); s.position.set(x, h / 2, z); s.rotation.y = ry; g.add(s); return s; };
    wall(W, H, 0, D / 2, 0); wall(W, H, 0, -D / 2, 0); wall(D, H, W / 2, 0, Math.PI / 2); wall(D, H, -W / 2, 0, Math.PI / 2);
    const floor = mesh(new THREE.BoxGeometry(W, .3, D), card, { recv: true }); floor.position.y = .15; g.add(floor);
    const flap = (w, x, z, ry, out) => {   // the open flaps, folded out and down a little
      const p = new THREE.Group(); p.position.set(x, H, z); p.rotation.y = ry;
      const f = mesh(new THREE.BoxGeometry(w, .25, 2.6), card); f.position.z = 1.3; p.add(f); p.rotation.x = -out; g.add(p);
    };
    flap(W, 0, D / 2, 0, -.55); flap(W, 0, -D / 2, Math.PI, -.75); flap(D * .96, W / 2, 0, Math.PI / 2, -.65); flap(D * .96, -W / 2, 0, -Math.PI / 2, -.6);
    const tape = mesh(new THREE.BoxGeometry(W + .1, .8, .32), mat({ color: 0xd9c49a, roughness: .5, transparent: true, opacity: .7 })); tape.position.set(0, H - .8, D / 2 + .02); g.add(tape);
    return { g, W, D, H, lab: { w: 9.6, h: 3.75, y: 3.0, z: D / 2 + .17 }, lean: .1, gap: 1.1 };
  }
  // ipod: a white glossy box, like the packaging
  const W = 15, D = 15, H = 7.5;
  const white = phys({ color: 0xffffff, roughness: .18, clearcoat: 1, clearcoatRoughness: .05 });
  const wall = (w, h, x, z, ry) => { const s = mesh(new RoundedBoxGeometry(w, h, .7, 3, .3), white); s.position.set(x, h / 2, z); s.rotation.y = ry; g.add(s); };
  wall(W, H, 0, D / 2, 0); wall(W, H, 0, -D / 2, 0); wall(D, H, W / 2, 0, Math.PI / 2); wall(D, H, -W / 2, 0, Math.PI / 2);
  const floor = mesh(new RoundedBoxGeometry(W, .7, D, 3, .3), white, { recv: true }); floor.position.y = .35; g.add(floor);
  const inner = mesh(new THREE.BoxGeometry(W - 1.2, .2, D - 1.2), mat({ color: 0xd8d8dc, roughness: .6 })); inner.position.y = .8; g.add(inner);
  return { g, W, D, H, lab: { w: 12, h: 4.7, y: 3.6, z: D / 2 + .37 }, lean: .12, gap: 1.6 };
}

const TINTS = ['#ff7ad9', '#6fdcff', '#a8f07a', '#ffc96b'];

// list: { name, count, tracks (up to 4, for the covers), on (its songs are on the shelf, so it stands empty) }
export function buildCrate(theme, list, i, onTex = () => {}) {
  const c = box(theme, TINTS[i % 4]);
  const root = new THREE.Group(); root.add(c.g);
  const lab = new THREE.Mesh(new THREE.PlaneGeometry(c.lab.w, c.lab.h), new THREE.MeshStandardMaterial({ map: labelTex(theme, String(list.name || ''), list.count), roughness: .6 }));
  lab.position.set(0, c.lab.y, c.lab.z); root.add(lab);
  if (!list.on) {
    const tracks = (list.tracks || []).slice(0, 4), n = tracks.length;
    tracks.forEach((t, k) => {
      const it = item(theme, t, ['#8a6ac0', '#c8323a', '#2f8fe8', '#3a9a5a'][(i + k) % 4], onTex);
      const back = -c.D / 2 + 2 + k * c.gap * (theme === 'vinyls' ? 2.2 : 1.6);
      if (c.upright) { it.m.position.set(0, c.H * .5 + it.h / 2 + .9, back + 4); it.m.rotation.x = -c.lean - (n - k) * .03; }
      else { it.m.position.set((k % 2 ? .6 : -.6), it.h / 2 + .6, back + it.h * .18); it.m.rotation.x = -c.lean - k * .05; }
      it.m.rotation.z = (k % 2 ? 1 : -1) * .03;
      root.add(it.m);
    });
  }
  const s = 34 / c.W; root.scale.setScalar(s * (theme === 'vinyls' ? 1 : .92));
  root.userData = { W: c.W * s, H: c.H * s, D: c.D * s };
  return root;
}

