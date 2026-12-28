// Vinyls: a walnut turntable with a champagne aluminium top, a strobe platter and a curved tonearm.
// The arm goes home, the record is lifted off and the next one is levelled over the spindle and let down.
import * as K from './pro.mjs';
const { THREE, RoundedBoxGeometry, TAU, V, std, phy, clamp, ease, rnd, rr, circ, ext, slab, lathe, inn, polar, put, grp, many, tube, tex, live, print, FLAT, F, brush, wood, rainbow, icon, line, label, shortTime, spring, pushButton, changer, player, volumeOnly, titleOf, artistOf, lerp3, bez, eio, eout, seg } = K;

export function build() {
  const root = new THREE.Group(), body = grp(root), br = brush(), w = wood('walnut', { rep: [1 / 46, 1 / 46], depth: .5 });
  const M = {
    wood: phy({ ...w, roughness: .8, clearcoat: .35, clearcoatRoughness: .28 }),
    plate: phy({ color: 0xc9b48f, metalness: 1, roughness: .46, roughnessMap: br, anisotropy: .55 }),
    alu: phy({ color: 0xcfcdc9, metalness: 1, roughness: .32, anisotropy: .8, anisotropyRotation: Math.PI / 2 }),
    chrome: std({ color: 0xffffff, metalness: 1, roughness: .06 }), brass: std({ color: 0xd9ab58, metalness: 1, roughness: .2 }),
    black: std({ color: 0x121213, roughness: .5 }), rubber: std({ color: 0x161617, roughness: .88 }),
    satin: std({ color: 0xcfcac2, metalness: 1, roughness: .26 }), glow: std({ color: 0x220a02, emissive: 0xff6a22, emissiveIntensity: 0 }),
  };
  for (const [x, z] of [[-18, -13], [18, -13], [-18, 13], [18, 13]]) {
    put(body, lathe([[0, 0], [2.1, 0], [2.4, .3], [2.4, .8], [0, .8]], 48), M.rubber, [x, 0, z]);
    put(body, lathe([[0, 0], [2.5, 0], [2.7, .18], [2.7, .75], [2.5, .95], [0, .95]], 64), M.brass, [x, .75, z]);
  }
  put(body, slab(46, 36, 3.4, 5.6, .55, 7), M.wood, [0, 1.6, 0]);
  put(body, slab(44.6, 34.6, 3, .5, .02), M.black, [0, 7, 0]);
  put(body, slab(45.4, 35.4, 3.2, .75, .2), M.plate, [0, 7.4, 0]);
  const Y = 8.15, PX = -5.2, PZ = 0;
  // platter: a machined ring with a strobe band, sitting in its own shadow gap
  put(body, polar(0, 16.5), M.black, [PX, Y + .012, PZ], null, false);
  put(body, lathe([[16.5, 0], [16.75, 0], [16.75, .1], [16.5, .1]], 128), M.satin, [PX, Y, PZ]);
  const plat = grp(body, [PX, Y + .25, PZ]);
  put(plat, lathe([[0, 0], [15.3, 0], [15.7, .25], [15.7, 1.55], [15.45, 1.85], [15.1, 1.95], [15.1, 1.75], [0, 1.75]], 160), M.alu);
  many(plat, new THREE.SphereGeometry(.17, 10, 8), M.black, 288, (o, i) => { const row = i % 3, a = i / 288 * TAU; o.position.set(Math.cos(a) * 15.7, .5 + row * .38, Math.sin(a) * 15.7); o.scale.set(1, .8, 1); });
  const ridges = [[0, 0]]; for (let r = 5.6; r < 14.8; r += .46) ridges.push([r, 0], [r + .08, .07], [r + .3, .07], [r + .38, 0]);
  put(plat, inn([[0, .18], [5.2, .18], [5.3, .1], ...ridges.slice(1).map(p => [p[0], p[1] + .12]), [14.95, 0]], 128), M.rubber, [0, 1.72, 0]);
  // the record
  const groove = tex(8, 2048, (g, W, H) => { for (let y = 0; y < H; y++) { const v = 105 + 70 * Math.sin(y * 1.9) + rnd(-30, 30); g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(0, y, W, 1); } for (const y of [40, 420, 800, 1190, 1560, 1960]) { g.fillStyle = '#383838'; g.fillRect(0, y, W, 16); } }, { srgb: false });
  const edgeG = lathe([[0, 0], [14.85, 0], [15, .1], [14.85, .2], [0, .2]], 160), edgeM = std({ color: 0x08080a, roughness: .4 }), topG = polar(5.1, 14.85, 256);
  const topM = phy({ color: 0x060607, roughness: .5, roughnessMap: groove, bumpMap: groove, bumpScale: .5, anisotropy: 1, anisotropyRotation: Math.PI / 2, clearcoat: .25, clearcoatRoughness: .3 });
  function makeRecord() {
    const g = grp(body), spin = grp(g); put(spin, edgeG, edgeM); put(spin, topG, topM, [0, .206, 0], null, false);
    const lb = label(1024, 1024, (c, art, tr) => {
      c.beginPath(); c.arc(512, 512, 512, 0, 7); c.clip(); c.drawImage(art, 0, 0, 1024, 1024);
      const k = c.createLinearGradient(0, 640, 0, 1000); k.addColorStop(0, 'rgba(10,6,4,0)'); k.addColorStop(.55, 'rgba(10,6,4,.72)'); c.fillStyle = k; c.fillRect(0, 600, 1024, 424);
      c.fillStyle = '#fff6e6'; c.textAlign = 'center'; line(c, titleOf(tr), 512, 822, 620, 62, 700); c.fillStyle = 'rgba(255,246,230,.8)'; line(c, artistOf(tr), 512, 886, 460, 42, 400);
      c.strokeStyle = 'rgba(0,0,0,.35)'; c.lineWidth = 6; c.beginPath(); c.arc(512, 512, 488, 0, 7); c.stroke();
    });
    put(spin, new THREE.CircleGeometry(4.95, 96), phy({ map: lb.t, roughness: .55, clearcoat: .15 }), [0, .215, 0], FLAT, false);
    return { g, spin, set: lb.set };
  }
  put(plat, lathe([[0, 0], [.34, 0], [.34, 1.1], [.2, 1.4], [0, 1.46]], 32), M.chrome, [0, 1.9, 0]);

  // tonearm: gimbal, curved tube, knurled counterweight, angled headshell
  const AX = 16.2, AZ = -9.6, L = 23.2, arm = grp(body, [AX, Y, AZ]);
  put(arm, lathe([[0, 0], [4.1, 0], [4.1, .3], [3.8, .5], [2.9, .55], [2.8, 1.3], [2.5, 1.5], [0, 1.5]], 96), M.satin);
  many(arm, new THREE.BoxGeometry(.05, .06, .36), M.black, 40, (o, i) => { const a = i / 40 * TAU; o.position.set(Math.cos(a) * 3.35, .55, Math.sin(a) * 3.35); o.rotation.y = -a + Math.PI / 2; });
  put(arm, lathe([[0, 0], [1.15, 0], [1.15, 1.9], [.9, 2.1], [0, 2.1]], 64), M.chrome, [0, 1.5, 0]);
  const swing = grp(arm, [0, 4.35, 0]);
  for (const s of [-1, 1]) { put(swing, new RoundedBoxGeometry(.45, 2.2, 1.7, 4, .2), M.satin, [s * 1.25, .1, 0]); put(swing, lathe([[0, 0], [.42, 0], [.42, .16], [0, .2]], 32), M.brass, [s * 1.48, .3, 0], [0, 0, -s * Math.PI / 2]); }
  put(swing, new RoundedBoxGeometry(2.9, .4, 1.7, 4, .18), M.satin, [0, -.95, 0]);
  const lift = grp(swing, [0, .3, 0]);
  put(lift, lathe([[0, -1.1], [.62, -1.1], [.72, -.95], [.72, .95], [.62, 1.1], [0, 1.1]], 48), M.chrome, [0, 0, 0], [Math.PI / 2, 0, 0]);
  const hd = .38, end = [Math.sin(hd) * 3.9, 0, L - Math.cos(hd) * 3.9];
  put(lift, tube([[0, 0, 0], [0, 0, 4.5], [.45, 0, 8.5], [1.55, 0, 13], [1.95, 0, 16.5], end], .3, 120), M.chrome);
  put(lift, lathe([[0, 0], [.42, 0], [.42, 5.4], [0, 5.4]], 32), M.chrome, [0, 0, -.6], [-Math.PI / 2, 0, 0]);
  const cw = grp(lift, [0, 0, -3]); cw.rotation.x = -Math.PI / 2;
  put(cw, lathe([[0, 0], [1.35, 0], [1.5, .15], [1.5, .75], [1.35, .8], [1.35, .95], [1.55, 1], [1.55, 2.7], [1.35, 2.95], [0, 2.95]], 80), M.satin);
  many(cw, new THREE.BoxGeometry(.09, 1.4, .09), M.satin, 64, (o, i) => { const a = i / 64 * TAU; o.position.set(Math.cos(a) * 1.56, 1.85, Math.sin(a) * 1.56); o.rotation.y = -a; });
  const head = grp(lift, end); head.rotation.y = -hd;
  put(head, lathe([[0, -.5], [.44, -.5], [.44, .5], [0, .5]], 32), M.black, [0, 0, 0], [Math.PI / 2, 0, 0]);
  put(head, slab(1.9, 3.5, .5, .24, .07), M.satin, [0, -.18, 2.4]);
  many(head, new THREE.CylinderGeometry(.17, .17, .1, 16), M.black, 4, (o, i) => o.position.set(i % 2 ? .45 : -.45, .08, 1.7 + (i >> 1) * 1.1));
  put(head, new RoundedBoxGeometry(1.35, .95, 2, 4, .14), phy({ color: 0xb8321e, roughness: .3, clearcoat: .6 }), [0, -.66, 2.7]);
  put(head, new THREE.ConeGeometry(.09, .5, 12), M.chrome, [0, -1.3, 3.5], [Math.PI, 0, 0]);
  put(head, tube([[.9, -.05, 2.9], [1.7, 0, 2.9], [2.2, .35, 3]], .08, 20, 10), M.chrome);
  const rest = grp(body, [AX + 1.2, Y, 1.2]);
  put(rest, lathe([[0, 0], [.7, 0], [.7, .2], [.36, .35], [.36, 3.4], [0, 3.4]], 32), M.chrome);
  put(rest, new THREE.TorusGeometry(.52, .15, 12, 32, Math.PI), M.rubber, [0, 3.95, 0], [0, 0, Math.PI]);

  // front controls
  put(body, lathe([[0, 0], [2, 0], [2, .06], [1.85, .06]], 64), M.black, [-19, Y + .005, 13.6], null, false);
  const start = put(body, lathe([[0, 0], [1.72, 0], [1.72, .42], [1.55, .58], [1.2, .5], [0, .44]], 72), M.alu, [-19, Y, 13.6]);
  const pills = [0, 1].map(i => { const g = grp(body, [-14.6 + i * 3, Y, 14.7]); put(g, slab(2.5, 1.5, .6, .4, .12), M.satin); print(g, 1.6, 1.2, c => { c.fillStyle = '#2a2118'; icon(c, i ? 'next' : 'prev', .8, .6, .5); }, [0, .415, 0], FLAT); return g; });
  put(body, lathe([[0, 0], [.42, 0], [.42, .2], [.3, .3], [0, .34]], 32), M.glow, [-9, Y, 14.9]);
  put(body, slab(1.5, 11, .7, .06, .02), M.black, [20.4, Y, 9.4], null, false);
  const cap = grp(body, [20.4, Y + .03, 9.4]); put(cap, slab(2, 1.7, .4, .8, .22), M.satin); put(cap, new THREE.BoxGeometry(1.5, .05, .1), M.black, [0, .81, 0], null, false);
  many(body, new THREE.BoxGeometry(.5, .02, .06), M.black, 11, (o, i) => { o.position.set(19, Y + .015, 4.6 + i * .96); o.scale.x = i % 5 ? .6 : 1.1; });
  print(body, 7, 1.2, g => { g.fillStyle = '#d9ab58'; g.font = `600 .82px ${F}`; g.textAlign = 'center'; g.fillText('Retrofy', 3.5, .6); }, [0, 4.4, 18.012]);

  const P = new THREE.Vector2(AX, AZ), C = new THREE.Vector2(PX, PZ);
  const at = r => { let best = 0, e = 9e9; for (let a = 0; a > -1.6; a -= .002) { const d = Math.abs(P.clone().add(new THREE.Vector2(Math.sin(a), Math.cos(a)).multiplyScalar(L)).distanceTo(C) - r); if (d < e) { e = d; best = a; } } return best; };
  const A0 = at(13.4), A1 = at(6.2), RY = Y + 2.25;
  const ch = changer({
    make: makeRecord, seat: [PX, RY, PZ], hover: [PX, RY + 3, PZ], outVia: [PX - 15, RY + 8, PZ - 2], aside: [PX - 40, RY + 12, PZ - 4], away: [PX - 38, RY + 17, PZ + 8], inVia: [PX - 13, RY + 11, PZ + 5],
    tilt: (k, side) => [.34 * k, 0, -.16 * k * side], delay: .45, thud: 5, onSeat: () => { wob = 1; },          // the arm goes home before a record comes off
  });
  let yaw = .03, up = -.05, om = 0, wob = 0;
  const controls = [
    pushButton(start, 'toggle', 'Start / stop', { depth: .3 }), pushButton(pills[0], 'prev', 'Previous song', { depth: .22 }), pushButton(pills[1], 'next', 'Next song', { depth: .22 }),
    volumeOnly(cap, 'Volume · slide it', { slide: true }), { obj: swing, action: 'toggle', label: 'Lift or lower the arm', press() {}, update() {} },
  ];
  const parts = { swing, lift, A0, A1, rush: false };   // rush: the room is waiting for the arm
  return player({
    root, body, ch, controls, parts, seatPoint: V(PX, RY, PZ), view: { look: [0, 5, .5], dist: 93, yaw: -.5, pitch: .6, foot: [46, 36] },
    update(dt, t, s) {
      om = ease(om, s.play ? 1.5 : 1.1, s.play ? 3.49 : 0, dt); plat.rotation.y -= om * dt; ch.now.spin.rotation.y -= om * dt;
      if (wob > .001) { wob *= Math.pow(.02, dt); ch.now.spin.rotation.x = Math.sin(t * 26) * .012 * wob; ch.now.spin.rotation.z = Math.cos(t * 24) * .012 * wob; }
      const on = s.play && om > 2, to = on ? A0 + (A1 - A0) * s.prog : .03;
      yaw = ease(yaw, ch.busy || parts.rush ? 7 : 2.6, to, dt); up = ease(up, 4, on && Math.abs(yaw - to) < .02 ? .0205 : -.06, dt); swing.rotation.y = yaw; lift.rotation.x = up;
      M.glow.emissiveIntensity = ease(M.glow.emissiveIntensity, 8, s.play ? 2.4 : 0, dt); cap.position.z = ease(cap.position.z, 12, 13.2 - s.vol * 7.6, dt);
    },
  });
}
