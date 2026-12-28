// Tokyo: a MiniDisc deck cut from one block of aluminium, with a slot and a glowing display behind smoked glass.
// The disc pops out, the next one is lined up with the slot and slides home; the songs before it lie on top.
import * as K from './pro.mjs';
const { THREE, RoundedBoxGeometry, TAU, V, std, phy, clamp, ease, rnd, rr, circ, ext, slab, lathe, inn, polar, put, grp, many, tube, tex, live, print, FLAT, F, brush, wood, rainbow, icon, line, label, shortTime, spring, pushButton, changer, player, volumeOnly, titleOf, artistOf, lerp3, bez, eio, eout, seg } = K;

export function build() {
  const root = new THREE.Group(), body = grp(root), br = brush();
  const M = {
    face: phy({ color: 0xf0eee8, metalness: 1, roughness: .4, roughnessMap: br, anisotropy: .6 }), body: std({ color: 0xd6d4cf, metalness: 1, roughness: .42 }), dial: phy({ color: 0xf0eeea, metalness: 1, roughness: .26, anisotropy: .9, anisotropyRotation: Math.PI / 2 }),
    glass: phy({ color: 0x07090b, roughness: .04, clearcoat: 1, clearcoatRoughness: .02 }), dark: std({ color: 0x101113, roughness: .55 }), chrome: std({ color: 0xffffff, metalness: 1, roughness: .07 }), satin: std({ color: 0xd8d6d0, metalness: 1, roughness: .24 }),
    red: phy({ color: 0xd8321f, roughness: .28, clearcoat: .7 }), rubber: std({ color: 0x141414, roughness: .9 }), led: std({ color: 0x240604, emissive: 0xff3a22, emissiveIntensity: 1.6 }),
  };
  const W = 36, H = 10.4, D = 22, B = 1.4, FZ = D / 2 + .9, CY = B + H / 2;
  for (const [x, z] of [[-13.5, -7.5], [13.5, -7.5], [-13.5, 8], [13.5, 8]]) { put(body, lathe([[0, 0], [1.6, 0], [1.8, .2], [1.8, .7], [0, .7]], 40), M.rubber, [x, 0, z]); put(body, lathe([[0, 0], [2.1, 0], [2.2, .1], [2.2, .7], [0, .8]], 56), M.chrome, [x, .65, z]); }
  put(body, slab(W - .8, D, 1.5, H - .5, .35), M.body, [0, B + .15, 0]);
  put(body, ext(rr(W, H, 1.5), 1.7, .38, 7), M.face, [0, CY, D / 2 - .8]);
  many(body, slab(.42, 6.4, .2, .06, .01, 1), M.dark, 26, (o, i) => o.position.set(-10 + i * .8, B + H - .345, -6), false);
  // one sheet of smoked glass holds the slot and the display
  const gy = CY + 1.75; put(body, ext(rr(23.4, 4.9, 1), .5, .14), M.glass, [-4.6, gy, FZ - .28]);
  const slot = grp(body, [-11.4, gy + .5, FZ + .2]); put(slot, ext(rr(8.2, .95, .3), .1, .02), M.dark, [0, 0, -.05], null, false);
  const lip = rr(8.7, 1.4, .5); lip.holes.push(rr(8, .8, .28)); put(slot, ext(lip, .3, .1), M.satin, [0, 0, -.05]);
  print(body, 7, .9, g => { g.fillStyle = '#c9c6bd'; g.font = `600 .56px ${F}`; g.textAlign = 'center'; g.fillText('MiniDisc', 3.5, .45); }, [-11.4, gy - 1.2, FZ + .235]);
  const vfd = live(1024, 300); put(body, new THREE.PlaneGeometry(13, 3.8), phy({ color: 0x07090b, roughness: .04, clearcoat: 1, clearcoatRoughness: .02, emissive: 0xffffff, emissiveMap: vfd.t, emissiveIntensity: 1.25 }), [.25, gy, FZ + .235], null, false);
  // keys: a row of pills, one of them red
  const keys = ['prev', 'play', 'next', 'stop', 'open'], kM = [];
  keys.forEach((k, i) => { const g = grp(body, [-13.6 + i * 3.5, CY - 2.9, FZ - .1]); kM.push(g); const s = rr(3, 1.3, .64); put(body, ext(rr(3.24, 1.54, .76), .06, .01, 1), M.dark, [-13.6 + i * 3.5, CY - 2.9, FZ - .05], null, false); put(g, ext(s, .62, .2), k === 'play' ? M.red : M.satin); print(g, 1.4, 1, c => { c.fillStyle = k === 'play' ? '#fff' : '#33322e'; icon(c, k, .7, .5, .34); }, [0, 0, .635]); });
  put(body, inn([[.42, 0], [.42, .16], [.72, .16], [.78, 0]], 40), M.chrome, [4.6, CY - 2.9, FZ - .1], [Math.PI / 2, 0, 0]); put(body, new THREE.CircleGeometry(.42, 24), M.dark, [4.6, CY - 2.9, FZ - .08], null, false);
  put(body, new THREE.SphereGeometry(.2, 16, 10), M.led, [6.7, CY - 2.9, FZ - .06], null, false);
  // the jog dial
  const jog = grp(body, [12.5, CY, FZ - .1]); jog.rotation.x = Math.PI / 2;
  put(jog, inn([[3.5, .02], [3.95, .02], [3.95, .06], [3.5, .06]], 96), M.dark, [0, 0, 0], null, false);
  const dial = grp(jog); put(dial, lathe([[0, 0], [3.4, 0], [3.4, 1.5], [3.2, 1.85], [2.95, 1.9], [2.75, 1.7], [0, 1.6]], 128), M.dial);
  many(dial, new THREE.CylinderGeometry(.085, .085, 1.15, 6), M.satin, 96, (o, i) => { const a = i / 96 * TAU; o.position.set(Math.cos(a) * 3.4, .85, Math.sin(a) * 3.4); });
  put(dial, inn([[0, 1.55], [.55, 1.62], [.72, 1.74]], 32), M.satin, [0, 0, -1.8], null, false);
  const ringL = std({ color: 0x0a0a0a, emissive: 0x7ff3de, emissiveIntensity: 1.4 }); put(jog, new THREE.TorusGeometry(3.72, .06, 8, 120, Math.PI * 1.35), ringL, [0, .09, 0], [Math.PI / 2, 0, Math.PI * .825 ], false);
  many(jog, new THREE.BoxGeometry(.06, .04, .34), M.dark, 25, (o, i) => { const a = -Math.PI * 1.25 + i / 24 * Math.PI * 1.5; o.position.set(Math.cos(a) * 4.35, .1, Math.sin(a) * 4.35); o.rotation.y = -a + Math.PI / 2; });
  print(body, 6, .9, g => { g.fillStyle = '#3c3a35'; g.font = `600 .6px ${F}`; g.fillText('Retrofy', .1, .45); }, [8.4, CY - 4.3 + .1, FZ - .085]);
  // MiniDiscs: a clear tinted cartridge with the disc inside, a steel shutter and a printed label
  const cG = { shell: ext(rr(7.2, 6.8, .4), .56, .14).rotateX(-Math.PI / 2), disc: polar(.9, 3.15, 96), bow: polar(.9, 3.1, 96), hub: polar(0, .9, 48), lab: new THREE.PlaneGeometry(5.9, 3.2), shut: new RoundedBoxGeometry(4.6, .66, 2.1, 4, .1), rib: new THREE.BoxGeometry(.06, .02, 1.3) };
  const discM = phy({ color: 0xe8d9b8, metalness: 1, roughness: .12 }), bowM = rainbow(.5);
  function makeCart(parent = body) {
    const g = grp(parent), shellM = phy({ color: 0x2f7fe0, roughness: .1, clearcoat: 1, transparent: true, opacity: .55 }); put(g, cG.shell, shellM).renderOrder = 2;
    const spin = grp(g, [0, .27, 0]); put(spin, cG.disc, discM, [0, 0, 0], null, false); put(spin, cG.bow, bowM, [0, .01, 0], null, false); put(spin, cG.hub, M.satin, [0, .012, 0], null, false);
    const lb = label(700, 380, (c, art, tr, col, w, h) => {
      c.beginPath(); c.roundRect(0, 0, w, h, 22); c.clip(); c.fillStyle = '#fbf7ee'; c.fillRect(0, 0, w, h); c.drawImage(art, 0, 0, 380, 380); c.fillStyle = '#1b1a18'; c.font = `600 40px ${F}`;
      let y = 92; const ls = titleOf(tr).split(/\s+/).reduce((l, z) => { const n = l.length - 1; if (l[n] && (l[n] + ' ' + z).length < 13) l[n] += ' ' + z; else l.push(z); return l; }, []).slice(0, 4);
      for (const q of ls) { line(c, q, 406, y, 270, 40, 600); y += 50; } c.fillStyle = '#7a756a'; line(c, artistOf(tr), 406, y + 6, 270, 30, 400); c.fillStyle = col; c.fillRect(406, 312, 70, 10);
    });
    put(g, cG.lab, std({ map: lb.t, transparent: true, roughness: .5 }), [0, .572, 1.45], FLAT, false).renderOrder = 3;
    put(g, cG.shut, M.chrome, [.6, .28, -2.4]); many(g, cG.rib, M.dark, 5, (o, i) => o.position.set(1.7 + i * .2, .616, -2.4));
    return { g, spin, set(tr, col, r) { lb.set(tr, col, r); shellM.color.set(col || '#2f7fe0'); } };
  }
  // the last two songs lie on top of the deck, the newest one on top
  const pile = [makeCart(), makeCart()]; pile.forEach((p, i) => { p.g.visible = false; p.g.position.set(i ? 7.4 : 8.6, B + H - .33 + i * .58, i ? 2.9 : 2.4); p.g.rotation.y = i ? .22 : -.32; }); const past = [];
  const IN = [-11.4, gy + .22, FZ - 5.2], POP = [-11.4, gy + .22, FZ + 1.6], FRONT = [-11.4, gy + .22, FZ + 5.4], VIA = [-20, gy + 7, FZ + 8], ASIDE = [-44, gy + 9, FZ + 5];
  let last = null;
  const ch = changer({
    make: () => { const m = makeCart(), set = m.set; m.set = (tr, col, r) => { m.song = [tr, col]; set(tr, col, r); }; return m; },
    seat: IN, hover: FRONT, away: [-42, gy + 15, FZ + 20], inVia: [-20, gy + 8, FZ + 14], tilt: k => [.5 * k, .3 * k, -.12 * k], thud: 3,
    out: u => (u < .32 ? lerp3(IN, POP, eout(u / .32) + Math.sin(u / .32 * Math.PI) * .06) : bez(POP, VIA, ASIDE, eio((u - .32) / .68))),
    onTake: m => { if (m.song) { past.unshift(m.song); past.length = Math.min(2, past.length); past.slice().reverse().forEach((s, i) => { pile[i].set(...s); pile[i].g.visible = true; }); } },
  });
  const acts = ['prev', 'play', 'next', 'pause', 'lid'], names = ['Previous song', 'Play', 'Next song', 'Pause', 'Eject'];
  const controls = kM.map((k, i) => pushButton(k, acts[i], names[i], { dir: [0, 0, -1], depth: .28 }));
  controls.push({ obj: jog, action: 'next', label: 'Next song', turn: true, spin(da) { extra -= da; }, press() { kick = 5; }, update() {} });
  const lS = { x: 0, v: 0 }; let sp = 0, acc = 1, kick = 0, extra = 0;
  const draw = (t, s) => {
    const g = vfd.g; g.shadowBlur = 0; g.fillStyle = '#000'; g.fillRect(0, 0, 1024, 300); g.shadowBlur = 16; g.shadowColor = '#4fe8cf'; g.fillStyle = '#a5fff0'; g.textAlign = 'left';
    const big = ch.busy ? (ch.leaving ? 'Eject' : 'Reading…') : s.lid ? 'Open' : ch.loaded ? titleOf(s.track) : 'No disc';
    line(g, big, 40, 104, 944, 78, 600); g.fillStyle = '#5fd6c4'; if (ch.loaded && !s.lid) line(g, artistOf(s.track), 40, 172, 430, 46, 400);
    g.fillStyle = '#ffb067'; g.shadowColor = '#ff8a2a'; g.font = `600 50px ${F}`; g.fillText(s.play ? 'Play' : ch.loaded ? 'Pause' : 'Stop', 40, 252); g.fillStyle = '#a5fff0'; g.shadowColor = '#4fe8cf'; if (ch.loaded) g.fillText(shortTime(s.ms), 200, 252); g.shadowBlur = 8;
    for (let i = 0; i < 16; i++) { const n = s.play ? 1 + Math.floor(8 * Math.abs(Math.sin(t * 4.4 + i * .9) * Math.cos(t * 1.7 + i * .31))) : 1; for (let j = 0; j < 8; j++) { g.fillStyle = j < n ? (j > 5 ? '#ff7a4a' : '#7ff3de') : 'rgba(127,243,222,.09)'; g.fillRect(500 + i * 30, 256 - j * 14, 22, 9); } }
    vfd.t.needsUpdate = true;
  };
  return player({
    root, body, ch, controls, lid: true, parts: { extra: pile.map(p => p.g) }, seatPoint: V(...FRONT), view: { look: [0, 6.4, 0], dist: 74, yaw: -.42, pitch: .34, foot: [36, 23] },
    update(dt, t, s) {
      spring(lS, s.lid ? 1 : 0, dt, 2.4, .6); const m = ch.now;
      if (!ch.busy) { const k = Math.max(0, lS.x); m.g.visible = ch.loaded && k > .02; if (m.g.visible) ch.hold(m, lerp3(IN, POP, k), 0); }
      sp = ease(sp, 3, s.play ? 1 : 0, dt); kick = Math.max(0, kick - dt * 12); m.spin.rotation.y -= sp * 6 * dt; extra -= kick * dt;
      dial.rotation.y = ease(dial.rotation.y, 14, extra - (s.vol - .5) * 4.2, dt); ringL.emissiveIntensity = .5 + sp * 1.4; M.led.emissiveIntensity = s.play ? 2.2 : .3;
      if ((acc += dt) > .06) { acc = 0; draw(t, s); }
    },
  });
}
