// Y2K: a see-through violet boombox with two chrome speakers, piano keys and a door that pops open.
// STOP goes down, the door tips out, the old tape lifts away, the next one drops in and the door carries it home.
import * as K from './pro.mjs';
const { THREE, RoundedBoxGeometry, TAU, V, std, phy, clamp, ease, rnd, rr, circ, ext, slab, lathe, inn, polar, put, grp, many, tube, tex, live, print, FLAT, F, brush, wood, rainbow, icon, line, label, shortTime, spring, pushButton, changer, player, volumeOnly, titleOf, artistOf, lerp3, bez, eio, eout, seg } = K;

export function build() {
  const root = new THREE.Group(), body = grp(root), W = 40, H = 17, D = 10, CY = 1.2 + H / 2, FZ = D / 2;
  const M = {
    chrome: std({ color: 0xffffff, metalness: 1, roughness: .05 }), satin: std({ color: 0xd9d6e6, metalness: 1, roughness: .25 }),
    dark: std({ color: 0x17131f, roughness: .55 }), lilac: phy({ color: 0xc9b2ff, roughness: .2, clearcoat: 1, clearcoatRoughness: .05 }), rubber: std({ color: 0x221a33, roughness: .85 }),
    pink: phy({ color: 0xff4fae, roughness: .12, clearcoat: 1, clearcoatRoughness: .03 }),
  };
  const jelly = (side, o) => phy({ color: 0x8a55ff, roughness: .08, clearcoat: 1, clearcoatRoughness: .03, transparent: true, opacity: o, side, depthWrite: false });
  // what you see inside
  const pcb = tex(1024, 512, (g, w, h) => {
    g.fillStyle = '#1c6f78'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(150,240,225,.5)'; g.lineWidth = 3;
    for (let i = 0; i < 80; i++) { let x = rnd(0, w) | 0, y = rnd(0, h) | 0; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 4; k++) { if (k % 2) x += rnd(-120, 120); else y += rnd(-90, 90); g.lineTo(x, y); } g.stroke(); g.fillStyle = '#ffe08a'; g.beginPath(); g.arc(x, y, 5, 0, 7); g.fill(); }
    for (let i = 0; i < 16; i++) { g.fillStyle = '#111'; g.fillRect(rnd(0, w - 80), rnd(0, h - 50), rnd(30, 90), rnd(24, 50)); }
  });
  put(body, ext(rr(W - 4, H - 3.6, 4), .5, .1), std({ map: pcb, roughness: .5, metalness: .2 }), [0, CY, -1.4], null, false).geometry.attributes.uv.array.forEach((v, i, a) => { a[i] = i % 2 ? v / 14 + .5 : v / 38 + .5; });
  for (const x of [-12.7, 12.7]) { put(body, lathe([[0, 0], [2.6, 0], [2.8, .2], [2.8, 2], [2.6, 2.2], [0, 2.2]], 48), M.satin, [x, CY, -3.2], [Math.PI / 2, 0, 0], false); }
  many(body, new THREE.CylinderGeometry(.42, .42, 1.6, 20), std({ color: 0xffb13b, roughness: .3, metalness: .3 }), 8, (o, i) => o.position.set(-6 + i * 1.7, CY + 5.6 + (i % 2) * .3, .2));
  put(body, tube([[-10, CY - 5, .4], [-6, CY - 6.3, 1], [0, CY - 6.6, .4], [7, CY - 6.2, 1.1], [11, CY - 4.6, .4]], .22, 60, 12), std({ color: 0xff5fae, roughness: .5 }), [0, 0, 0], null, false);
  put(body, tube([[-10, CY - 5.4, .8], [-5, CY - 6.9, .6], [2, CY - 6.4, 1.2], [11, CY - 5, .8]], .22, 60, 12), std({ color: 0x4fe3ff, roughness: .5 }), [0, 0, 0], null, false);
  const shell = ext(rr(W, H, 6.4), D, 1.7, 9, 28).translate(0, 0, -D / 2), fs = rr(W, H, 6.4); fs.holes.push(circ(-12.7, 0, 5.2), circ(12.7, 0, 5.2)); const front = ext(fs, D, 1.7, 9, 28).translate(0, 0, -D / 2);
  const back = put(body, shell, jelly(THREE.BackSide, .5), [0, CY, 0], null, true); back.renderOrder = 1;
  put(body, front, jelly(THREE.FrontSide, .34), [0, CY, 0], null, false).renderOrder = 3;
  // speakers
  const cones = [], halos = [];
  const coneG = lathe([[1.5, -1.15], [2.4, -.85], [3.5, -.25], [3.75, -.1]], 96), sur = inn([[3.7, -.1], [3.95, .22], [4.25, .22], [4.5, -.05]], 96);
  for (const x of [-12.7, 12.7]) {
    const s = grp(body, [x, CY, FZ]); const f = grp(s); f.rotation.x = Math.PI / 2;
    put(f, inn([[4.4, -.3], [4.6, .5], [4.95, .78], [5.5, .82], [5.95, .5], [6.05, -.3]], 128), M.chrome).renderOrder = 4;
    put(f, inn([[0, -1.7], [4.5, -1.7], [4.55, .1]], 96), M.dark, [0, 0, 0], null, false);
    const hal = std({ color: 0x220033, emissive: x < 0 ? 0xff3fb4 : 0x35d8ff, emissiveIntensity: .8 }); halos.push(hal);
    put(f, new THREE.TorusGeometry(4.55, .09, 10, 120), hal, [0, .32, 0], [Math.PI / 2, 0, 0], false);
    const c = grp(f); cones.push(c);
    put(c, sur, M.rubber, [0, 0, 0], null, false);
    const cm = phy({ color: 0xe9e4f7, metalness: .75, roughness: .28, side: THREE.DoubleSide }); put(c, coneG, cm, [0, 0, 0], null, false);
    put(c, new THREE.SphereGeometry(1.62, 48, 20, 0, TAU, 0, Math.PI / 2), M.chrome, [0, -1.15, 0], null, false).scale.y = .62;
    many(f, lathe([[0, 0], [.26, 0], [.26, .1], [.16, .16], [0, .1]], 20), M.satin, 6, (o, i) => { const a = i / 6 * TAU + .52; o.position.set(Math.cos(a) * 5.28, .78, Math.sin(a) * 5.28); });
  }
  // cassette bay
  const dy = CY + 1.15, bay = grp(body, [0, dy, FZ]);
  const fr = rr(13.6, 9.8, 1.5); fr.holes.push(rr(11.9, 8.1, .9)); put(bay, ext(fr, 1.3, .34, 6), M.chrome, [0, 0, -.35]);
  put(bay, new THREE.PlaneGeometry(12.2, 8.4), M.dark, [0, 0, -.32], null, false);
  many(bay, new THREE.CylinderGeometry(.42, .42, 1, 6), M.satin, 2, (o, i) => { o.position.set(i ? 2.1 : -2.1, -.5, .1); o.rotation.x = Math.PI / 2; });
  const door = grp(bay, [0, -4, .25]), tapeAt = [0, 3.95, 0];
  const cb = rr(11, 7, .55); cb.holes.push(circ(-2.1, -.45, .62), circ(2.1, -.45, .62));
  const G = { shell: ext(cb, .5, .1), lab: new THREE.PlaneGeometry(9.9, 6.1), win: ext(rr(6, 2.1, 1), .12, .04), screw: new THREE.CylinderGeometry(.19, .19, .06, 16), tooth: new THREE.BoxGeometry(.13, .24, .2) };
  const ringS = new THREE.Shape(); ringS.absarc(0, 0, .82, 0, TAU); ringS.holes.push(circ(0, 0, .5)); G.hub = ext(ringS, .2, .05, 3);
  const hubM = std({ color: 0xffffff, roughness: .35 }), winM = phy({ color: 0x2a1238, roughness: .06, clearcoat: 1, transparent: true, opacity: .55 }), spoolM = std({ color: 0x3a1c14, roughness: .35, metalness: .3 });
  function makeTape() {
    const g = grp(door), shellM = phy({ color: 0xff5fb8, roughness: .14, clearcoat: 1, transparent: true, opacity: .84 }), reels = [];
    const lb = label(1024, 640, (c, art, tr, col, w, h) => {
      c.beginPath(); c.roundRect(0, 0, w, h, 34); c.clip(); c.drawImage(art, 0, 96, 512, 320, 0, 0, w, h);
      c.fillStyle = 'rgba(255,255,255,.95)'; c.beginPath(); c.roundRect(34, 30, w - 68, 178, 22); c.fill();
      c.fillStyle = '#2a1a4a'; line(c, titleOf(tr), 70, 114, 740, 74, 700); c.fillStyle = '#75659a'; line(c, artistOf(tr), 70, 178, 740, 46, 400); c.fillStyle = col; c.font = `700 92px ${F}`; c.fillText('A', w - 142, 150);
      c.globalCompositeOperation = 'destination-out'; c.beginPath(); c.roundRect(196, 262, w - 392, 224, 112); c.fill();
    });
    put(g, G.shell, shellM); put(g, G.lab, std({ map: lb.t, transparent: true, roughness: .55 }), [0, 0, .512], null, false); put(g, G.win, winM, [0, -.52, .47], null, false);
    const spools = [-2.1, 2.1].map(x => put(g, new THREE.CircleGeometry(1, 48), spoolM, [x, -.45, .14], null, false));
    for (const x of [-2.1, 2.1]) { const q = grp(g, [x, -.45, .5]); reels.push(q); put(q, G.hub, hubM, [0, 0, 0], null, false); many(q, G.tooth, hubM, 6, (o, i) => { const a = i / 6 * TAU; o.position.set(Math.cos(a) * .42, Math.sin(a) * .42, .1); o.rotation.z = a - Math.PI / 2; }); }
    many(g, G.screw, M.satin, 4, (o, i) => { o.position.set(i % 2 ? 5.05 : -5.05, i < 2 ? 3.05 : -3.05, .51); o.rotation.x = Math.PI / 2; });
    return { g, reels, spools, set(tr, col, r) { lb.set(tr, col, r); shellM.color.set(col || '#ff5fb8'); } };
  }
  const pane = put(door, ext(rr(11.8, 8, .85), .28, .1), phy({ color: 0xe6dcff, roughness: .03, transparent: true, opacity: .13, clearcoat: 1, clearcoatRoughness: .02, depthWrite: false }), [0, 4, .75], null, false); pane.renderOrder = 6;
  const tab = put(door, ext(rr(3.4, .7, .34), .3, .1), M.chrome, [0, 7.65, .95], null, false);
  // light bar and two candy knobs under the bay
  const LEDS = 15, led = []; put(body, ext(rr(9.8, 1.5, .74), .3, .1), M.dark, [0, CY - 5.75, FZ - .05]).renderOrder = 4;
  for (let i = 0; i < LEDS; i++) { const m = std({ color: 0x140a20, emissive: new THREE.Color().setHSL(.86 - i / LEDS * .34, 1, .58), emissiveIntensity: 0 }); led.push(m); put(body, ext(rr(.42, .86, .2), .12, .04, 2, 6), m, [-4.2 + i * .6, CY - 5.75, FZ + .22], null, false); }
  const kG = lathe([[0, 0], [1.18, 0], [1.18, .5], [1, .82], [.7, .74], [0, .7]], 48);
  const knobs = [];
  for (const s of [-1, 1]) { const k = grp(body, [s * 6.4, CY - 5.75, FZ - .05]); k.rotation.x = Math.PI / 2; k.scale.setScalar(.82); knobs.push(k); put(k, kG, s < 0 ? M.pink : phy({ color: 0x35cfff, roughness: .12, clearcoat: 1 })); put(k, new THREE.BoxGeometry(.13, .06, .6), std({ color: 0xffffff }), [0, .84, -.6], null, false); }
  // piano keys in their tray
  const T = 1.2 + H; put(body, slab(17.4, 5.2, 1, .5, .15), M.dark, [0, T - .28, .6]);
  const keys = [], sy = ['prev', 'play', 'next', 'stop', 'open'];
  sy.forEach((k, i) => {
    const g = grp(body, [-6.5 + i * 3.25, T + .1, .6]); g.rotation.x = .05; keys.push({ g, y: { x: 0, v: 0 }, held: 0 });
    put(g, new RoundedBoxGeometry(3.02, 1.1, 4.4, 6, .38), i === 1 ? M.pink : M.chrome, [0, .35, 0]);
    print(g, 1.6, 1.6, c => { c.fillStyle = i === 1 ? '#fff' : '#1d1238'; icon(c, k, .8, .8, .56); }, [0, .915, .5], FLAT);
  });
  // handle
  for (const s of [-1, 1]) { const j = grp(body, [s * 14.6, T - .5, -1.8]); put(j, lathe([[0, 0], [1.25, 0], [1.25, .5], [1, .75], [.85, 1.5], [0, 1.6]], 48), M.chrome); }
  put(body, tube([[-14.6, T + .6, -1.8], [-14.5, T + 2.6, -1.8], [-13, T + 4.4, -1.8], [-9.5, T + 5, -1.8], [0, T + 5.15, -1.8], [9.5, T + 5, -1.8], [13, T + 4.4, -1.8], [14.5, T + 2.6, -1.8], [14.6, T + .6, -1.8]], .5, 160, 24), M.chrome);
  put(body, tube([[-8, T + 5.08, -1.8], [0, T + 5.15, -1.8], [8, T + 5.08, -1.8]], .86, 40, 28), M.lilac);
  for (const s of [-1, 1]) put(body, new THREE.SphereGeometry(.86, 28, 16), M.lilac, [s * 8, T + 5.08, -1.8]);
  for (const x of [-11, 11]) put(body, slab(5, 6, 1.2, 1.5, .4), M.rubber, [x, 0, 0]);
  print(body, 6, 1.1, g => { g.fillStyle = '#fff'; g.font = `700 .78px ${F}`; g.textAlign = 'center'; g.fillText('Retrofy', 3, .55); }, [0, CY + 6.95, FZ + .02]).renderOrder = 7;
  const HOV = [0, 14.4, .3];
  const ch = changer({
    make: makeTape, seat: tapeAt, hover: HOV, outVia: [-14, 19, 3], aside: [-44, 15, 3], away: [-42, 26, 14], inVia: [-10, 23, 2], tilt: k => [-.5 * k, .4 * k, .25 * k], thud: 2.4,
    onTake: () => { keys[3].held = .25; },
  });
  // the keys go down when pressed; PLAY stays down while it plays
  const acts = ['prev', 'play', 'next', 'pause', 'lid'], names = ['Previous song', 'Play', 'Next song', 'Stop', 'Open or close the door'];
  let playing = false;
  const controls = keys.map((k, i) => ({ obj: k.g, action: acts[i], label: names[i], press() { k.held = .16; }, update(dt) { if (k.held > 0) k.held -= dt; spring(k.y, k.held > 0 ? -.5 : i === 1 && playing ? -.32 : 0, dt, 4, .55); k.g.position.y = T + .1 + k.y.x; } }));
  controls.push({ obj: door, action: 'lid', label: 'Open or close the door', press() {}, update() {} }, ...knobs.map(k => volumeOnly(k, 'Volume · turn it')));
  const dS = { x: 0, v: 0 }; let sp = 0;
  return player({
    root, body, ch, controls, parts: { door }, lid: true, hum: true, seatPoint: V(0, dy, FZ + 1), view: { look: [0, 11.4, 0], dist: 74, yaw: -.42, pitch: .2, foot: [40, 12] },
    update(dt, t, s) {
      playing = s.play; spring(dS, s.open, dt, s.open ? 2.6 : 3.2, s.open ? .45 : .62); door.rotation.x = .5 * Math.max(-.02, dS.x);   // pops past its stop, shuts with a small bounce
      sp = ease(sp, 4, s.play ? 1 : 0, dt); const m = ch.now; m.reels.forEach(r => { r.rotation.z -= dt * 2.6 * sp; }); m.spools[0].scale.setScalar(1.95 - s.prog * .85); m.spools[1].scale.setScalar(1.1 + s.prog * .85);
      const beat = Math.pow(Math.max(0, Math.sin(t * 6.6)), 3) * sp; cones.forEach(c => { c.position.y = beat * .28; }); halos.forEach(h => { h.emissiveIntensity = .5 + sp * 1.4 + beat * 2; });
      const lv = sp * (.5 + .32 * Math.sin(t * 6.6) + .18 * Math.sin(t * 15.1)) * LEDS; led.forEach((q, i) => { q.emissiveIntensity = i < lv ? 2.2 : .06; });
      knobs.forEach(k => { k.rotation.y = ease(k.rotation.y, 12, (.5 - s.vol) * 4.4, dt); });
    },
  });
}
