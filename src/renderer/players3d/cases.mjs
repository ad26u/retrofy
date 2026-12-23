// Every song as a real thing you could hold: a record in its sleeve, a tape in its case, a CD in its jewel case,
// a MiniDisc with its card, or an album. The same ones stand on the shelf and in the crates.
// Sizes are in shelf units (1 unit = 10 px at normal size); each stands on y = 0 and faces +z.
import * as K from './pro.mjs';
import { coverCanvas } from './kit.mjs';
const { THREE, RoundedBoxGeometry, TAU, std, phy, rr, circ, ext, slab, lathe, polar, put, grp, many, label, line, rainbow, FLAT, F, tex, rnd, titleOf, artistOf } = K;

export const SIZE = { vinyls: [24, 24, 1.15], y2k: [14.4, 22.4, 3.2], aero: [22.4, 19.8, 1.75], tokyo: [16, 16, 1.7], ipod: [21, 21, 1.1] };

const dark = hex => { const c = new THREE.Color(hex); return c.r * .3 + c.g * .59 + c.b * .11 < .32; };

export function caseMaker(theme) {
  const [W, H, D] = SIZE[theme], G = {}, M = {}, keep = [];
  const own = o => { keep.push(o); return o; };
  const plane = (w, h) => own(new THREE.PlaneGeometry(w, h));
  G.cover = null;
  if (theme === 'vinyls') {
    G.body = own(ext(rr(W, H, .18), D, .16, 3, 4).translate(0, H / 2, -D / 2)); G.cover = plane(W - .1, H - .1); G.spine = plane(H - .3, D - .06);
    M.paper = own(std({ color: 0xe9e0cf, roughness: .85 }));
    const groove = own(tex(8, 1024, (g, w, h) => { for (let y = 0; y < h; y++) { const v = 105 + 70 * Math.sin(y * 1.9) + rnd(-30, 30); g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(0, y, w, 1); } }, { srgb: false }));
    M.vinyl = own(phy({ color: 0x070708, roughness: .5, roughnessMap: groove, bumpMap: groove, bumpScale: .4, anisotropy: 1, anisotropyRotation: Math.PI / 2, clearcoat: .25, clearcoatRoughness: .3 })); M.edge = own(std({ color: 0x0a0a0b, roughness: .4 }));
    G.disc = own(lathe([[0, 0], [11.3, 0], [11.4, .06], [11.3, .12], [0, .12]], 128)); G.groove = own(polar(3.9, 11.3, 192)); G.label = own(new THREE.CircleGeometry(3.8, 64));
  } else if (theme === 'y2k') {
    G.shell = own(ext(rr(W, H, .7), D, .3, 4, 8).translate(0, H / 2, -D / 2)); G.tray = own(ext(rr(W - .9, H - .8, .5), D * .55, .15, 2, 6).translate(0, H / 2, -D / 2 + .25)); G.cover = plane(W - 1.1, H - 1.1); G.spine = plane(H - 1, D - .7);
    M.shell = own(phy({ color: 0xf4f0ff, roughness: .05, transparent: true, opacity: .2, clearcoat: 1, clearcoatRoughness: .02, depthWrite: false })); M.tray = own(std({ color: 0x2a2338, roughness: .5 }));
  } else if (theme === 'aero') {
    G.shell = own(ext(rr(W, H, .35), D, .14, 3, 6).translate(0, H / 2, -D / 2)); G.tray = own(ext(rr(W - .5, H - .5, .2), D * .5, .1, 2, 4).translate(0, H / 2, -D / 2 + .12)); G.cover = plane(W - 1.9, H - .7); G.spine = plane(H - .5, D - .4); G.ridge = own(new RoundedBoxGeometry(1.1, H - .4, D - .5, 2, .15));
    M.shell = own(phy({ color: 0xf2fbff, roughness: .03, transparent: true, opacity: .17, clearcoat: 1, clearcoatRoughness: .01, depthWrite: false })); M.tray = own(std({ color: 0x15181c, roughness: .42 }));
    const s = new THREE.Shape(); s.absarc(0, 0, 8.6, 0, TAU); s.holes.push(circ(0, 0, .6)); G.cd = own(ext(s, .12, .03, 2, 48)); M.cd = own(phy({ color: 0xdfe8f0, metalness: 1, roughness: .1 })); G.bow = own(polar(1.6, 8.5, 128)); M.bow = own(rainbow(.34)); G.face = own(new THREE.CircleGeometry(8.4, 96));
  } else if (theme === 'tokyo') {
    G.shell = own(ext(rr(W, H, .8), D, .22, 4, 8).translate(0, H / 2, -D / 2)); G.tray = own(ext(rr(W - .7, H - .7, .6), D * .45, .12, 2, 6).translate(0, H / 2, -D / 2 + .16)); G.cover = plane(W - 1, H - 1); G.spine = plane(H - .9, D - .5);
    M.shell = own(phy({ color: 0xffffff, roughness: .06, transparent: true, opacity: .2, clearcoat: 1, clearcoatRoughness: .02, depthWrite: false })); M.tray = own(std({ color: 0xf1ede4, roughness: .55 }));
  } else {
    G.body = own(ext(rr(W, H, 1.1), D, .34, 5, 10).translate(0, H / 2, -D / 2)); G.cover = own(new THREE.ShapeGeometry(rr(W - .7, H - .7, .85), 12)); G.cover.attributes.uv.array.forEach((v, i, a) => { a[i] = v / (W - .7) + .5; }); G.spine = plane(H - 2.4, D - .3);
    M.body = own(phy({ color: 0xffffff, roughness: .14, clearcoat: 1, clearcoatRoughness: .02 }));
  }
  M.metal = own(std({ color: 0xffffff, metalness: 1, roughness: .08 })); M.white = own(std({ color: 0xffffff, roughness: .35 }));

  // the picture on the front: small first; sharp once it stands near the front of the shelf
  function picture(track, color, size, ready) {
    let t = null; const c = coverCanvas(track, color, () => { if (t) { t.needsUpdate = true; ready(); } }, { size });
    t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
  }
  function spineTex(track, color) {
    const bg = theme === 'aero' || theme === 'tokyo' ? '#f7f5ef' : theme === 'ipod' ? '#ffffff' : color, ink = bg === color ? (dark(color) ? '#fff' : '#1a1410') : '#1b1c20';
    const h = Math.round(Math.max(40, 1024 * (SPINE[1] / SPINE[0])));
    return tex(1024, h, (g, w) => { g.fillStyle = bg; g.fillRect(0, 0, w, h); if (bg !== color) { g.fillStyle = color; g.fillRect(0, 0, 26, h); } g.fillStyle = ink; g.textBaseline = 'middle'; const s = Math.min(h * .62, 56); g.font = `700 ${s}px ${F}`; const t = titleOf(track); line(g, t, 48, h / 2 + 1, 620, s, 700); g.globalAlpha = .7; g.textAlign = 'right'; line(g, artistOf(track), w - 26, h / 2 + 1, 300, s * .86, 400); });
  }
  const SPINE = { vinyls: [H - .3, D], y2k: [H - 1, D - .7], aero: [H - .5, D - .4], tokyo: [H - .9, D - .5], ipod: [H - 2.4, D - .3] }[theme];

  // What is inside: also what you hold when you drag a song to the player. Faces +z, centred on its own middle.
  function media(track, color, ready = () => {}) {
    const g = new THREE.Group(), mine = [];
    const lab = (w, h, draw) => { const l = label(w, h, draw); l.set(track, color, ready); mine.push(l.t); return l.t; };
    const m = o => { mine.push(o); return o; };
    if (theme === 'vinyls') {
      const d = grp(g); d.rotation.x = Math.PI / 2; put(d, G.disc, M.edge); put(d, G.groove, M.vinyl, [0, .124, 0], null, false);
      put(d, G.label, m(std({ roughness: .55, map: lab(512, 512, (c, art) => { c.beginPath(); c.arc(256, 256, 256, 0, 7); c.clip(); c.drawImage(art, 0, 0, 512, 512); c.fillStyle = '#111'; c.beginPath(); c.arc(256, 256, 11, 0, 7); c.fill(); }), transparent: true })), [0, .13, 0], FLAT, false);
    } else if (theme === 'aero') {
      put(g, G.cd, M.cd); put(g, G.face, m(phy({ transparent: true, roughness: .3, metalness: .25, clearcoat: .6, map: lab(768, 768, (c, art, tr) => { c.beginPath(); c.arc(384, 384, 378, 0, 7); c.arc(384, 384, 142, 0, 7, true); c.clip('evenodd'); c.drawImage(art, 0, 0, 768, 768); c.fillStyle = 'rgba(0,14,32,.4)'; c.fillRect(0, 0, 768, 214); c.fillStyle = '#fff'; c.textAlign = 'center'; line(c, titleOf(tr), 384, 140, 420, 54, 700); line(c, artistOf(tr), 384, 190, 400, 34, 400); }) })), [0, 0, .125], null, false);
      const b = grp(g, [0, 0, .13]); b.rotation.x = Math.PI / 2; put(b, G.bow, M.bow, [0, .005, 0], null, false).renderOrder = 3;
    } else if (theme === 'y2k' || theme === 'tokyo') {
      const tape = theme === 'y2k', w = tape ? 19.4 : 13, h = tape ? 12.3 : 12.4, s = rr(w, h, .8);
      if (tape) s.holes.push(circ(-3.7, -.8, 1.1), circ(3.7, -.8, 1.1));
      put(g, m(ext(s, 1, .2, 4, 10).translate(0, 0, -.5)), m(phy({ color, roughness: .12, clearcoat: 1, transparent: true, opacity: .88 })));
      if (tape) {
        put(g, m(new THREE.PlaneGeometry(17.4, 10.8)), m(std({ transparent: true, roughness: .55, map: lab(1024, 636, (c, art, tr, col, W1, H1) => { c.beginPath(); c.roundRect(0, 0, W1, H1, 34); c.clip(); c.drawImage(art, 0, 96, 512, 318, 0, 0, W1, H1); c.fillStyle = 'rgba(255,255,255,.95)'; c.beginPath(); c.roundRect(34, 30, W1 - 68, 178, 22); c.fill(); c.fillStyle = '#2a1a4a'; line(c, titleOf(tr), 70, 114, 860, 74, 700); c.fillStyle = '#75659a'; line(c, artistOf(tr), 70, 178, 860, 46, 400); c.globalCompositeOperation = 'destination-out'; c.beginPath(); c.roundRect(196, 262, W1 - 392, 224, 112); c.fill(); }) })), [0, 0, .515], null, false);
        put(g, m(ext(rr(10.6, 3.7, 1.75), .2, .06)), m(phy({ color: 0x1c1026, roughness: .06, clearcoat: 1, transparent: true, opacity: .6 })), [0, -.9, .44], null, false);
        for (const x of [-3.7, 3.7]) { const q = grp(g, [x, -.8, .5]); const r = new THREE.Shape(); r.absarc(0, 0, 1.45, 0, TAU); r.holes.push(circ(0, 0, .88)); put(q, m(ext(r, .3, .08, 3)), M.white, [0, 0, 0], null, false); many(q, m(new THREE.BoxGeometry(.22, .42, .3)), M.white, 6, (o, i) => { const a = i / 6 * TAU; o.position.set(Math.cos(a) * .74, Math.sin(a) * .74, .15); o.rotation.z = a - Math.PI / 2; }); }
      } else {
        put(g, m(new THREE.PlaneGeometry(10.8, 6)), m(std({ transparent: true, roughness: .5, map: lab(720, 400, (c, art, tr, col, W1, H1) => { c.beginPath(); c.roundRect(0, 0, W1, H1, 22); c.clip(); c.fillStyle = '#fbf7ee'; c.fillRect(0, 0, W1, H1); c.drawImage(art, 0, 0, 400, 400); c.fillStyle = '#1b1a18'; line(c, titleOf(tr), 424, 110, 276, 44, 700); c.fillStyle = '#7a756a'; line(c, artistOf(tr), 424, 164, 276, 32, 400); c.fillStyle = col; c.fillRect(424, 330, 76, 10); }) })), [0, -2.4, .515], null, false);
        put(g, m(new RoundedBoxGeometry(8.4, 3.8, 1.16, 4, .16)), M.metal, [1.1, 4.3, 0]);
      }
    }
    return { g, dispose() { mine.forEach(o => o.dispose()); } };
  }

  return {
    W, H, D, media,
    make(track, color, ready = () => {}) {
      const root = new THREE.Group(), mine = [], own1 = o => { mine.push(o); return o; };
      let sharp = 0, map = own1(picture(track, color, 128, ready)); const mat = own1(theme === 'ipod' || theme === 'vinyls' ? phy({ map, roughness: theme === 'ipod' ? .1 : .42, clearcoat: theme === 'ipod' ? 1 : .35, clearcoatRoughness: theme === 'ipod' ? .02 : .25, envMapIntensity: .75 }) : std({ map, roughness: .4, envMapIntensity: .7 }));
      const spine = own1(spineTex(track, color)), spM = own1(std({ map: spine, roughness: theme === 'vinyls' ? .6 : .4 }));
      const front = theme === 'vinyls' ? D / 2 + .005 : theme === 'ipod' ? D / 2 + .008 : D / 2 - .22, cx = theme === 'aero' ? .55 : 0;
      const box = grp(root);
      if (theme === 'vinyls') put(box, G.body, own1(std({ color, roughness: .6 }))); else if (theme === 'ipod') put(box, G.body, M.body);
      else { put(box, G.tray, M.tray); put(box, G.shell, M.shell, [0, 0, 0], null, true).renderOrder = 4; if (G.ridge) put(box, G.ridge, M.tray, [-W / 2 + .85, H / 2, 0], null, false); }
      put(box, G.cover, mat, [cx, H / 2, front], null, false);
      for (const s of [-1, 1]) put(box, G.spine, spM, [s * (W / 2 + (theme === 'vinyls' || theme === 'ipod' ? .006 : -.17)), H / 2, 0], [0, s * Math.PI / 2, -s * Math.PI / 2], false).rotation.set(0, s * Math.PI / 2, s * Math.PI / 2, 'YXZ');
      // the thing inside only exists while the case is near the front
      let inside = null, hold = grp(root), out = false, pull = 0;
      const place = () => { if (!inside) return; const g = inside.g; g.visible = !out && pull > .01;
        if (theme === 'vinyls') { g.position.set(0, H / 2 + pull * 7.4, 0); g.scale.set(1, 1, .9); } else if (theme === 'aero') g.position.set(.6 + pull * 8.4, H / 2, -.1); else if (theme === 'tokyo') g.position.set(pull * 6.6, H / 2, -.05); else if (theme === 'y2k') { g.position.set(0, H / 2 + pull * 6.2, -.1); g.rotation.z = Math.PI / 2; g.scale.setScalar(.98); } };
      return {
        root, box, track,
        near(on) {
          if (on && !sharp) { sharp = 1; const old = map; map = own1(picture(track, color, 512, ready)); mat.map = map; old.dispose(); }
          if (on && !inside && theme !== 'ipod') { inside = media(track, color, ready); hold.add(inside.g); place(); } else if (!on && inside) { hold.remove(inside.g); inside.dispose(); inside = null; }
        },
        pull(k) { if (Math.abs(k - pull) > .002) { pull = k; place(); } }, taken(on) { out = !!on; place(); },
        dispose() { mine.forEach(o => o.dispose()); inside?.dispose(); root.removeFromParent(); },
      };
    },
    dispose() { keep.forEach(o => o.dispose()); },
  };
}
