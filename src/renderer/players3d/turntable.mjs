// Vinyls: a walnut turntable with a brushed platter, a felt mat and a tonearm that finds the groove.
// A record is brought in by hand, levelled over the spindle, slid down it, and settles with a small wobble.
import { THREE, RoundedBoxGeometry, canvasTex, rnd, spring, eio, eout, lerp3, once, coverTexture, plan, within, leave, arrive, pushButton } from './kit.mjs';

export function build() {
  const walnut = canvasTex(1024, 1024, (g, w, h) => {
    g.fillStyle = '#4a2c18'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 420; i++) {
      const y = Math.random() * h, amp = rnd(2, 14), f = rnd(.004, .012), ph = rnd(0, 6.3);
      g.strokeStyle = `rgba(${Math.random() < .5 ? '35,18,8' : '140,90,52'},${rnd(.05, .22)})`;
      g.lineWidth = rnd(.6, 3.2); g.beginPath();
      for (let x = 0; x <= w; x += 8) g.lineTo(x, y + Math.sin(x * f + ph) * amp + Math.sin(x * f * 3.1) * amp * .3);
      g.stroke();
    }
  });
  const brushed = canvasTex(512, 512, g => {
    g.fillStyle = '#b8b8b8'; g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 1600; i++) { const c = () => (Math.random() < .5 ? 255 : 120); g.strokeStyle = `rgba(${c()},${c()},${c()},${rnd(.03, .1)})`; g.lineWidth = rnd(.4, 1.2); g.beginPath(); g.arc(256, 256, rnd(10, 256), 0, 7); g.stroke(); }
  }, { srgb: false });
  const grooves = canvasTex(1024, 1024, (g, w, h) => {
    const cx = w / 2, cy = h / 2;
    g.fillStyle = '#9a9a9a'; g.fillRect(0, 0, w, h);
    for (let r = 175; r < 505; r += 1.3) { g.strokeStyle = Math.random() < .5 ? '#5a5a5a' : '#b8b8b8'; g.lineWidth = .9; g.beginPath(); g.arc(cx, cy, r, 0, 7); g.stroke(); }
    for (const r of [235, 300, 360, 420, 470]) { g.strokeStyle = '#e8e8e8'; g.lineWidth = 3; g.beginPath(); g.arc(cx, cy, r, 0, 7); g.stroke(); }
    g.fillStyle = '#d8d8d8'; g.beginPath(); g.arc(cx, cy, 175, 0, 7); g.fill();
  }, { srgb: false });
  const M = {
    wood: new THREE.MeshPhysicalMaterial({ map: walnut, roughness: .5, clearcoat: .45, clearcoatRoughness: .3, envMapIntensity: .7 }),
    alu: new THREE.MeshStandardMaterial({ color: 0xa9abaf, metalness: 1, roughness: .42, roughnessMap: brushed, envMapIntensity: .8 }),
    chrome: new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 1, roughness: .08 }),
    black: new THREE.MeshStandardMaterial({ color: 0x141414, metalness: .2, roughness: .55 }),
    rubber: new THREE.MeshStandardMaterial({ color: 0x0c0c0c, roughness: .95 }),
    felt: new THREE.MeshStandardMaterial({ color: 0x1b1b1d, roughness: 1 }),
    vinyl: new THREE.MeshPhysicalMaterial({ color: 0x050505, roughness: .62, roughnessMap: grooves, clearcoat: .35, clearcoatRoughness: .22, envMapIntensity: .7 }),
    led: new THREE.MeshStandardMaterial({ color: 0x331100, emissive: 0xff5a1a, emissiveIntensity: 0 }),
    brass: new THREE.MeshStandardMaterial({ color: 0xc9a25a, metalness: 1, roughness: .28 }),
  };
  const add = (parent, geo, mat, set = {}) => { const m = new THREE.Mesh(geo, mat); m.castShadow = true; m.receiveShadow = true; Object.assign(m.position, set.p || {}); if (set.r) m.rotation.set(...set.r); parent.add(m); return m; };

  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const W = 46, D = 36, H = 6.2;
  add(body, new RoundedBoxGeometry(W, H, D, 6, 1.1), M.wood, { p: { y: H / 2 + 1.2 } });
  add(body, new RoundedBoxGeometry(W - 3, .35, D - 3, 4, .15), M.alu, { p: { y: H + 1.2 + .1 } });
  for (const [x, z] of [[-W / 2 + 4, -D / 2 + 4], [W / 2 - 4, -D / 2 + 4], [-W / 2 + 4, D / 2 - 4], [W / 2 - 4, D / 2 - 4]]) add(body, new THREE.CylinderGeometry(2, 2.3, 1.2, 32), M.rubber, { p: { x, y: .6, z } });
  const topY = H + 1.2 + .3;
  const PX = -5, PZ = .5;
  const platter = new THREE.Group(); platter.position.set(PX, topY, PZ); body.add(platter);
  add(platter, new THREE.CylinderGeometry(15.6, 15.6, 1.8, 128), M.alu, { p: { y: .9 } });
  add(platter, new THREE.TorusGeometry(15.6, .22, 16, 160), M.chrome, { p: { y: 1.8 }, r: [Math.PI / 2, 0, 0] });
  for (let i = 0; i < 90; i++) { const a = i / 90 * Math.PI * 2; add(platter, new THREE.BoxGeometry(.5, .5, .2), M.chrome, { p: { x: Math.cos(a) * 15.62, y: 1.1, z: Math.sin(a) * 15.62 }, r: [0, -a, 0] }); }
  add(platter, new THREE.CylinderGeometry(14.9, 14.9, .25, 128), M.felt, { p: { y: 1.92 } });
  add(platter, new THREE.CylinderGeometry(.36, .36, 2.4, 24), M.chrome, { p: { y: 2.6 } });
  add(platter, new THREE.SphereGeometry(.36, 24, 12), M.chrome, { p: { y: 3.8 } });
  // two records, so the old one can leave while the new one comes in
  function makeRecord() {
    const record = new THREE.Group(); record.visible = false; platter.add(record);
    add(record, new THREE.CylinderGeometry(14.8, 14.8, .22, 160, 1), M.vinyl);
    add(record, new THREE.CircleGeometry(14.8, 160), M.vinyl, { p: { y: .115 }, r: [-Math.PI / 2, 0, 0] }).castShadow = false;
    const labelMat = new THREE.MeshPhysicalMaterial({ roughness: .6, clearcoat: .2 });
    add(record, new THREE.CircleGeometry(4.9, 96), labelMat, { p: { y: .125 }, r: [-Math.PI / 2, 0, 0] }).castShadow = false;
    record.position.set(0, 2.15, 0);
    return { g: record, setLabel(track, color) { labelMat.map?.dispose(); labelMat.map = coverTexture(track, color); labelMat.needsUpdate = true; } };
  }
  const recs = [makeRecord(), makeRecord()];
  let cur = 0;
  // tonearm
  const arm = new THREE.Group(); arm.position.set(W / 2 - 8.5, topY, -D / 2 + 9.5); body.add(arm);
  add(arm, new THREE.CylinderGeometry(2.6, 2.9, 1.1, 64), M.alu, { p: { y: .55 } });
  add(arm, new THREE.TorusGeometry(2.6, .12, 12, 64), M.chrome, { p: { y: 1.1 }, r: [Math.PI / 2, 0, 0] });
  add(arm, new THREE.CylinderGeometry(.7, .7, 3.4, 32), M.chrome, { p: { y: 2.6 } });
  const swing = new THREE.Group(); swing.position.y = 4.1; arm.add(swing);
  const lift = new THREE.Group(); swing.add(lift);
  add(lift, new THREE.SphereGeometry(.95, 32, 16), M.chrome);
  const ARM_LEN = 19;
  add(lift, new THREE.CylinderGeometry(.32, .32, ARM_LEN, 24), M.chrome, { p: { z: ARM_LEN / 2 }, r: [Math.PI / 2, 0, 0] });
  const head = new THREE.Group(); head.position.set(0, -.2, ARM_LEN); head.rotation.y = -.38; lift.add(head);
  add(head, new RoundedBoxGeometry(2.0, .35, 3.2, 3, .12), M.alu, { p: { z: 1.2 } });
  add(head, new RoundedBoxGeometry(1.2, .9, 1.7, 3, .15), new THREE.MeshStandardMaterial({ color: 0x8a1c14, roughness: .4 }), { p: { y: -.55, z: 1.5 } });
  add(head, new THREE.CylinderGeometry(.08, .08, 1.6, 8), M.chrome, { p: { x: 1.3, z: 1.4 }, r: [0, 0, Math.PI / 2] });
  add(lift, new THREE.CylinderGeometry(.42, .42, 4.5, 24), M.chrome, { p: { z: -2.4 }, r: [Math.PI / 2, 0, 0] });
  add(lift, new THREE.CylinderGeometry(1.35, 1.35, 2.4, 48), M.black, { p: { z: -4.6 }, r: [Math.PI / 2, 0, 0] });
  const rest = new THREE.Group(); rest.position.set(W / 2 - 4.2, topY, -D / 2 + 9.5 + 14); body.add(rest);
  add(rest, new THREE.CylinderGeometry(.35, .35, 3.6, 16), M.chrome, { p: { y: 1.8 } });
  add(rest, new THREE.TorusGeometry(.55, .15, 8, 24, Math.PI), M.rubber, { p: { y: 3.7 }, r: [0, Math.PI / 2, 0] });
  // buttons you can press in focus mode: START·STOP, and the 45 button skips to the next song; the knob goes back
  const bStart = add(body, new THREE.CylinderGeometry(1.1, 1.1, .55, 40), M.alu, { p: { x: -W / 2 + 4.5, y: topY + .25, z: D / 2 - 3.5 } });
  const bNext = add(body, new THREE.CylinderGeometry(1.1, 1.1, .55, 40), M.alu, { p: { x: -W / 2 + 7.7, y: topY + .25, z: D / 2 - 3.5 } });
  const knob = add(body, new THREE.CylinderGeometry(1.6, 1.75, 1.6, 48), M.chrome, { p: { x: W / 2 - 4.5, y: topY + .8, z: D / 2 - 4 } });
  const legend = canvasTex(512, 64, g => { g.clearRect(0, 0, 512, 64); g.fillStyle = 'rgba(30,20,10,.75)'; g.font = 'bold 26px Arial'; g.fillText('START·STOP', 6, 40); g.fillText('▶▶', 222, 40); });
  add(body, new THREE.PlaneGeometry(8, 1), new THREE.MeshBasicMaterial({ map: legend, transparent: true }), { p: { x: -W / 2 + 8.4, y: topY + .02, z: D / 2 - 1.7 }, r: [-Math.PI / 2, 0, 0] }).castShadow = false;
  add(body, new THREE.SphereGeometry(.32, 16, 8), M.led, { p: { x: -W / 2 + 12, y: topY + .2, z: D / 2 - 3.5 } });
  add(body, new RoundedBoxGeometry(9, .12, 1.4, 2, .05), M.brass, { p: { x: 4, y: topY + .05, z: D / 2 - 2.6 } });
  const controls = [pushButton(bStart, 'toggle', 'Start / stop'), pushButton(bNext, 'next', 'Next song'), Object.assign(pushButton(knob, 'prev', 'Previous song', { depth: .18 }), { turn: true, spin(da) { knob.rotation.y -= da; } })];
  controls.push({ obj: lift, action: 'toggle', label: 'Lift or lower the arm', press() {}, update() {} });

  // where the arm points: the needle starts at the outer groove and creeps inward as the song goes on
  const pivot = new THREE.Vector2(arm.position.x, arm.position.z), centre = new THREE.Vector2(PX, PZ);
  const stylusAt = r => pivot.clone().add(new THREE.Vector2(Math.sin(r), Math.cos(r)).multiplyScalar(ARM_LEN + 1.4));
  const ARM_REST = Math.atan2(4.3, 14);
  const angleFor = radius => { let best = ARM_REST, err = 1e9; for (let r = ARM_REST; r > ARM_REST - 2.2; r -= .002) { const e = Math.abs(stylusAt(r).distanceTo(centre) - radius); if (e < err) { err = e; best = r; } } return best; };
  const ARM_START = angleFor(13.6), ARM_END = angleFor(6.4);
  const RPM33 = 33.333 * 2 * Math.PI / 60;
  const S = { armY: { x: ARM_REST, v: 0 }, armX: { x: 0, v: 0 } };

  // the record's path, in the deck's own space: on the mat, just over the spindle, back to the shelf (left),
  // and coming from the shelf a little higher and nearer, so the two pass each other
  const baseY = topY + 2.15;
  const SEAT = [PX, baseY, PZ], HOVER = [PX, baseY + 2.6, PZ];
  const OUT_VIA = [PX - 14, baseY + 6, PZ - 2], ASIDE = [PX - 34, baseY + 10, PZ - 4];
  const AWAY = [PX - 32, baseY + 14, PZ + 6], IN_VIA = [PX - 12, baseY + 9, PZ + 4];
  // the arm has to be home before a record can come off: the swap waits for it
  const P = has => { const p = plan(has); if (!has) return p; const d = .45; return { ...p, out: [p.out[0] + d, p.out[1] + d], in: [p.in[0] + d, p.in[1] + d], seat: [p.seat[0] + d, p.seat[1] + d], end: p.end + d }; };
  let T = -1, plan_ = null, loaded = false, playing = false, omega = 0, songT = 0, wob = 0, next = null, leaving = null;
  const inHand = r => { if (r.g.parent !== body) body.attach(r.g); };
  const onMat = r => { r.g.position.set(...SEAT); r.g.rotation.set(0, r.g.rotation.y, 0); platter.attach(r.g); };
  const hold = (r, p, k, side = 1) => { r.g.position.set(...p); r.g.rotation.x = .32 * k; r.g.rotation.z = -.14 * k * side; };

  return {
    root, body, view: { yaw: -.55, pitch: .62, zoom: .8 }, controls,
    seatPoint: new THREE.Vector3(PX, baseY, PZ),
    get humming() { return false; },
    get busy() { return T >= 0; },
    get loaded() { return loaded; },
    place(track, color) { const r = recs[cur]; r.setLabel(track, color); r.g.visible = true; inHand(r); onMat(r); loaded = true; recs[1 - cur].g.visible = false; },
    insert(track, color) {
      playing = false; T = 0;
      leaving = loaded ? recs[cur] : null;
      if (leaving) { cur = 1 - cur; inHand(leaving); }
      next = recs[cur]; next.setLabel(track, color); next.g.visible = true; inHand(next); hold(next, AWAY, 1);
      next.g.rotation.y = Math.random() * 6; plan_ = P(!!leaving); loaded = false;
    },
    eject() { if (loaded && T < 0) { playing = false; T = 0; leaving = recs[cur]; inHand(leaving); next = null; plan_ = P(true); loaded = false; } },
    setPlaying(on) { playing = !!on && loaded; },
    update(dt, t, api) {
      if (T >= 0) {
        const p = T; T += dt; const L = plan_;
        if (leaving) {
          const u = within(T, L.out);
          if (u > 0) hold(leaving, leave(u, SEAT, HOVER, OUT_VIA, ASIDE), Math.min(1, u * 1.6), -1);
          if (u >= 1) { leaving.g.visible = false; leaving = null; }
        }
        if (next) {
          const a = within(T, L.in), d = eio(within(T, L.seat));
          next.g.visible = T >= L.in[0];
          if (T < L.seat[1]) hold(next, d > 0 ? lerp3(HOVER, SEAT, d) : arrive(a, AWAY, IN_VIA, HOVER), 1 - eout(a));
          if (once(T, p, L.seat[1])) { onMat(next); wob = 1; songT = 0; api.thud(6); }
        }
        if (T > L.end) { T = -1; loaded = !!next; next = null; if (loaded) api.started(); }
      }
      const rec = recs[cur];
      if (wob > .001) { wob *= Math.pow(.02, dt); rec.g.rotation.x = Math.sin(t * 26) * .012 * wob; rec.g.rotation.z = Math.cos(t * 24) * .012 * wob; }
      // belt drive: spins up slowly and coasts down
      const spin = playing && T < 0;
      omega += ((spin ? RPM33 : 0) - omega) * Math.min(1, dt * (spin ? 1.1 : .9));
      platter.rotation.y -= omega * dt;
      const armOn = spin && omega > RPM33 * .6;
      const playAt = ARM_START + (ARM_END - ARM_START) * songT;
      spring(S.armY, armOn ? playAt : ARM_REST, dt, T >= 0 ? 1.1 : .45, .95);
      spring(S.armX, armOn && Math.abs(S.armY.x - playAt) < .03 ? .055 : -.02, dt, .9, .9);
      swing.rotation.y = S.armY.x; lift.rotation.x = S.armX.x;
      M.led.emissiveIntensity = spin ? 2.2 : 0;
      controls.forEach(c => c.update(dt));
    },
    setProgress(f) { if (Number.isFinite(f)) songT = Math.max(0, Math.min(1, f)); },
  };
}
