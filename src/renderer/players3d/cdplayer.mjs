// Aero: a glossy white and aqua portable CD player with a clear dome lid and earphones plugged in.
// The lid pops up, the old disc floats off, the new one settles on the spindle, and the lid clicks shut over it.
import * as K from './pro.mjs';
const { THREE, RoundedBoxGeometry, TAU, V, std, phy, clamp, ease, rnd, rr, circ, ext, slab, lathe, inn, polar, put, grp, many, tube, tex, live, print, FLAT, F, brush, wood, rainbow, icon, line, label, shortTime, spring, pushButton, changer, player, volumeOnly, titleOf, artistOf, lerp3, bez, eio, eout, seg } = K;

export function build() {
  const root = new THREE.Group(), body = grp(root);
  const M = {
    aqua: phy({ color: 0x0a86e0, roughness: .12, clearcoat: 1, clearcoatRoughness: .02 }), pearl: phy({ color: 0xf2f9ff, roughness: .2, clearcoat: 1, clearcoatRoughness: .04, iridescence: .25, iridescenceIOR: 1.3 }),
    chrome: std({ color: 0xffffff, metalness: 1, roughness: .05 }), satin: std({ color: 0xd4dde6, metalness: 1, roughness: .28 }), well: phy({ color: 0x0c3a6e, roughness: .35, clearcoat: .5 }),
    dark: std({ color: 0x081a2c, roughness: .5 }), cord: phy({ color: 0xffffff, roughness: .32, clearcoat: .5 }), lens: phy({ color: 0x3a1060, roughness: .02, clearcoat: 1, iridescence: 1 }),
  };
  const W = 31.4, D = 34.6, R = 9.8, CZ = -2.2, T = 4.7;
  put(body, slab(W - 4, D - 4, 8.6, .8, .3), M.dark, [0, 0, 0]);
  put(body, slab(W, D, R, 3, 1.35, 9), M.aqua, [0, .5, 0]);
  put(body, slab(W - .3, D - .3, R, .34, .15), M.chrome, [0, 2.75, 0]);
  const deckS = rr(W - .5, D - .5, R - .1); deckS.holes.push(circ(0, -CZ, 13.05));
  put(body, ext(deckS, 1.7, .6, 7, 40).rotateX(-Math.PI / 2), M.pearl, [0, 3, 0]);
  // the well under the disc: rail, lens, three-ball spindle
  put(body, polar(0, 13.3), M.well, [0, 3.1, CZ], null, false);
  put(body, inn([[12.9, 3.1], [12.98, 4.3], [13.06, 4.5]], 128), M.chrome, [0, 0, CZ], null, false);
  put(body, slab(2.6, 8, 1.2, .1, .04), M.dark, [0, 3.1, CZ + 7], null, false); put(body, slab(2, 1.8, .5, .3, .1), M.satin, [0, 3.12, CZ + 6], null, false);
  put(body, new THREE.SphereGeometry(.5, 24, 12, 0, TAU, 0, Math.PI / 2), M.lens, [0, 3.4, CZ + 6], null, false).scale.y = .5;
  const hub = grp(body, [0, 3.95, CZ]);
  put(hub, lathe([[0, 0], [1.7, 0], [1.7, .25], [.74, .4], [.74, .75], [.5, .95], [0, .98]], 48), M.satin, [0, -.4, 0]);
  many(hub, new THREE.SphereGeometry(.13, 12, 8), M.chrome, 3, (o, i) => { const a = i / 3 * TAU; o.position.set(Math.cos(a) * .72, .22, Math.sin(a) * .72); });
  const cdS = new THREE.Shape(); cdS.absarc(0, 0, 12, 0, TAU); cdS.holes.push(circ(0, 0, .78));
  const cdG = ext(cdS, .13, .04, 3, 64).rotateX(-Math.PI / 2), cdM = phy({ color: 0xdfe8f0, metalness: 1, roughness: .1 }), hubG = polar(.8, 2.3), hubM = phy({ color: 0xffffff, roughness: .05, transparent: true, opacity: .4, clearcoat: 1 }), faceG = new THREE.CircleGeometry(11.7, 128), bowG = polar(2.3, 11.9), bowM = rainbow(.3);
  function makeDisc() {
    const g = grp(body), spin = grp(g); put(spin, cdG, cdM); put(spin, hubG, hubM, [0, .134, 0], null, false);
    const lb = label(1024, 1024, (c, art, tr) => {
      c.beginPath(); c.arc(512, 512, 500, 0, TAU); c.moveTo(712, 512); c.arc(512, 512, 200, 0, TAU); c.clip('evenodd'); c.globalAlpha = .93; c.drawImage(art, 0, 0, 1024, 1024); c.globalAlpha = 1;
      const k = c.createLinearGradient(0, 40, 0, 330); k.addColorStop(0, 'rgba(0,18,40,.55)'); k.addColorStop(1, 'rgba(0,18,40,0)'); c.fillStyle = k; c.fillRect(0, 0, 1024, 340);
      c.fillStyle = '#fff'; c.textAlign = 'center'; line(c, titleOf(tr), 512, 182, 600, 70, 700); line(c, artistOf(tr), 512, 246, 560, 44, 400);
    });
    put(spin, faceG, phy({ map: lb.t, transparent: true, roughness: .3, metalness: .25, clearcoat: .6 }), [0, .14, 0], FLAT, false); put(spin, bowG, bowM, [0, .15, 0], null, false).renderOrder = 2;
    return { g, spin, set: lb.set };
  }
  // the lid: one clear dome with a chrome lip, hinged at the back
  const hinge = grp(body, [0, T, CZ - 13.2]), lid = grp(hinge, [0, .14, 13.2]);
  const dome = []; for (let i = 0; i <= 16; i++) { const r = 12.6 * i / 16; dome.push([r, 1.5 * Math.sqrt(1 - (r / 13.4) ** 2) - .35]); }
  put(lid, lathe(dome, 128), phy({ color: 0xc9efff, roughness: .02, transparent: true, opacity: .16, clearcoat: 1, clearcoatRoughness: .01, side: THREE.DoubleSide, depthWrite: false }), [0, 0, 0], null, false).renderOrder = 5;
  put(lid, inn([[12.35, -.12], [12.35, .28], [12.6, .46], [12.95, .4], [13.1, .1], [13.05, -.15]], 160), M.chrome);
  const band = put(lid, lathe([[9.7, .72], [11.2, .5], [12.4, .24]], 128), phy({ color: 0x1b9cf0, roughness: .06, transparent: true, opacity: .5, clearcoat: 1, side: THREE.DoubleSide, depthWrite: false }), [0, .02, 0], null, false); band.renderOrder = 6;
  put(lid, inn([[1.5, 1.12], [1.5, 1.3], [2.1, 1.3], [2.2, 1.1]], 64), M.chrome, [0, 0, 0], null, false);
  for (const s of [-1, 1]) put(hinge, lathe([[0, -1.1], [.5, -1.1], [.6, -1], [.6, 1], [.5, 1.1], [0, 1.1]], 32), M.satin, [s * 4.4, .15, -.35], [0, 0, Math.PI / 2]);
  // the display and keys on the chin
  const lcd = live(640, 200), chin = grp(body, [0, T - .02, 13.1]);
  put(chin, slab(9.4, 3.3, 1.1, .3, .1), phy({ color: 0x06182c, roughness: .05, clearcoat: 1 }), [0, 0, 0]);
  put(chin, new THREE.PlaneGeometry(8.2, 2.56), std({ color: 0, emissive: 0xffffff, emissiveMap: lcd.t, roughness: .2 }), [0, .306, 0], FLAT, false);
  const btn = [];
  for (const s of [-1, 1]) { const q = grp(chin, [s * 6.35, 0, -.2]); btn.push(q); put(q, lathe([[0, 0], [1.12, 0], [1.12, .22], [.9, .42], [0, .5]], 48), M.aqua); print(q, 1.4, 1.4, c => { c.fillStyle = '#fff'; icon(c, s < 0 ? 'prev' : 'next', .7, .7, .4); }, [0, .53, 0], FLAT); }
  const bar = grp(body, [0, 1.75, 17.05]); put(bar, ext(rr(5, 1.4, .68), .6, .22), M.chrome); print(bar, 2, 1, c => { c.fillStyle = '#0b3a66'; icon(c, 'play', .72, .5, .42); icon(c, 'pause', 1.32, .5, .42); }, [0, 0, .615]);
  // earphones
  put(body, lathe([[0, 0], [.55, 0], [.55, 1.5], [.4, 1.7], [0, 1.7]], 32), M.cord, [15.2, 1.95, 3], [0, 0, -Math.PI / 2]);
  put(body, tube([[16.2, 1.95, 3], [17.9, 1.6, 3.2], [19.4, .3, 5], [20.2, .22, 9], [18.6, .22, 13], [19.6, .22, 17], [19, .22, 19.5]], .2, 140, 14), M.cord);
  const bud = (x, z, ry) => { const b = grp(body, [x, .95, z]); b.rotation.set(-.35, ry, 0); put(b, lathe([[0, 0], [.85, .05], [1.05, .35], [.95, .75], [.5, 1.05], [0, 1.1]], 48), M.cord, [0, 0, 0], [Math.PI / 2, 0, 0]); put(b, new THREE.CircleGeometry(.72, 32), M.satin, [0, 0, -.01], [0, Math.PI, 0], false); put(b, lathe([[0, 0], [.27, 0], [.3, 1.7], [.22, 1.9], [0, 1.9]], 24), M.cord, [0, -.2, .55], [Math.PI * .56, 0, 0]); };
  put(body, tube([[19, .22, 19.5], [17.4, .22, 21.6], [14.4, .3, 21.6], [12.4, .7, 20.6]], .16, 60, 12), M.cord); put(body, tube([[19, .22, 19.5], [20.6, .22, 21.6], [20, .3, 24], [17.8, .7, 24.6]], .16, 60, 12), M.cord);
  bud(11.6, 20.2, 2.5); bud(16.9, 24.3, 2.3);
  const Y0 = 3.95, lS = { x: 0, v: 0 };
  const ch = changer({
    make: makeDisc, seat: [0, Y0, CZ], hover: [0, Y0 + 4, CZ + .6], outVia: [-15, Y0 + 11, CZ + 3], aside: [-42, Y0 + 13, CZ + 2], away: [-40, Y0 + 22, CZ + 16], inVia: [-12, Y0 + 14, CZ + 9],
    tilt: (k, s) => [.7 * k, 0, -.25 * k * s], thud: 1.8, onSeat: () => { wob = 1; },
  });
  const controls = [
    pushButton(btn[0], 'prev', 'Previous song', { depth: .24 }), pushButton(btn[1], 'next', 'Next song', { depth: .24 }), pushButton(bar, 'toggle', 'Play / pause', { dir: [0, 0, -1], depth: .3 }),
    { obj: hinge, action: 'lid', label: 'Open or close the lid', press() {}, update() {} },
  ];
  let sp = 0, acc = 1, wob = 0;
  const draw = (t, s) => {
    const g = lcd.g, k = g.createLinearGradient(0, 0, 0, 200); k.addColorStop(0, '#0b4f92'); k.addColorStop(1, '#052548'); g.fillStyle = k; g.fillRect(0, 0, 640, 200);
    g.fillStyle = '#c9f4ff'; g.textAlign = 'left'; line(g, ch.busy ? (ch.leaving ? 'Open' : 'Reading…') : s.lid ? 'Lid open' : ch.loaded ? titleOf(s.track) : 'Retrofy', 26, 82, 588, 58, 600);
    g.fillStyle = '#7fd6ff'; g.font = `400 40px ${F}`; if (ch.loaded) g.fillText(shortTime(s.ms), 26, 152);
    for (let i = 0; i < 22; i++) { const v = s.play ? 10 + 58 * Math.abs(Math.sin(t * 5 + i * .8) * Math.cos(t * 1.9 + i * .37)) : 6; g.fillStyle = '#8fe8ff'; g.fillRect(220 + i * 18, 168 - v, 11, v); }
    lcd.t.needsUpdate = true;
  };
  return player({
    root, body, ch, controls, parts: { hinge }, lid: true, seatPoint: V(0, Y0, CZ), view: { look: [2, 3, 1.4], dist: 88, yaw: -.4, pitch: .7, foot: [31, 34], cool: true },
    update(dt, t, s) {
      spring(lS, s.open, dt, s.open ? 2.1 : 2.8, s.open ? .5 : .64); hinge.rotation.x = -1.2 * Math.max(-.004, lS.x);
      sp = ease(sp, 2, s.play ? 1 : 0, dt); const d = ch.now.spin; d.rotation.y -= sp * 8 * dt;
      if (wob > .001) { wob *= Math.pow(.02, dt); d.rotation.x = Math.sin(t * 24) * .02 * wob; d.rotation.z = Math.cos(t * 21) * .02 * wob; }
      if ((acc += dt) > .06) { acc = 0; draw(t, s); }
    },
  });
}
