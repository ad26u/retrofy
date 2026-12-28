// iPod: a white speaker dock with a perforated steel front, and a white-and-steel pocket player with a click wheel.
// The old player rises out and drifts away; the next lines up over the cradle, slides down and wakes with the song.
import { coverCanvas, wrapText } from './kit.mjs';
import * as K from './pro.mjs';
const { THREE, RoundedBoxGeometry, TAU, V, std, phy, clamp, ease, rnd, rr, circ, ext, slab, lathe, inn, polar, put, grp, many, tube, tex, live, print, FLAT, F, brush, wood, rainbow, icon, line, label, shortTime, spring, pushButton, changer, player, volumeOnly, titleOf, artistOf, lerp3, bez, eio, eout, seg } = K;

export function build() {
  const root = new THREE.Group(), body = grp(root);
  const M = {
    white: phy({ color: 0xffffff, roughness: .14, clearcoat: 1, clearcoatRoughness: .02 }), steel: std({ color: 0xffffff, metalness: 1, roughness: .045 }), satin: std({ color: 0xdadcdf, metalness: 1, roughness: .24 }),
    dark: std({ color: 0x0f1012, roughness: .5 }), wheel: phy({ color: 0xd3d7dc, roughness: .42 }), rubber: std({ color: 0x2a2b2d, roughness: .9 }), led: std({ color: 0x222222, emissive: 0xffffff, emissiveIntensity: 1.2 }),
  };
  const W = 40, H = 12, D = 12, B = .9, CY = B + H / 2, FZ = D / 2;
  put(body, slab(24, 8.4, 3, .9, .25), M.rubber, [0, 0, 0]);
  put(body, ext(rr(W, H, 5), D, 3, 12, 28).translate(0, 0, -D / 2), M.white, [0, CY, 0]);
  // the front: a steel lip round a perforated cloth of tiny holes, with the two drivers just showing behind it
  const g0 = rr(W - 5.6, H - 5.4, 3.2), gl = rr(W - 4.9, H - 4.7, 3.55); gl.holes.push(rr(W - 5.7, H - 5.5, 3.15)); put(body, ext(gl, .5, .16), M.steel, [0, CY, FZ - .22]);
  const GW = W - 5.6, GH = H - 5.4, grid = tex(2048, Math.round(2048 * GH / GW), (g, w, h) => {
    g.fillStyle = '#8a8d93'; g.fillRect(0, 0, w, h); const u = w / GW;
    for (const s of [-1, 1]) { const x = w / 2 + s * 10.6 * u, k = g.createRadialGradient(x, h / 2, 0, x, h / 2, 3.4 * u); k.addColorStop(0, '#c2c5ca'); k.addColorStop(.28, '#8b8e94'); k.addColorStop(.3, '#4c4e53'); k.addColorStop(.82, '#a2a5ab'); k.addColorStop(.86, '#45474b'); k.addColorStop(1, '#8a8d93'); g.fillStyle = k; g.beginPath(); g.arc(x, h / 2, 3.4 * u, 0, 7); g.fill(); }
    g.fillStyle = 'rgba(8,8,10,.8)'; const p = 13; for (let j = 0; j * p * .866 < h; j++) for (let i = 0; i * p < w; i++) { g.beginPath(); g.arc(i * p + (j % 2) * p / 2, j * p * .866, 3.6, 0, 7); g.fill(); }
  });
  const gg = new THREE.ShapeGeometry(g0, 24); gg.attributes.uv.array.forEach((v, i, a) => { a[i] = i % 2 ? v / GH + .5 : v / GW + .5; }); put(body, gg, std({ map: grid, roughness: .42, metalness: .7 }), [0, CY, FZ + .03], null, false);
  put(body, new THREE.SphereGeometry(.16, 16, 10), M.led, [0, B + 1.55, FZ - .2], null, false);
  // cradle
  const T = B + H; put(body, slab(12, 5.6, 2.4, .5, .18), M.steel, [0, T - .22, 0]); put(body, slab(10.6, 3, 1.3, .1, .03), M.dark, [0, T + .24, 0], null, false);
  const vb = [];
  for (const s of [-1, 1]) { const q = grp(body, [s * 10.6, T - .06, .4]); vb.push(q); put(q, lathe([[0, 0], [1.3, 0], [1.3, .2], [1.05, .36], [0, .4]], 48), M.satin); print(q, 1.2, 1.2, c => { c.fillStyle = '#54575c'; c.fillRect(.32, .54, .56, .12); if (s > 0) c.fillRect(.54, .32, .12, .56); }, [0, .42, 0], FLAT); }
  // the player
  const PW = 9, PH = 15.4, G = {
    back: ext(rr(PW, PH, 1.15), 1.0, .46, 9), front: ext(rr(PW, PH, 1.15), .72, .26, 7), bez: ext(rr(7.5, 6, .34), .08, .03), scr: new THREE.PlaneGeometry(6.95, 5.4), gap: polar(3.16, 3.24),
    wheel: inn([[1.24, -.05], [1.26, .02], [2.2, .0], [3.1, .035], [3.16, -.05]], 128), hub: inn([[0, .0], [.7, .02], [1.1, .07], [1.17, -.03]], 64), gap2: polar(1.17, 1.25),
  };
  const bezM = phy({ color: 0x0a0b0d, roughness: .05, clearcoat: 1 }), gapM = std({ color: 0x9a9da1, roughness: .6 });
  function makePlayer() {
    const g = grp(body), pl = grp(g); pl.rotation.x = -.13;
    put(pl, G.back, M.steel, [0, 0, -.72]); put(pl, G.front, M.white, [0, 0, .02]); put(pl, G.bez, bezM, [0, 3.75, .69], null, false);
    const scr = live(720, 560); put(pl, G.scr, std({ color: 0, emissive: 0xffffff, emissiveMap: scr.t, emissiveIntensity: .96, roughness: .08 }), [0, 3.75, .775], null, false);
    const wh = grp(pl, [0, -3.55, .74]); wh.rotation.x = Math.PI / 2; put(wh, G.gap, gapM, [0, .006, 0], null, false); const wheel = grp(wh), hub = grp(wh); put(wheel, G.wheel, M.wheel, [0, .02, 0], null, false); put(hub, G.hub, M.white, [0, .02, 0], null, false); put(wh, G.gap2, gapM, [0, .012, 0], null, false);
    print(pl, 6.3, 6.3, c => { c.fillStyle = '#8b9096'; c.font = `600 .56px ${F}`; c.textAlign = 'center'; c.fillText('MENU', 3.15, .98); icon(c, 'prev', .98, 3.15, .34); icon(c, 'next', 5.32, 3.15, .34); icon(c, 'play', 2.88, 5.36, .34); icon(c, 'pause', 3.5, 5.36, .34); }, [0, -3.55, .8]);
    const m = { g, wheel, hub, pl, song: null, art: null, power: 1, tip: { x: 0, v: 0 } };
    m.set = (tr, col) => { m.song = tr; m.power = 0; m.art = coverCanvas(tr, col, () => { m.fresh = true; }); m.draw({}); };   // off until it sits in the dock: never the last song's picture
    m.draw = s => {
      const g = scr.g; g.globalAlpha = 1; g.fillStyle = '#000'; g.fillRect(0, 0, 720, 560); if (m.power <= 0) { scr.t.needsUpdate = true; return; }
      g.globalAlpha = Math.min(1, m.power); g.fillStyle = '#fff'; g.fillRect(0, 0, 720, 560); const k = g.createLinearGradient(0, 0, 0, 62); k.addColorStop(0, '#f6f7f8'); k.addColorStop(1, '#cfd3d8'); g.fillStyle = k; g.fillRect(0, 0, 720, 62);
      g.fillStyle = '#202225'; g.font = `600 34px ${F}`; g.textAlign = 'center'; g.fillText('Now Playing', 360, 43); g.fillStyle = '#3a8a3e'; g.fillRect(636, 20, 50, 24); g.fillRect(687, 27, 5, 10); g.fillStyle = '#2f7fe0'; icon(g, s.play ? 'play' : 'pause', 44, 32, 22);
      if (m.art) g.drawImage(m.art, 34, 96, 290, 290); g.textAlign = 'left'; g.fillStyle = '#111316'; g.font = `600 42px ${F}`; wrapText(g, titleOf(m.song), 356, 156, 330, 50, 3); g.fillStyle = '#6a6f76'; line(g, artistOf(m.song), 356, 340, 330, 36, 400);
      const p = s.prog; g.fillStyle = '#d9dde2'; g.beginPath(); g.roundRect(34, 432, 652, 24, 12); g.fill(); g.fillStyle = '#2f7fe0'; g.beginPath(); g.roundRect(34, 432, Math.max(24, 652 * p), 24, 12); g.fill();
      g.fillStyle = '#44484e'; g.font = `400 30px ${F}`; g.fillText(shortTime(s.ms), 34, 506); if (p > .003 && s.ms) { g.textAlign = 'right'; g.fillText('-' + shortTime(s.ms / p - s.ms), 686, 506); } g.globalAlpha = 1; scr.t.needsUpdate = true;
    };
    return m;
  }
  const PY = T + 7.9, ch = changer({
    make: makePlayer, seat: [0, PY, .2], hover: [0, PY + 3.4, .2], outVia: [-15, PY + 4, 1], aside: [-46, PY, 0], away: [-44, PY + 7, 16], inVia: [-12, PY + 6, 7], tilt: k => [-.35 * k, .6 * k, .3 * k], thud: 3.4,
  });
  // the click wheel: which part you press; turning it is the volume. It also gives a little where you press it.
  const zone = p => { const a = Math.atan2(-p.z, p.x); tipTo = a; if (Math.abs(a - Math.PI / 2) < Math.PI / 4) return null; if (Math.abs(a + Math.PI / 2) < Math.PI / 4) return ['toggle', 'Play / pause']; return Math.abs(a) < Math.PI / 4 ? ['next', 'Next song'] : ['prev', 'Previous song']; };
  let tipTo = 0, dir = 0, held = 0, sp = 0, acc = 1; const press = { x: 0, v: 0 }, hubP = { x: 0, v: 0 }; let hubHeld = 0;
  const controls = [
    { get obj() { return ch.now.hub; }, action: 'toggle', label: 'Play / pause', press() { hubHeld = .12; }, update() {} },
    { get obj() { return ch.now.wheel; }, zone, turn: true, press() { dir = tipTo; held = .12; }, update() {} },
    pushButton(vb[0], 'vol-', 'Quieter', { depth: .2 }), pushButton(vb[1], 'vol+', 'Louder', { depth: .2 }),
  ];
  return player({
    root, body, ch, controls, seatPoint: V(0, PY, .2), view: { look: [0, 13.4, 0], dist: 80, yaw: -.4, pitch: .2, foot: [40, 13], cool: true },
    update(dt, t, s) {
      sp = ease(sp, 3, s.play ? 1 : 0, dt); M.led.emissiveIntensity = .3 + sp * 1.6; held -= dt; hubHeld -= dt; spring(press, held > 0 ? 1 : 0, dt, 5, .6); spring(hubP, hubHeld > 0 ? 1 : 0, dt, 5, .6);
      const m = ch.now; m.wheel.rotation.set(Math.sin(dir) * -.05 * press.x, 0, Math.cos(dir) * -.05 * press.x); m.hub.position.y = -.07 * hubP.x;
      if (!ch.busy && ch.loaded) m.power = Math.min(1, m.power + dt * 2.4); if ((acc += dt) > .1 || m.power < 1 || m.fresh) { acc = 0; m.fresh = false; m.draw(s); }
    },
  });
}
